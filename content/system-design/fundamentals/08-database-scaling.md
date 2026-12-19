---
title: Scaling Databases — Indexes, Replication, Partitioning & Sharding
summary: The scaling ladder from query tuning to sharding, replication topologies and lag, choosing shard keys, hot spots, and cross-shard queries.
category: Storing Data
order: 53
---

## The problem: the database is the hardest tier to scale

App servers are stateless, so you just add more ([scaling](/fundamentals/scaling-and-load-balancing)). The database is **stateful**: every copy must agree on the data, and in a classic setup **one primary takes every write**. As traffic grows, it runs out of one of these:

| Resource | Symptom | First fix |
|---|---|---|
| CPU | Slow queries, high load | Fix queries and indexes ([query optimisation](/fundamentals/query-optimization)) |
| Memory (working set no longer fits) | Cache hit ratio drops, disk reads climb | More RAM, smaller indexes, archive cold data |
| Disk I/O | High read/write latency | Faster storage, fewer writes, batching |
| **Connections** | "too many connections", memory spikes | Connection pooling (below) |
| Write throughput of one primary | Replication lag, lock contention | Partitioning, sharding, or a write-optimised store |
| Storage size | Backups and migrations take hours | Partitioning, archiving, tiering |

Climb the ladder below only as far as the bottleneck you have.

## The scaling ladder (climb only as far as needed)

1. **Fix queries & add indexes** — most "scaling" problems are a missing index or N+1 queries.
2. **Vertical scale** — bigger instance, faster disks.
3. **Cache** hot reads (see [caching](/fundamentals/caching)).
4. **Read replicas** for read-heavy workloads.
5. **Functional partitioning (federation)** — separate DBs per domain (users, trips, payments).
6. **Table partitioning** inside one DB (by time or tenant) for manageability.
7. **Sharding** — split one dataset across many primaries.
8. **Different datastore** for a specific access pattern.

Each step adds complexity; say *why* you need the next one.

## Indexes

| Index | Good for | Note |
|---|---|---|
| B-tree (default) | Equality + range + ORDER BY | Composite index: leftmost-prefix rule |
| Hash | Equality only | Rarely needed in Postgres |
| GIN / inverted | JSONB, arrays, full-text | Slower writes |
| GiST / SP-GiST / R-tree | Geospatial (PostGIS), ranges | "Nearby" queries |
| BRIN | Huge append-only time-ordered tables | Tiny, coarse |
| LSM-tree (storage engine) | Write-heavy (Cassandra, RocksDB) | Reads may check multiple files; compaction cost |

**B-tree vs LSM:** B-trees update in place (fast reads, random writes); LSM trees append + compact (fast sequential writes, read/space amplification).

## Replication

| Topology | How | Pros | Cons | Examples |
|---|---|---|---|---|
| **Single leader** | All writes to primary, replicas copy log | Simple, no write conflicts | Write ceiling = 1 node; failover needed | Postgres, MySQL |
| **Multi-leader** | Several nodes accept writes, sync to each other | Multi-region local writes, offline clients | Write conflicts need resolution | Multi-region MySQL, CouchDB |
| **Leaderless** | Write/read to quorum of replicas | High availability, no failover | Eventual consistency, read repair | Cassandra, Dynamo |

**Sync vs async:**
- **Synchronous** replica: no data loss on failover, but primary latency includes replica ack; replica outage can block writes. Common pattern: **one sync standby + several async replicas**.
- **Asynchronous**: fast, but **replication lag** → stale reads, and possible loss of recent writes on failover.

**Dealing with replication lag:** read-your-writes (route the author to primary briefly), monotonic reads (sticky replica per user), or pass a log position/version and wait for the replica to catch up.

## Connections: the bottleneck nobody expects

Postgres starts a **separate OS process per connection** (~5–10 MB each, plus coordination overhead). Performance usually peaks at a few hundred active connections, well below `max_connections`. Now autoscale 50 app pods × a pool of 20 connections each = 1,000 connections, and the database slows down even though query volume barely changed. Serverless makes this worse ([serverless](/fundamentals/serverless)).

**Fix: a connection pooler** between apps and the database: **PgBouncer**, **RDS Proxy**, or Pgpool. Thousands of client connections are multiplexed onto a few dozen real database connections. In *transaction pooling* mode, a server connection is borrowed only for the duration of a transaction. (Session-level features like prepared statements and `SET` need care in that mode.)

## How replication actually works

```
Primary: commit → append to WAL → ship WAL records → Replica: replay WAL → same pages, same data
```

- **Physical (streaming) replication:** replicas replay the primary's WAL byte for byte, giving an exact copy of the whole cluster. Used for HA standbys and read replicas.
- **Logical replication:** row-level change events (insert/update/delete per table), decoded from the WAL. You can replicate *some* tables, to a different major version, or into other systems. This is what CDC tools use ([storage engines](/fundamentals/storage-engines)).
- **Aurora** works differently: the primary sends only log records to a **shared, distributed storage layer** replicated 6 ways across 3 AZs. Replicas read the same storage, so replica lag is typically milliseconds and failover doesn't need to copy data.

### Failover, step by step, and how it goes wrong

1. **Detect:** health checks miss N heartbeats from the primary. (Is it dead, or just partitioned? See [CAP](/fundamentals/cap-pacelc-consistency).)
2. **Choose:** pick the most up-to-date replica. With async replication, the last few transactions may exist only on the old primary, and they're lost.
3. **Promote:** the replica becomes the primary and starts accepting writes.
4. **Redirect clients:** update DNS / the endpoint / the proxy. Clients with open connections must reconnect ([DNS](/fundamentals/dns)).
5. **Fence the old primary:** if it was only partitioned and comes back still thinking it's primary, you have **split brain**: two primaries accepting conflicting writes. Fencing (STONITH, revoking its storage or network access, or epoch numbers that make its writes rejected) prevents that.

