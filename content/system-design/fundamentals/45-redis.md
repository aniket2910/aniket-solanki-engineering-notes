---
title: Redis in Depth
summary: Why Redis is fast (RAM, single-threaded event loop, simple structures), every data structure mapped to the system design problem it solves, atomicity and Lua, persistence (RDB/AOF) and what you can lose, replication, Sentinel and Cluster hash slots, eviction, distributed locks done carefully, and the pitfalls.
category: Storing Data
order: 55
---

## What Redis is, and the problem it was built for

Redis ("REmote DIctionary Server") was created in 2009 by Salvatore Sanfilippo to power a real-time web analytics product. MySQL couldn't keep up with the stream of tiny writes and counters. His answer: **keep the data in RAM, and expose data structures (lists, sets, sorted sets) instead of just strings**, so the server can do the work (append to a list, increment a counter, rank a score) in one atomic step.

Today it's the default answer for **anything small, hot and latency-critical**: caches, sessions, rate limits, leaderboards, counters, queues, locks, presence, geo lookups.

## Why it's fast

| Reason | Effect |
|---|---|
| **Data lives in RAM** | No disk on the read or write path. Operations take microseconds; the network round trip dominates (~0.2–0.5 ms in-region). |
| **Single-threaded command execution** | No locks, no context switches between commands, and **every command is atomic** for free. (Since Redis 6, network I/O can use extra threads; commands still execute one at a time.) |
| **Efficient structures** | Hash tables, skip lists, compact encodings for small collections |
| **Simple protocol, pipelining** | Clients can send many commands without waiting for each reply |

The flip side: **one slow command blocks everyone.** `KEYS *` on 10M keys or `SMEMBERS` on a 5M-member set freezes the whole server for seconds. Use `SCAN` and paginated reads.

## Data structures → system design problems

| Structure | Key commands | Solves | Example |
|---|---|---|---|
| **String** | `GET/SET … EX`, `INCR`, `SET NX` | Cache entries, counters, idempotency keys, simple locks | `SET page:/home <html> EX 60`; `INCR views:post:9` |
| **Hash** | `HSET/HGET/HINCRBY` | Objects with fields, without serialising the whole thing | `HSET session:abc user_id 42 role admin` |
| **List** | `LPUSH/RPOP`, `BRPOP`, `LRANGE` | Simple queues, recent-items lists | Last 100 notifications: `LPUSH` + `LTRIM 0 99` |
| **Set** | `SADD/SISMEMBER/SINTER` | Uniqueness, membership, intersections | Online users; "mutual friends" via `SINTER` |
| **Sorted set** | `ZADD/ZINCRBY/ZRANGE/ZRANGEBYSCORE` | Anything ranked or time-ordered | **Leaderboards**, top-K trending, sliding-window rate limits, delayed jobs (score = run-at time) |
| **Bitmap** | `SETBIT/BITCOUNT` | Huge yes/no flags compactly | Daily active users: one bit per user ID (100M users ≈ 12 MB) |
| **HyperLogLog** | `PFADD/PFCOUNT` | Approximate distinct counts in ~12 KB with ~1% error | Unique visitors per page, without storing every ID |
| **Geo** | `GEOADD/GEOSEARCH` | "Nearby" queries | Drivers within 2 km ([geospatial](/fundamentals/geospatial-indexing)) |
| **Stream** | `XADD/XREADGROUP/XACK` | Append-only log with consumer groups and acks | Lightweight event log or job queue (Kafka-like, smaller scale) |
| **Pub/Sub** | `PUBLISH/SUBSCRIBE` | Fire-and-forget fan-out to *connected* subscribers | Routing chat messages to the right WebSocket gateway ([real-time](/fundamentals/real-time-communication)) |

**Leaderboard example:**

```
ZINCRBY game:leaderboard 50 "user:42"          # add points: O(log N)
ZREVRANGE game:leaderboard 0 9 WITHSCORES      # top 10
ZREVRANK game:leaderboard "user:42"            # my rank, among millions, in O(log N)
```

Doing "my rank among 10 million players" in SQL means sorting or counting rows on every request. A sorted set (a skip list plus a hash table) keeps the ranking continuously.

**Pub/Sub vs Streams:** Pub/Sub keeps nothing. A subscriber that's disconnected misses the message. Streams persist entries, track consumer-group positions and require acks. Use Pub/Sub for ephemeral signals (typing indicators), and Streams (or Kafka) when messages must not be lost.

