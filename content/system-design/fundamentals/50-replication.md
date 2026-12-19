---
title: Replication in Depth — Leaders, Followers, Quorums & Lag
summary: Why we keep copies of data, how single-leader, multi-leader and leaderless replication each work step by step, what replication lag does to users (and the three guarantees that fix it), conflict resolution, read repair and anti-entropy, and geo-replication patterns.
category: Distributed Systems
order: 81
---

## Why replicate, and why it's hard

Keeping copies of the same data on several machines buys four things:

| Goal | Example |
|---|---|
| **Availability** | A node dies and another copy keeps serving |
| **Durability** | A disk is lost and the data survives elsewhere |
| **Read scaling** | Ten replicas serve ten times the reads |
| **Latency** | A copy in Mumbai serves Indian users, one in Virginia serves US users |

If data never changed, replication would be trivial: copy it once. **The entire difficulty is handling changes:** every write must reach every copy, while nodes crash, networks partition and clients keep reading. There are three basic designs, distinguished by **who accepts writes**.

## 1. Single-leader (primary/replica)

```
            writes
Clients ───────────▶ LEADER ──replication log──▶ Follower 1
   │                                        └──▶ Follower 2
   └── reads (from leader or followers) ◀──────────┘
```

Used by PostgreSQL, MySQL, MongoDB (replica sets), Redis, Kafka partitions, and most relational setups.

**Write path:** the leader writes locally (WAL), then sends the change to followers, which apply it in the same order. Because one node orders all writes, **there are no write conflicts.**

### Synchronous vs asynchronous

| Mode | Leader waits for | On leader failure | Cost |
|---|---|---|---|
| **Synchronous** | Follower confirms before acknowledging the client | No acknowledged write is lost | Latency of the slowest sync follower; a stuck follower blocks writes |
| **Asynchronous** | Nothing; acknowledges immediately | Writes not yet shipped are **lost** on failover | Fast, but lag and possible loss |
| **Semi-synchronous** (common) | **One** follower confirms; the rest are async | One up-to-date copy is guaranteed | Balanced: Postgres `synchronous_standby_names`, MySQL semi-sync |

### What is actually replicated

| Method | How | Trade-off |
|---|---|---|
| Statement-based | Ship the SQL statement | `NOW()`, `RANDOM()` and triggers give different results on each replica. Mostly abandoned. |
| **Physical / WAL shipping** | Ship the storage engine's log bytes | Exact copy, but tied to the same version and engine (Postgres streaming replication) |
| **Logical (row-based)** | Ship "row X changed from A to B" | Works across versions, enables CDC and partial replication ([CDC](/fundamentals/change-data-capture)) |

### Adding a new follower without downtime

1. Take a consistent **snapshot** of the leader, recording its exact log position.
2. Copy the snapshot to the new node.
3. The follower requests every change **after that position** and catches up.
4. Once caught up, it streams like any other follower.

Failover mechanics (detect, choose, promote, fence) are covered in [database scaling](/fundamentals/database-scaling).

## Replication lag: what users actually see

With async followers, a replica can be seconds behind under load. Three classic anomalies, and the guarantee that fixes each:

| Anomaly | What the user sees | Guarantee | How to provide it |
|---|---|---|---|
| **Stale read of your own write** | Edits profile, refreshes, sees the old name | **Read-your-writes** | Read from the leader for N seconds after a user writes, or pass the write's log position and only read from a replica that has reached it |
| **Time going backwards** | Refreshes twice; a new comment appears, then disappears (each refresh hit a different replica) | **Monotonic reads** | Pin each user to one replica (hash of user ID) |
| **Effect before cause** | Sees the answer "It's 3 pm" before the question "What time is it?" (different partitions replicate at different speeds) | **Consistent prefix reads** | Keep causally related writes in the same partition, or track causal dependencies |

These are all cheaper than full linearizability ([CAP & consistency models](/fundamentals/cap-pacelc-consistency)), and they cover most real complaints.

## 2. Multi-leader

Several nodes accept writes, typically **one leader per region**, and replicate to each other asynchronously.

```
 Mumbai leader ◀══async══▶ Virginia leader ◀══async══▶ Frankfurt leader
   ▲ local writes             ▲ local writes             ▲ local writes
```

Why you'd want it:

- **Multi-region writes** at local latency (no 200 ms round trip to a single leader), and each region keeps working if the cross-region link fails.
- **Offline clients:** each phone's local database is effectively a "leader" that syncs later ([mobile clients](/fundamentals/mobile-clients)).
- **Collaborative editing:** each user's copy accepts edits immediately.

The price: **write conflicts.** Riya in Mumbai renames a doc to "Plan A" while Arjun in Virginia renames it to "Plan B", and both leaders accept. When they sync, which wins?