Managed services (RDS Multi-AZ, Aurora, Patroni for self-hosted Postgres) automate this, typically in tens of seconds. Applications still need **retries with backoff** for the failover window.

## Partitioning vs sharding

- **Partitioning**: splitting a table into pieces (can be on one server).
- **Sharding**: putting partitions on **different servers**, each owning a subset of rows.

### Sharding strategies

| Strategy | How | Pros | Cons |
|---|---|---|---|
| **Hash** (of key) | `hash(user_id)` → shard (often via consistent hashing) | Even spread | Range queries across shards |
| **Range** | `user_id 1–1M` → shard 1 | Range scans, easy split | Hot spots on recent/sequential keys |
| **Directory / lookup** | Mapping table key → shard | Flexible moves, tenant placement | Lookup service is critical path & SPOF |
| **Geo / entity** | By `city_id`, `tenant_id` | Locality; most queries hit one shard | Uneven sizes (Mumbai ≫ small town) |

### Choosing a shard key

A good shard key:
- Appears in **almost every query** (so queries hit one shard).
- Has **high cardinality** and **even distribution**.
- Keeps data that is **transacted together** on the same shard.

Example for rides: shard trips by `city_id` (most queries are city-local, and matching is city-local) — but big cities become hot; mitigate by sub-sharding large cities or using `hash(trip_id)` with a secondary index by rider.

### Problems sharding introduces

| Problem | Mitigation |
|---|---|
| Cross-shard joins | Denormalise; application-side joins; keep related data co-located |
| Cross-shard transactions | Avoid by design; saga pattern; 2PC only if you must |
| Hot shard / celebrity | Split key, dedicated shard, caching |
| Resharding | Consistent hashing or many logical shards mapped to fewer physical nodes (e.g. 4096 logical → 16 physical) |
| Global unique IDs | Snowflake-style IDs (see [unique IDs](/fundamentals/unique-id-generation)) |
| Secondary indexes | Local (scatter-gather reads) vs global (async, eventually consistent) |

## Managed options that do this for you

Vitess (MySQL), Citus (Postgres), Aurora (storage-level scaling, up to 15 replicas), Spanner/CockroachDB (automatic range sharding with consensus), DynamoDB (hash-partitioned, auto-scaling). Mentioning them shows pragmatism: "I wouldn't hand-roll sharding if Citus/Vitess fits."

## Interview questions

### Q: Replication vs sharding — what does each scale?
Replication scales reads and availability; every replica still holds all data and the primary takes all writes. Sharding scales writes and data size by giving each node a subset of rows.

### Q: How do you pick a shard key?
One that appears in almost every query, has high cardinality and even distribution, and keeps data that's transacted together on one shard. Then check the hot-key case.

### Q: How do you reshard without downtime?
Use many logical shards from the start and move whole shards; or dual-write to old and new layouts, backfill, verify, then switch reads and stop the old writes. Consistent hashing limits how much moves.

### Q: What breaks when you shard?
Cross-shard joins, transactions, unique constraints and secondary indexes. You solve them with co-location by shard key, denormalisation, sagas, global ID generation, and global or local secondary indexes.

### Q: Async replica lag is 5 seconds. What do users notice and how do you fix it?
They may not see their own changes. Route their reads to the primary briefly, use version tokens, find the cause (long transactions, network, replica under-provisioned), and alert on lag.

### Q: Fifty new app pods made the database slower, though query volume barely changed. Why?
Each pod opened its own connection pool, and Postgres runs a process per connection, so hundreds of extra connections cost memory and contention. Put PgBouncer or RDS Proxy in front to multiplex them onto a few dozen real connections, and size pools from the database's limit downwards.

### Q: Walk me through a primary failover and what can go wrong.
Health checks miss heartbeats, the most up-to-date replica is promoted, and clients are redirected through DNS or a proxy and must reconnect. With async replication the last commits can be lost, and if the old primary was only partitioned it must be fenced, or you get split brain with two primaries accepting writes.

## Interview soundbites

- "Before sharding I'd exhaust indexes, a bigger box, caching and read replicas."
- "I'd shard by city because matching never crosses cities, so no cross-shard transactions on the hot path."
- "I'll pre-split into 1024 logical shards so resharding is moving partitions, not rehashing rows."
- "Fifty autoscaled pods means a thousand Postgres connections, so PgBouncer or RDS Proxy goes in front."

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Read replicas scale writes." | Every replica replays every write. Replicas scale reads only. |
| "Failover is instant and lossless." | Detection plus promotion takes seconds to a minute, and with async replication the last commits can be lost. |
| "Sharding is the first step for scale." | It's close to the last. Indexes, a bigger box, caching, replicas and partitioning come first. |
| "More connections = more throughput." | Past a few hundred active connections, Postgres throughput *drops*. Pool them. |
| "Partitioning = sharding." | Partitioning splits a table, often on one server. Sharding spreads partitions across servers. |

## Further reading

- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 5 (Replication) and ch. 6 (Partitioning).
- PostgreSQL documentation: high availability, streaming and logical replication, table partitioning.
- Verbitski et al., *Amazon Aurora: Design Considerations for High Throughput Cloud-Native Relational Databases* (SIGMOD 2017).
- Related: [Scaling thresholds & decisions](/fundamentals/scaling-thresholds-and-decisions).