## Atomicity: transactions and Lua

- Each command is atomic. `INCR` from 1,000 clients at once never loses an increment.
- `MULTI … EXEC` queues commands and runs them back to back with nothing interleaved. But there's **no rollback**: if one command fails, the others still run. Combine with `WATCH` for optimistic check-and-set.
- **Lua scripts** (`EVAL`) run a whole read-decide-write sequence atomically on the server. This is the standard tool for rate limiters ([rate limiting](/fundamentals/rate-limiting)), "decrement stock only if > 0", and safe lock release.

```lua
-- decrement stock only if available (flash sale); returns remaining or -1
local s = tonumber(redis.call('GET', KEYS[1]) or '0')
if s <= 0 then return -1 end
return redis.call('DECR', KEYS[1])
```

## Persistence: what survives a restart

| Mode | How | Possible data loss | Cost |
|---|---|---|---|
| **None** | Pure cache | Everything on restart | Fastest |
| **RDB snapshots** | `fork()` the process and write a point-in-time file every N minutes (copy-on-write) | Everything since the last snapshot (minutes) | The fork can briefly spike memory and latency on large datasets |
| **AOF (append-only file)** | Log every write. `appendfsync everysec` (the default) fsyncs once a second. | Up to ~1 second of writes (or none with `always`, at a large throughput cost) | Bigger files; periodic rewrite to compact them |
| **RDB + AOF** | Both | ~1 second | Common for Redis used as more than a cache |

**Rule of thumb:** if losing the data would hurt, Redis shouldn't be its **only** home. Keep the source of truth in a durable database, or use a Redis-compatible service built for durability (e.g. AWS MemoryDB, which persists writes to a multi-AZ transaction log).

## Replication and high availability

