---
title: Caching
summary: Where to cache, read/write strategies (cache-aside, read/write-through, write-behind), eviction, invalidation, and the failure modes — stampedes, hot keys, penetration.
category: Storing Data
order: 54
---

## Why cache?

Two facts make caching work:

1. **Memory is far faster than recomputing or re-reading.** A Redis lookup is ~0.5 ms including the network. A database query might be 5–50 ms, and a call to another service or an external API 100+ ms.
2. **Access is skewed.** In most systems a small fraction of keys (popular products, celebrity profiles, today's config) receives most of the traffic, so a cache holding a small slice of the data can absorb most reads.

A cache trades **freshness and memory cost** for **latency and backend load**.

### The maths of the hit ratio

```
effective latency = hit_ratio × cache_latency + (1 − hit_ratio) × backend_latency
DB load            = (1 − hit_ratio) × request rate
```

With 10,000 reads/s, a 1 ms cache and a 20 ms database:

| Hit ratio | Effective latency | Requests reaching the DB |
|---|---|---|
| 80% | 4.8 ms | 2,000/s |
| 95% | 1.95 ms | 500/s |
| 99% | 1.19 ms | 100/s |

Going from 95% to 99% looks small, but it cuts database load **5×**. It also means a **cold or failed cache multiplies DB load 20–100×** instantly. Size the database to survive, or protect it (see stampedes below).

## Where caches live

| Layer | Example | Caches |
|---|---|---|
| Client | Browser/HTTP cache, app memory | Static assets, API responses with `Cache-Control` |
| Edge | CDN | Images, video, JS, public API responses |
| Gateway / reverse proxy | Nginx, Varnish | Whole responses |
| Application | In-process LRU | Config, very hot small objects |
| Distributed cache | Redis, Memcached | Sessions, query results, computed objects, counters |
| Database | Buffer pool, query cache | Pages/rows |

## Read & write strategies

| Strategy | How it works | Pros | Cons | Use when |
|---|---|---|---|---|
| **Cache-aside (lazy)** | App reads cache → on miss read DB → populate cache | Only caches what's used; cache failure ≠ outage | First request slow; possible stale data | Default for most read-heavy apps |
| **Read-through** | Cache library loads from DB on miss | Simpler app code | Cache layer must know DB | Same as above with a smart cache |
| **Write-through** | Write cache and DB synchronously | Cache always fresh | Higher write latency; caches unread data | Read-after-write critical data |
| **Write-behind (write-back)** | Write cache, flush to DB async | Very fast writes, batching | **Data loss** if cache dies before flush | Counters, analytics, view counts |
| **Write-around** | Write DB only, cache fills on read | Avoids polluting cache with write-once data | First read misses | Logs, rarely re-read data |

## Invalidation (the hard part)

- **TTL** — simplest safety net; choose by tolerable staleness (seconds for prices, hours for profiles).
- **Delete on write** — after updating the DB, delete the cache key (prefer delete over set to avoid races).
- **Event-driven** — DB change stream (CDC) invalidates/updates caches.
- **Versioned keys** — `user:42:v7`; bump version to invalidate everything at once.

Race to know: *read miss → read old DB value → (concurrent write + delete) → set old value into cache*. Mitigate with short TTLs, delayed double-delete, or version checks.

## Eviction policies

| Policy | Evicts | Good for |
|---|---|---|
| LRU | Least recently used | General purpose (default choice) |
| LFU | Least frequently used | Stable popularity (top products) |
| FIFO | Oldest inserted | Simple, rarely best |
| TTL-based | Expired keys | Time-bounded data |

## Failure modes & fixes

| Problem | What happens | Fix |
|---|---|---|
| **Cache stampede / thundering herd** | Hot key expires, thousands of requests hit DB at once | Request coalescing / single-flight lock, early probabilistic refresh, stale-while-revalidate |
| **Cache penetration** | Requests for keys that don't exist always miss | Cache negative results briefly; Bloom filter |
| **Cache avalanche** | Many keys expire together or cache cluster restarts | Jitter TTLs; warm-up; replicas; rate-limit DB |
| **Hot key** | One key overloads a single cache shard | Local in-process cache, key replication (`key#1..n`) |
| **Inconsistency** | Users see stale data | TTL + invalidation; don't cache what must be exact (balances) |

You can watch a stampede happen, and try each fix, in the [thundering herd playground](/read/system-design/playground/thundering-herd).

## Redis vs Memcached

| | Redis | Memcached |
|---|---|---|
| Data types | Strings, hashes, lists, sets, sorted sets, streams, **geo**, HyperLogLog | Strings only |
| Persistence | RDB/AOF optional | None |
| Replication / cluster | Built in | Client-side sharding |
| Threads | Mostly single-threaded per shard | Multi-threaded |
| Pick when | You need data structures, geo, locks, leaderboards, pub/sub | Pure simple caching at huge scale |

## Interview questions

### Q: Cache-aside vs write-through?
Cache-aside loads on a miss and the app deletes keys on write — simple and resilient to cache failure. Write-through updates cache and DB together, so reads are always fresh but writes are slower and you cache data nobody reads.

### Q: A hot key's TTL expires and the database melts. What happened?
A cache stampede: thousands of misses hit the database at once. Fix with request coalescing (one rebuilder), early refresh before expiry, stale-while-revalidate and jittered TTLs.

### Q: Why delete the cache key on update instead of setting it?
Two concurrent updates can set values in the wrong order and leave stale data. Deleting forces the next reader to load the current value.

### Q: What should you not cache?
Values that must be exact at all times (balances at checkout, stock at the moment of sale) unless you have a strict invalidation story, and data that's rarely re-read.

### Q: Why does going from a 95% to a 99% hit ratio matter so much?
Backend load is proportional to the miss rate, so 5% misses becomes 1%: five times less database traffic. The flip side is that losing the cache multiplies database load by the same factor, so the database must survive a cold cache or be protected from it.

### Q: How do you keep a cache consistent with the database?
Treat the database as the source of truth: on writes, delete the key (rather than set it), keep TTLs as a safety net, and for many writers or derived caches, invalidate from a CDC stream so no code path can forget. Accept a bounded staleness window and don't cache values that must be exact at the moment of use.

### Q: Walk me through a cache-aside read and write.
Read: check the cache, return on a hit; on a miss, read the database, store the value with a TTL, return it. Write: update the database, then delete the cache key so the next read reloads the fresh value. A concurrent stale read can still repopulate an old value, which short TTLs or version checks bound.

## Interview soundbites

- "Cache-aside with a 30s TTL; on writes I delete the key. Staleness of 30s is fine for this view."
- "I won't cache wallet balances — they must be exact; I'll cache the fare estimate instead."
- "To avoid a stampede on the surge-multiplier key I'll use single-flight refresh and jittered TTLs."

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Add a cache to fix a slow database." | First fix the query or index. A cache hides the problem until the cache is cold. |
| "The cache is optional, so it can fail." | At a 99% hit ratio, losing it sends 100× the load to the DB. Plan for cache failure. |
| "Set the new value in the cache on write." | Concurrent writers can set values in the wrong order. Delete, and let the next read repopulate. |
| "Longer TTL = better." | Longer TTLs raise the hit ratio but also staleness. Pick the TTL from what the business can tolerate. |

## Further reading

- Nishtala et al., *Scaling Memcache at Facebook* (NSDI 2013): leases, thundering herds, regional invalidation.
- Related: [Redis in depth](/fundamentals/redis), [CDN](/fundamentals/cdn-and-object-storage), [HTTP caching](/fundamentals/rest-and-http).
