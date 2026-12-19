---
title: Back-of-the-Envelope Estimation
summary: Estimating to make decisions, not to be precise — powers of two, latency numbers, the standard conversions, a recipe for QPS, peak, storage, bandwidth, cache memory and server count, and three worked examples where each number changes the design.
category: Interview Method
order: 2
---

## Why estimate at all?

Before estimation became an interview ritual, it was how engineers avoided building the wrong thing. A team that guesses "we'll need Cassandra" without arithmetic often ends up running a distributed database for a workload that one Postgres instance would have handled. A team that guesses "one server is fine" finds out on launch day that video egress costs more than the rest of the system combined.

So estimates exist for one reason: **to make a decision.** One database or many? Does the hot set fit in memory? Is bandwidth or storage the real cost? Do we need a queue to absorb the peak? If a number doesn't change a decision, skip it.

Interviewers score this as part of *problem scoping* in the [interview framework](/fundamentals/interview-framework). What earns credit is the *conclusion* you draw from the number ("so a single primary won't take these writes"), not the arithmetic itself.

## Precise definitions

| Term | Meaning | What it is *not* |
|---|---|---|
| **DAU** | Distinct users active on a given day | Not registered users. Registered can be 5–20× DAU. |
| **QPS / RPS** | Requests (or queries) per second reaching a component | Not per user. And one user action can fan out into several internal requests. |
| **Average QPS** | Daily requests ÷ seconds in a day | Not what you size for. |
| **Peak QPS** | The highest sustained rate in the busiest window, usually 2–5× average (10× or more for flash events) | Not a one-second spike, which queues and autoscaling absorb |
| **Read/write ratio** | Reads per write | It decides between caching/replicas (read-heavy) and partitioning/queues (write-heavy) |
| **Working set / hot set** | The fraction of data that receives most of the traffic | Not the total data size. The hot set is what the cache must hold. |
| **Bandwidth** | Bytes per second in (ingress) or out (egress) | Not QPS. A low QPS of video can be a huge bandwidth. |

## Numbers worth memorising

### Powers of two and data units

| Power | Approx | Name | Quick feel |
|---|---|---|---|
| 2¹⁰ | 10³ (thousand) | KB | A short JSON document |
| 2²⁰ | 10⁶ (million) | MB | A compressed photo |
| 2³⁰ | 10⁹ (billion) | GB | An hour of SD video; a laptop's RAM is tens of these |
| 2⁴⁰ | 10¹² (trillion) | TB | A large single database; one big disk |
| 2⁵⁰ | 10¹⁵ (quadrillion) | PB | Media platforms, data lakes |

Handy record sizes:

| Thing | Size |
|---|---|
| Integer / timestamp | 4–8 bytes |
| UUID | 16 bytes (36 as a string) |
| Lat/long pair | 16 bytes |
| Short text post or chat message with metadata | ~0.5–1 KB |
| Typical database row (user, order) | ~0.5–2 KB |
| Compressed photo | ~200 KB–2 MB |
| One minute of video | ~5 MB (480p) to ~50 MB (1080p+), per rendition |

### Latency numbers (orders of magnitude)

| Operation | Roughly | Relative to a memory read |
|---|---|---|
| L1 cache reference | ~1 ns | — |
| Main memory reference | ~100 ns | 1× |
| Read 1 MB sequentially from memory | ~10 µs | — |
| SSD random read | ~100 µs | 1,000× |
| Round trip within a data centre / AZ | ~0.5 ms | 5,000× |
| Read 1 MB sequentially from SSD | ~0.5–1 ms | — |
| HDD seek | ~10 ms | 100,000× |
| Round trip across a continent | ~50–80 ms | — |
| Round trip across the globe | ~150 ms | — |

What these numbers decide:

- **Memory is about a thousand times faster than going over the network to a disk.** That's why a [cache](/fundamentals/caching) in front of a database works, and why [Redis](/fundamentals/redis) answers in well under a millisecond.
- **A cross-region call costs 50–150 ms.** One on the hot path eats a large part of a 200 ms budget, which is why synchronous cross-region replication is expensive ([CAP & PACELC](/fundamentals/cap-pacelc-consistency)).
- **Sequential beats random.** Append-only logs (Kafka, LSM trees) are fast at writes because they avoid random I/O ([storage engines](/fundamentals/storage-engines)).
- **Hops add up.** Five sequential internal calls at ~1–5 ms each (with serialisation) is already 5–25 ms before any real work.