| Strategy | How | Trade-off |
|---|---|---|
| **Avoid conflicts** | Route all writes for a given record to its "home" leader (a user's home region) | Simplest and most common. Conflicts only during failover. |
| **Last-write-wins (LWW)** | Highest timestamp wins | Silently **loses** a write, and clock skew can make the older write win ([clocks](/fundamentals/time-clocks-and-ordering)) |
| **Merge** | Combine values (union of cart items, concatenate) | Domain-specific, and not always meaningful |
| **CRDTs** | Data types designed so concurrent updates always merge deterministically (counters, sets, text sequences) | Automatic, but only for operations that fit (Figma-style and Google-Docs-style collaboration use similar ideas) |
| **Keep siblings, ask the app or user** | Store both versions and resolve on the next read | Correct but pushes complexity outward |

## 3. Leaderless (Dynamo-style)

**Any** replica accepts reads and writes. Used by **Cassandra, ScyllaDB, Riak** and the original Amazon Dynamo.

```
Client/coordinator writes key K to all N=3 replicas, waits for W=2 acks
Client/coordinator reads from R=2 replicas, returns the newest version
R + W > N  →  every read set overlaps every write set in at least one replica
```

Because some replicas miss some writes (they were down or slow), leaderless systems repair constantly:

| Mechanism | How |
|---|---|
| **Read repair** | During a read, the coordinator notices a stale replica and writes the newer value back to it |
| **Anti-entropy** | A background process compares replicas using **Merkle trees** (hash trees over key ranges), so only differing ranges are exchanged, not entire datasets |
| **Hinted handoff** | If a target replica is down, another node stores the write with a "hint" and forwards it when the replica returns |
| **Sloppy quorum** | During failures, writes count acks from substitute nodes to stay available. Higher availability, but R + W > N no longer guarantees fresh reads. |

**Concurrent writes** to the same key are detected with **version vectors**: each replica tracks a counter per writer, which shows whether one version descends from another or the two are concurrent (siblings). Cassandra simplifies this with per-cell last-write-wins timestamps, so it's fast but can drop concurrent updates.

Tuning, per query in Cassandra: `ONE` (fast, may be stale), `QUORUM` (overlap), `LOCAL_QUORUM` (quorum within one data centre, which avoids cross-region latency), `ALL` (fails if any replica is down).

## The three designs compared

| | Single-leader | Multi-leader | Leaderless |
|---|---|---|---|
| Who accepts writes | One node | One per region/site | Any replica |
| Write conflicts | None | Yes: must resolve | Yes: versioning or LWW |
| Failover | Needed (promotion) | Per region | Not needed: no leader |
| Consistency | Strong on leader; lag on followers | Eventual between leaders | Tunable via R/W |
| Write latency for global users | High for far regions | Low (local leader) | Low (local replicas, e.g. LOCAL_QUORUM) |
| Typical systems | Postgres, MySQL, MongoDB, Kafka | Multi-region MySQL/Postgres setups, CouchDB, offline-first apps | Cassandra, ScyllaDB, Riak |

## Geo-replication patterns

| Pattern | How | Trade-off |
|---|---|---|
| **Active-passive** | One region takes writes and the other is a standby replica | Simple and strongly consistent; failover takes minutes and can lose async data; far users get high write latency |
| **Read-local, write-home** | Reads from the nearest replica, writes to each record's home region | Common for social apps; read-your-writes needs care |
| **Active-active, partitioned** | Each user or tenant belongs to one region, and both regions serve | Low latency without conflicts; cross-region data needs extra handling |
| **Active-active, any write anywhere** | Multi-leader or leaderless | Lowest latency and best availability; needs conflict resolution |
| **Globally consistent** | Consensus across regions (Spanner, CockroachDB) | Strong consistency everywhere; every write pays cross-region round trips |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Replicas are backups." | A replica faithfully replicates an accidental `DELETE` too. You also need point-in-time backups. |
| "R + W > N means always consistent." | Sloppy quorums, concurrent writes and failed partial writes can still return stale or conflicting values. |
| "Multi-leader gives strong consistency in every region." | Leaders sync asynchronously, so conflicts are inevitable. Avoid them or resolve them. |
| "Synchronous replication to every follower is safest." | One slow or dead follower then blocks all writes. Use semi-sync (one sync follower). |
| "Replication lag is a bug to fix." | It's inherent to async replication. Design read paths with the right guarantees instead. |

## Interview questions

### Q: Synchronous or asynchronous replication?
Usually semi-synchronous: one synchronous follower so an acknowledged write always exists on two nodes, and the rest asynchronous so a slow follower can't block writes. Fully synchronous to all followers kills availability; fully asynchronous risks losing recent writes on failover.

### Q: A user updates their profile and still sees the old version. Why, and how do you fix it?
Their read went to an async replica that hadn't applied the write yet. Provide read-your-writes: route that user's reads to the leader for a short window after a write, or carry the write's log position and only read from a replica that has caught up.

### Q: When would you use multi-leader replication?
For multi-region systems that need local write latency and must keep accepting writes during inter-region partitions, and for offline-capable clients. Mitigate conflicts by giving each record a home region, and resolve the rest with CRDTs or merge logic rather than blind last-write-wins.

### Q: How do leaderless databases recover from missed writes?
Read repair fixes stale replicas noticed during reads, hinted handoff delivers writes buffered for a node that was down, and anti-entropy compares Merkle trees between replicas to sync any differing ranges in the background.

### Q: How do you add a new replica to a live database?
Take a consistent snapshot tied to an exact log position, restore it on the new node, then stream all changes after that position until it catches up. After that it replicates normally, and the leader never stops taking writes.

### Q: How do you design writes for a globally distributed app?
Decide per data type. User-owned data gets a home region (write-home, read-local), shared counters or carts use multi-leader or leaderless with mergeable data types, and globally unique or financial data goes through a consensus-backed store or a single home region, accepting the latency.

## Interview soundbites

- "Semi-sync: one synchronous standby so acknowledged writes survive a failover, async replicas for read scale."
- "Replica lag is inherent, so I'd guarantee read-your-writes for the author and monotonic reads by pinning users to a replica."
- "Each user has a home region for writes. That gives us multi-region without write conflicts."
- "Replicas aren't backups. A dropped table replicates in milliseconds."

## Further reading

- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 5: Replication.
- DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store* (SOSP 2007).
- Shapiro et al., *Conflict-free Replicated Data Types* (2011).
- Related: [CAP & consistency](/fundamentals/cap-pacelc-consistency), [Database scaling](/fundamentals/database-scaling), [Consensus](/fundamentals/consensus-and-leader-election).