- **Replication is asynchronous:** the primary acknowledges a write, then streams it to replicas. If the primary dies before the replica receives it, **an acknowledged write is lost** after failover. (`WAIT` can require N replicas to ack, which reduces but doesn't eliminate the risk.)
- **Redis Sentinel:** separate processes monitor the primary, agree by quorum that it's down, promote a replica, and tell clients the new address. For a single dataset that fits on one machine.
- **Redis Cluster:** for datasets or throughput beyond one machine. Shards data across several primaries (each with replicas) using **16,384 hash slots**:

```
slot = CRC16(key) mod 16384      → each primary owns a range of slots
Resharding = moving slots (and their keys) between nodes, online
```

- **Multi-key commands only work within one slot.** `MGET user:42 user:43` fails if the keys live on different nodes. **Hash tags** force co-location: the slot is computed only from the part inside `{}`, so `{user:42}:profile` and `{user:42}:cart` land together.
- Managed options: AWS ElastiCache, GCP Memorystore, Azure Cache. (A 2024 licence change to Redis led to the open-source **Valkey** fork, which AWS ElastiCache also offers.)

## Memory limits and eviction

Set `maxmemory`, then choose what happens when it's full:

| Policy | Evicts | Use when |
|---|---|---|
| `noeviction` (default) | Nothing: writes fail with an error | Redis holds data you must not silently lose |
| `allkeys-lru` | Least recently used keys, any key | Pure cache (the usual choice) |
| `allkeys-lfu` | Least *frequently* used | Cache with stable popularity |
| `volatile-lru` / `volatile-ttl` | Only keys that have a TTL | Mixed: cached keys with TTLs plus permanent keys without |

Set TTLs on cache entries, and **add jitter** (e.g. 300 s ± 10%) so keys don't all expire together ([caching](/fundamentals/caching)).

## Distributed locks, carefully

Goal: only one worker processes job X at a time, across many machines.

```
acquire:  SET lock:job:X <random-token> NX PX 30000    # only if absent, auto-expires in 30 s
release:  (Lua) if GET lock:job:X == my-token then DEL lock:job:X    # never delete someone else's lock
```

- **NX** makes acquisition atomic. **PX** stops a crashed holder from locking forever. The **random token** stops you deleting a lock that expired and was taken by someone else.
- **The hard problem:** a holder can pause (GC, a slow network) longer than the TTL. The lock expires, another worker acquires it, and now **two workers believe they hold it.** No TTL-based lock fully prevents this.
- **Fix for correctness-critical work: fencing tokens.** The lock service hands out an increasing number with each acquisition, and the protected resource (the database) rejects writes carrying an older number. Or use a consensus-based coordinator (etcd, ZooKeeper) and make operations idempotent anyway.
- The multi-node **Redlock** algorithm is debated for exactly this reason. Treat Redis locks as **efficiency locks** (avoid duplicate work) rather than **correctness locks** (prevent corruption) unless you add fencing.

## Pitfalls

| Pitfall | Why it hurts | Fix |
|---|---|---|
| `KEYS *`, huge `SMEMBERS`/`HGETALL`, `DEL` of a giant key | Blocks the single thread | `SCAN`/`SSCAN`, paginate, `UNLINK` (async delete) |
| **Big keys** (a 50 MB hash) | Slow commands, uneven memory across cluster nodes, slow migrations | Split into smaller keys |
| **Hot keys** | One shard (one thread) saturated | Local in-process cache, replicate the key as `key#1..N`, read from replicas |
| No TTLs on cache keys | Memory fills, eviction behaves unexpectedly | TTL on every cache key |
| Treating Redis as the system of record | Async replication and lazy fsync can lose acknowledged writes | Durable DB as the source of truth, or MemoryDB |
| Pub/Sub for important events | Disconnected subscribers lose messages | Streams or Kafka |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Redis is fast because it's NoSQL." | It's fast because it's in RAM with a lock-free single-threaded design. |
| "Redis is only a cache." | It's a data-structure server: leaderboards, rate limits, queues, geo, presence. |
| "Single-threaded means it can't scale." | One instance handles ~100k+ ops/s. Cluster mode scales horizontally across shards. |
| "MULTI/EXEC is a transaction with rollback." | It's isolated, all-or-nothing *execution* with no rollback. Errors don't undo earlier commands. |
| "A Redis lock guarantees mutual exclusion." | Not under long pauses or failover. Add fencing tokens for correctness. |

## Interview questions

### Q: Why is Redis so fast?
All data is in memory, commands run one at a time on a single thread with no locks or context switches, the data structures are efficient, and the protocol supports pipelining. Most of the latency a client sees is the network round trip.

### Q: How would you build a real-time leaderboard for 10 million players?
A Redis sorted set: `ZINCRBY` when a score changes, `ZREVRANGE` for the top N, `ZREVRANK` for a player's rank, all O(log N). Shard by game or region if one set gets too large or hot, and persist scores to a database as the source of truth.

### Q: Can Redis lose data you wrote?
Yes. With AOF `everysec`, a crash can lose up to a second of writes, and because replication is asynchronous, a failover can lose writes the old primary had already acknowledged. Use it as a cache or a derived store, or use a durable variant, and keep the source of truth elsewhere.

### Q: How does Redis Cluster decide where a key lives, and what breaks?
It hashes the key with CRC16 modulo 16,384 slots, and each primary owns a range of slots. Multi-key operations and Lua scripts only work when all keys are in the same slot, so related keys use hash tags like `{user:42}` to co-locate.

### Q: How do you implement a distributed lock with Redis, and what's the catch?
`SET key token NX PX ttl` to acquire, and a Lua check-and-delete with the same token to release. The catch: if the holder pauses longer than the TTL, two holders can exist. For correctness, use fencing tokens checked by the resource, or a consensus system like etcd.

### Q: Pub/Sub or Streams for order events?
Streams (or Kafka). Pub/Sub delivers only to currently connected subscribers and keeps nothing. Streams persist entries, support consumer groups with acknowledgements, and let a consumer resume after a crash.

### Q: How would you count unique visitors per page per day for millions of pages?
HyperLogLog: `PFADD` each visitor ID into a per-page-per-day key and `PFCOUNT` for the estimate. About 12 KB per key with ~1% error, versus storing every ID in a set.

## Interview soundbites

- "Leaderboard is a Redis sorted set: rank lookups in log time, no sorting on read."
- "Redis is the cache and the rate-limit store, never the only copy of anything we can't lose."
- "Locks in Redis are for avoiding duplicate work; for correctness I'd add fencing tokens."
- "Related keys share a hash tag, so multi-key operations stay on one cluster slot."

## Further reading

- Redis documentation: data types, persistence, replication, cluster specification.
- Martin Kleppmann, *How to do distributed locking* (2016): the fencing-token argument.
- Josiah Carlson, *Redis in Action*.
- Related: [Caching](/fundamentals/caching), [Rate limiting](/fundamentals/rate-limiting), [Storage engines](/fundamentals/storage-engines).