### Availability nines

| Availability | Downtime per year | Per month |
|---|---|---|
| 99% | 3.65 days | 7.3 h |
| 99.9% | 8.8 h | 43 min |
| 99.99% | 53 min | 4.3 min |
| 99.999% | 5.3 min | 26 s |

Components **in series** multiply availabilities: three 99.9% dependencies on the request path give about 99.7%. Components **in parallel** multiply *failure* probabilities: two independent 99.9% replicas give 1 − 0.001² ≈ 99.9999%, provided failover works and the failures really are independent. This is the arithmetic behind "remove single points of failure" ([reliability & observability](/fundamentals/reliability-and-observability)).

### The standard conversions

| Conversion | Value | Use |
|---|---|---|
| Seconds in a day | 86,400 ≈ **10⁵** | Daily volume → per second |
| 1M requests/day | ≈ **12 req/s** | The anchor to remember |
| 100M requests/day | ≈ 1,200 req/s | |
| 1B requests/day | ≈ 12,000 req/s | |
| Seconds in a month | ≈ 2.5 × 10⁶ | Monthly volume → per second |
| Seconds in a year | ≈ 3 × 10⁷ | Yearly storage growth |
| 1 Gbps | ≈ 125 MB/s | Network card / link capacity |

Rounding 86,400 up to 100,000 makes the daily-to-per-second step a matter of moving the decimal point. The error is about 15%, and you should say you're rounding.

## The recipe, step by step

Each line produces one number, and each number has a design question attached.

| Step | Formula | Design question it answers |
|---|---|---|
| **1. Users** | DAU, actions per user per day | Scale of everything else |
| **2. Average QPS** | DAU × actions ÷ 10⁵ | Rough load |
| **3. Peak QPS** | Average × 2–5 (more for events) | What to size servers, databases and rate limits for |
| **4. Read/write split** | Reads per write | Cache and replicas, or partitioning and queues? |
| **5. Storage growth** | Writes/day × record size × retention (× 3 for replication) | One database or sharded? Hot vs cold tiers? |
| **6. Bandwidth** | QPS × payload size, ingress and egress separately | CDN needed? Where is the cost? |
| **7. Cache memory** | ~20% of daily read data (the 80/20 rule) | Does the hot set fit in one cache node? |
| **8. Servers** | Peak QPS ÷ QPS per server, plus headroom | Rough fleet size, and whether it's small enough not to matter |

### Rules of thumb for capacity per box

These vary hugely with the workload, so state them as assumptions.

| Component | Rough capacity |
|---|---|
| Stateless app server (Node/NestJS, simple I/O-bound handlers) | ~1k–5k req/s per instance |
| Postgres primary on a large instance | ~5k–20k simple writes/s; reads higher with good indexes |
| Redis single node | ~100k+ simple ops/s; memory up to tens of GB |
| Kafka partition | ~10 MB/s write; a cluster scales by adding partitions and brokers |
| One WebSocket server | ~50k–100k+ mostly idle connections, memory-bound |

### The cache estimate (80/20)

The 80/20 rule assumes about 20% of items receive 80% of reads. So caching the hottest 20% of a day's read data catches most requests:

```
cache memory ≈ 0.2 × (read requests/day × bytes per item)
```

This overestimates when many reads hit the same items (which is common), so treat it as an upper bound. If the answer fits in one Redis node (tens of GB), caching is cheap. If it's terabytes, rethink what is worth caching.

```widget
estimation
```

## Worked example 1: URL shortener

**Assumptions:** 100M new short URLs per month, 100:1 read-to-write ratio, keep links for 5 years, 500 bytes per record.

| Number | Arithmetic | Decision it drives |
|---|---|---|
| Writes | 100M ÷ 2.5 × 10⁶ s ≈ **40/s**, peak ~100/s | Trivial for one database primary. No write sharding needed for throughput. |
| Reads | 40 × 100 = **4,000/s**, peak ~10k/s | Read-heavy: put a cache in front; redirects should rarely touch the database |
| Total records | 100M × 12 × 5 = **6 billion** | Needs a short ID space: base62 with 7 characters gives 62⁷ ≈ 3.5 trillion, plenty ([unique ID generation](/fundamentals/unique-id-generation)) |
| Storage | 6B × 500 B = **3 TB** (~9 TB with 3 replicas) | Too large to be comfortable on one small instance over time; a key-value store, or a partitioned relational table, keyed by short code |
| Cache | 4k/s × 10⁵ s ≈ 400M reads/day; 20% × 400M × 500 B ≈ **40 GB** | Fits in a small Redis cluster. Hit rates will be very high because popular links dominate. |

**Design consequence:** the interesting parts are ID generation and caching, not write throughput. Saying "40 writes a second" out loud stops you from over-engineering the write path.

## Worked example 2: chat app

**Assumptions:** 50M DAU, each sends 40 messages a day, 200 bytes per message, keep history for 1 year, 10M concurrent connections at peak.

| Number | Arithmetic | Decision it drives |
|---|---|---|
| Message writes | 50M × 40 = 2B/day ÷ 10⁵ ≈ **20k/s**, peak ~60k/s | Above a comfortable single relational primary for sustained writes; partition message storage by conversation ID, often in a wide-column store ([NoSQL deep dive](/fundamentals/nosql-deep-dive)) |
| Storage | 2B × 200 B = 400 GB/day → **~150 TB/year** (×3 replicated) | Must be partitioned; old history can move to cheaper tiers |
| Connections | 10M ÷ ~50k per server = **~200 gateway servers** | Persistent connections need a dedicated, stateful gateway tier and a way to find which server holds a user ([real-time communication](/fundamentals/real-time-communication)) |
| Delivery fan-out | Group messages multiply deliveries; 60k/s writes may mean several hundred thousand deliveries/s | Route deliveries through a log or queue between write and fan-out ([message queues & Kafka](/fundamentals/message-queues-and-kafka)) |
| Bandwidth | 60k/s × 200 B ≈ 12 MB/s in, a multiple out | Small. Bandwidth is not the problem here; connection count is. |

**Design consequence:** chat is bounded by **connections and write throughput**, not bandwidth. That points the deep dive at the connection tier, ordering within a conversation, and the partitioned message store.

## Worked example 3: video upload platform

**Assumptions:** 1M uploads a day, 100 MB average original, transcoded into renditions totalling ~1.5× the original, 200M views a day at an average 50 MB streamed per view.

| Number | Arithmetic | Decision it drives |
|---|---|---|
| Upload rate | 1M ÷ 10⁵ = **10 uploads/s** | Request rate is tiny; the problem is size. Clients upload directly to object storage with pre-signed URLs, in resumable chunks, not through app servers ([CDN & object storage](/fundamentals/cdn-and-object-storage)) |
| Ingress | 10/s × 100 MB = **1 GB/s ≈ 8 Gbps** | Too much to proxy through an API tier |
| Storage | 1M × 100 MB × 2.5 = **250 TB/day ≈ 90 PB/year** | Object storage with lifecycle tiering; the metadata database stays small by comparison |
| Transcoding | 1M videos/day, each needing minutes of CPU per rendition | A queue of jobs and an autoscaled worker fleet ([batch & stream processing](/fundamentals/batch-and-stream-processing)) |
| Egress | 200M × 50 MB = 10 PB/day ÷ 10⁵ ≈ **100 GB/s ≈ 800 Gbps** average | Impossible from one origin; a CDN is mandatory and egress is the dominant cost |
| Metadata | 1M rows/day × 2 KB = 2 GB/day | One relational database handles it for years |

**Design consequence:** this is a **bandwidth and storage** problem. The numbers decide three things at once: direct-to-storage uploads, an async transcoding pipeline, and CDN delivery.

## How each number changes the design

| If the estimate says… | Then the design… |
|---|---|
| Writes < ~5k/s | One relational primary is fine; spend the deep dive elsewhere |
| Writes ≫ 10k/s sustained | Partition the write path, or buffer through a log ([database scaling](/fundamentals/database-scaling)) |
| Read/write > 10:1 | Cache and read replicas ([replication](/fundamentals/replication)) |
| Hot set < ~50 GB | Fits in a small Redis deployment |
| Data > a few TB and growing fast | Plan partitioning and cold tiers early |
| Payloads are MBs (media) | Object storage + CDN; never through app servers |
| Millions of concurrent connections | A dedicated stateful connection tier |
| Peak ≫ average (flash sale, match day) | Queues to absorb, rate limits, pre-scaling ([rate limiting](/fundamentals/rate-limiting)) |

## Common mistakes

| Mistake | Why it hurts | Instead |
|---|---|---|
| Computing numbers that decide nothing | Burns five minutes of a 45-minute round | Ask "what decision does this number make?" before computing it |
| Sizing for average, not peak | Systems fail at peak | Multiply by 2–5× and say why (commute hours, match time) |
| Forgetting replication and indexes in storage | Real disk use is 3× or more | Multiply by the replication factor; add ~30% for indexes |
| Confusing QPS with bandwidth | Video at 10 req/s can saturate a link | Compute both when payloads are large |
| Forgetting internal fan-out | One user request can be ten internal calls | Estimate the hottest internal path too |
| Treating the result as precise | False confidence | Round, state assumptions, keep one significant figure |
| Not stating the conclusion | The interviewer has to guess why you did the maths | End each number with "so…" |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "The interviewer is checking my arithmetic." | They are checking whether numbers drive your decisions. A rounded number with the right conclusion beats an exact number with none. |
| "Bigger numbers mean I need NoSQL." | A tuned Postgres primary handles thousands of writes per second. The access pattern and growth rate matter more than the headline number. |
| "Every design needs storage, QPS and bandwidth estimates." | Compute only what's relevant. For a rate limiter, memory per key matters; for video, egress does. |
| "80/20 means the cache holds exactly 20% of data." | It's a heuristic upper bound for the hot set. Real skew is often stronger, so caches can be smaller. |
| "Latency numbers are outdated, so they're useless." | Exact values change; the ratios between memory, SSD, network and cross-region don't change much, and the ratios are what you reason with. |

## Interview questions

### Q: Estimate the QPS for 100M DAU who each post twice and read 50 posts a day.
Writes: 200M/day ÷ 10⁵ ≈ 2k/s, peak ~6k/s. Reads: 5B/day ÷ 10⁵ ≈ 50k/s, peak ~150k/s. It's read-heavy at 25:1, so I'd cache timelines and use replicas; the write path is modest and one partitioned store handles it.

### Q: How much storage for 500M photos a day at 2 MB, kept for 5 years?
500M × 2 MB = 1 PB/day, × 365 × 5 ≈ 1.8 EB before replication. Media dominates everything, so it lives in object storage with lifecycle tiering behind a CDN. The metadata database is tiny by comparison.

### Q: Why, from first principles, is peak more important than average?
Capacity has to exist at the moment demand arrives; you can't borrow it from the quiet hours. Systems fail when queues build faster than they drain, which only happens at peak. So servers, connection pools, database capacity and rate limits are sized for peak, while cost is driven by average.

### Q: How precise should estimates be?
Within an order of magnitude. That's enough to choose between one database and a sharded cluster, or memory and disk. Round aggressively, say you're rounding, and keep one significant figure.

### Q: How do you estimate the cache size for a read-heavy service?
Take daily reads × item size, then assume about 20% of items get 80% of traffic and size the cache for that slice. Then check whether it fits a single node or needs a cluster, and say the number is an upper bound because real skew is usually stronger.

### Q: Walk me through how you'd decide whether uploads go through your API servers.
Multiply upload rate by file size. If it's thousands of small JSON bodies, the API handles it fine. If it's 10 uploads a second of 100 MB each, that's 8 Gbps, which would tie up app servers and connections for minutes per request, so clients upload directly to object storage with pre-signed URLs and the API only records metadata.

### Q: How many servers do you need for 50k peak QPS?
Assume a stateless instance handles ~2k req/s for this workload, so 25 instances, then add headroom for an AZ failure and deploys: around 35–40. The important point is that the app tier scales horizontally and isn't the bottleneck; the database behind it is what to examine next.

## Interview soundbites

- "I'll round a day to 10⁵ seconds to keep the maths easy, so a million a day is about 12 a second."
- "That's about 40 writes a second, so write throughput isn't the hard part here; ID generation and caching are."
- "Peak is roughly 3× average, so I'll size for about X QPS."
- "The hot set is around 40 GB, which fits in a small Redis cluster."
- "Egress is 800 Gbps, so a CDN isn't an optimisation here; it's the only way this works."

## Further reading

- Jeff Dean's "Numbers Everyone Should Know" talk, and the updated latency tables that circulate from it.
- Alex Xu, *System Design Interview – An Insider's Guide*, Vol. 1: the estimation chapter.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 1: describing load and performance with percentiles.
- Next: [scaling from zero to millions](/fundamentals/scaling-zero-to-millions), which shows the symptom behind each number crossing a threshold.
- Related: [Scaling thresholds & decisions](/fundamentals/scaling-thresholds-and-decisions).
