---
title: Scaling Thresholds & Decision Reasoning
summary: The "why this, at this number" page. Turning users into requests per second correctly, rough ceilings for Postgres, Redis, Kafka, RabbitMQ, Node services, ALB, API Gateway and WebSockets, the first warning signals, decision cards for every common choice (monolith vs services, REST vs WebSocket vs SSE, cache, CDN, queue, replicas vs sharding, SQL vs NoSQL, consistency vs availability) with pros, cons and cost, five worked growth stages, and honest answers for tools you haven't used.
category: Interview Method
order: 5
---

## The problem: knowing the tools isn't the same as knowing when

Most candidates can explain what Kafka, Redis and read replicas are. Far fewer can say **when** they become necessary, which is what an interviewer is actually testing. Compare:

- **Weak:** "We'll add Kafka and Redis for scale."
- **Strong:** "At 5M DAU that's ~3k requests/s on average, ~9k at peak, and only ~900 writes/s. One Postgres primary handles that comfortably, so no Kafka on the write path. Reads are 90% of the traffic and very skewed, so a Redis cache takes most of them off the database. The real pressure is storage: ~9 TB a year, so I'd plan partitioning by month."

The second answer shows four things interviewers listen for:

1. **A number,** derived from the requirements.
2. **A ceiling:** roughly where the current component stops coping.
3. **The headroom** between them, which decides whether to act now or later.
4. **The price** of the next step: money, operational work, and lost guarantees.

This page collects the numbers and the reasoning. It builds on [back-of-envelope estimation](/fundamentals/back-of-envelope-estimation) (the arithmetic) and [scaling from zero to millions](/fundamentals/scaling-zero-to-millions) (the order of the steps).

### A warning about every number on this page

Every ceiling here is an **order-of-magnitude range for a single, well-tuned node on modern cloud hardware**, for simple operations. Real limits depend on row and payload size, indexes, query shape, durability settings, hardware and how much work each request does. In an interview, say exactly that: *"roughly, for simple operations; I'd confirm with a load test."* Interviewers want to see that you know the order of magnitude and the reason behind it, not a benchmark figure.

## Explain it like I'm five

| Idea | The everyday picture | Bridge to say in the interview |
|---|---|---|
| Ceiling | A lift says "max 8 people". It won't snap at 9, but it gets slow and risky | "Each component has a rough comfortable maximum; I size against it with headroom." |
| Headroom | Filling a glass only to 70% so you can carry it without spilling | "I keep peak load below ~60–70% of capacity so a spike or a failed node doesn't tip us over." |
| Reads vs writes | Lots of people *reading* the school notice board is easy; lots of people *writing* on it at once causes a queue for the pen | "Reads scale by copying (cache, replicas); writes scale by splitting (sharding) or smoothing (queues)." |
| Choosing the next tool | You don't buy a bus to drive one child to school | "The upgrade has to be justified by a number, because every new component has a running cost." |

## Step 1: turn users into numbers correctly

### The conversions

| Conversion | Value |
|---|---|
| Seconds in a day | 86,400 ≈ 10⁵ (round up and say so) |
| **1M requests/day** | **≈ 12 requests/s** (the anchor to remember) |
| 100M requests/day | ≈ 1,200 requests/s |
| 1B requests/day | ≈ 12,000 requests/s |
| 1 request/s sustained for a month | ≈ 2.6M requests/month (useful for per-request pricing) |

### The recipe, with the common mistakes

```
DAU × requests per user per day        = requests/day
requests/day ÷ 86,400                  = AVERAGE requests/s
average × 2–3 (×5–10 for events)       = PEAK requests/s       ← size for this
peak × write share (e.g. 10%)          = PEAK writes/s         ← decides the database
writes/day × bytes × days kept × 3     = storage (3 = replication/backups) ← decides partitioning
peak concurrent users ≈ 5–20% of DAU   = open connections       ← decides WebSocket fleet
```

**Mistakes that cost points:**

| Mistake | Correction |
|---|---|
| "Peak users = DAU × 2" | DAU is spread over the day. Peak **concurrent** users are usually 5–20% of DAU. What you multiply by 2–3 is the peak **request rate**. |
| Treating all requests as database writes | Most products are 80–99% reads. Reads and writes have completely different fixes, so always split them. |
| Sizing for the average | Systems fail at peak. Size for peak and keep headroom on top. |
| Forgetting storage growth | A modest write rate can still produce terabytes a year, which often becomes the first database pain. |
| Ignoring fan-out | One user action can cause many internal calls or writes (a post to 1,000 followers is 1,000 feed writes). Multiply it in. |

### Worked example: 5M DAU, 50 requests each per day

```
requests/day     = 5M × 50                 = 250M
average          = 250M ÷ 86,400            ≈ 2,900 req/s
peak (×3)                                   ≈ 8,700 req/s
writes (10%)     = peak writes              ≈ 870 writes/s
                   writes/day = 25M
storage (1 KB)   = 25M × 1 KB = 25 GB/day   ≈ 9 TB/year (×3 with replicas and backups ≈ 27 TB)
concurrent users ≈ 5–20% of 5M              ≈ 250k–1M at peak
```

**What these numbers say about the design:**

- 8,700 req/s ÷ ~2,000 per Node instance ≈ 5 instances; run **8–10** across availability zones for headroom and failures. Easy.
- 870 writes/s is **far below** one Postgres primary's ceiling. No sharding, no Kafka needed for write throughput.
- 7,800 reads/s at peak is fine for Postgres with good indexes, but a cache cuts database load and latency cheaply. Add it once reads are measurably hot.
- **Storage (~9 TB/year)** is the real long-term pressure: partition the big table by time, archive old data to S3, and plan sharding only if the hot working set outgrows one node.
- If the app needs live updates, 250k–1M concurrent connections means a **dedicated WebSocket tier** of ~10–20 servers.

## Step 2: know the rough ceilings

### Postgres (single primary, e.g. RDS or Aurora on a large instance)

| Dimension | Rough comfortable ceiling | Why it's the limit |
|---|---|---|
| **Durable single-row writes** | **~5k–20k/s** typical; ~50k+/s with batching and tuning; bulk `COPY` reaches hundreds of thousands of rows/s | Every commit flushes the WAL to disk (group commit helps), updates every index, and is replicated |
| **Simple indexed reads** | Tens of thousands to a few hundred thousand/s, if the working set fits in memory | CPU and the buffer cache; falls sharply once reads hit disk |
| **Connections** | A few hundred active; low thousands total with care | Each connection is an OS process using several MB; context switching grows |
| **Data size per node** | Comfortable up to a few TB; single tables beyond a few hundred GB need partitioning | Vacuum, index builds, backups, restores and major-version upgrades all slow down with size |
| **Update-heavy rows** | Rows updated many times per second become a problem | MVCC writes a new row version per update, leaving dead tuples for vacuum to clean |
| **Read replicas** | Several (Aurora allows up to 15) | Each replays the full write stream; replicas scale reads, never writes |

**Warning signals:** CPU above ~70% for long periods, p99 query latency rising, disk I/O or WAL write throughput saturated, replication lag growing, autovacuum falling behind (table bloat), connections near `max_connections`, lock waits.

**The ladder, cheapest first:**

```
 1. Fix queries and indexes (EXPLAIN ANALYZE)       ← usually the biggest win, free
 2. Bigger instance (vertical scaling)               ← minutes of work, ~2× per step
 3. PgBouncer / RDS Proxy for connections
 4. Cache hot reads (Redis) + read replicas
 5. Partition big tables (by time or tenant), archive old data
 6. Move non-transactional workloads out:
      search → Elasticsearch · analytics → Snowflake · counters → Redis · logs/events → Kafka/S3
 7. Smooth write bursts with a queue and batch the writes
 8. Shard (by tenant or user) or move to distributed SQL (Citus, CockroachDB, Spanner, Aurora Limitless)
 9. Move a specific access pattern to NoSQL (DynamoDB, Cassandra) when it fits that model
```

**Worked example from the ride-booking design:** 1M active drivers sending a location every 4 s is **~250k writes/s**. That's 10× or more beyond a single primary's comfortable range. But the deeper reason not to use Postgres is the **shape of the data**: each location is overwritten 4 s later, only the latest value matters for matching, and losing one ping is harmless. Paying for a durable WAL flush, index updates and a dead tuple on every ping is waste. So the current position goes to **in-memory Redis (geo commands)**, the stream goes to **Kafka**, and history is written to cheap storage **in batches**. Postgres keeps what needs transactions: trips, payments, accounts. See [ride booking](/systems/ride-booking).

### Redis (single node)

| Dimension | Rough ceiling | Why |
|---|---|---|
| Simple operations (GET/SET/INCR) | ~100k–1M ops/s; more with pipelining | Commands run on one main thread, all in memory |
| Memory | Tens to low hundreds of GB per node | Everything must fit in RAM; RAM is the cost driver |
| Latency | Sub-millisecond inside an AZ | Until a slow command (`KEYS`, huge values) blocks the single thread |

**Warning signals:** memory above ~75% with evictions starting, one CPU core pinned at 100%, latency spikes from big keys or slow commands, one hot key taking most of the traffic.

**Next steps:** Redis Cluster (data spread over 16,384 slots across nodes) for memory and throughput; read replicas for read-heavy keys; a local in-process cache for extremely hot keys; split big keys. Remember Redis is a **cache or ephemeral store** unless you deliberately configure persistence and accept its limits. See [Redis](/fundamentals/redis).

### Kafka

| Dimension | Rough ceiling | Why |
|---|---|---|
| Per partition | ~10 MB/s of writes is a safe planning figure (often more) | One partition is one ordered log on one leader broker |
| Per broker | Hundreds of MB/s | Sequential disk writes and the OS page cache |
| Per cluster | Millions of messages/s | Scales by adding partitions and brokers |
| Consumer parallelism | At most one consumer per partition in a group | Extra consumers sit idle |
| Latency | A few ms to tens of ms end to end | Batching trades latency for throughput |

**When Kafka is worth its cost:** high-volume event streams (tens of thousands of messages/s and up), **several independent consumers** of the same data, **replay** (rebuild a read model, reprocess after a bug), ordered processing per key, or feeding analytics and CDC pipelines.

**When it isn't:** a few hundred background jobs a minute for one consumer. A managed queue (SQS) or RabbitMQ is simpler and cheaper to run. Kafka is a cluster to operate (or a managed service such as MSK or Confluent to pay for), with partition planning and consumer-lag monitoring. See [message queues & Kafka](/fundamentals/message-queues-and-kafka).

### RabbitMQ and SQS

| | RabbitMQ | SQS |
|---|---|---|
| Rough throughput | Tens of thousands of msg/s per queue; scale out with more queues | Standard queues: effectively unlimited; FIFO queues: limited per message group and per queue (check current quotas) |
| Strengths | Flexible routing (topic and header exchanges), priorities, low latency, per-message acknowledgement | Zero operations, pay per request, dead-letter queues built in |
| Limits | One queue lives mainly on one node; no replay once a message is consumed | No replay; at-least-once delivery with occasional duplicates (standard queues); max message size 256 KB |
| Choose when | Task distribution with complex routing, you already run it | On AWS, you want a job queue without running a broker |

The deciding question between these and Kafka: **does anyone need to read the same message again, or do several independent consumers need it?** If yes, Kafka. If it's "do this job once", a queue.

### Node.js / NestJS service instances

| Dimension | Rough ceiling | Why |
|---|---|---|
| Simple I/O-bound JSON endpoints | ~1k–5k req/s per process | JavaScript runs on one thread per process |
| CPU-heavy work (image resizing, big JSON, crypto) | Far less, and it blocks *every* request on that process | The event loop can't serve anything else while computing |

**Warning signals:** event-loop lag above ~50–100 ms, CPU near 100% on the process, p99 latency rising with load.

**Next steps:** more pods (stateless services scale horizontally almost linearly); Kubernetes HPA on CPU or request rate; move CPU-heavy work to worker threads or a separate worker service fed by a queue.

### AWS front door: ALB, NLB, API Gateway, CloudFront

| | Rough capacity | Cost shape | Choose when |
|---|---|---|---|
| **ALB** (layer 7) | Scales automatically; very sudden huge spikes may need pre-warming (ask AWS) | Hourly + capacity units; cheap at high volume | HTTP routing by path or host to services or Kubernetes; the default front door |
| **NLB** (layer 4) | Millions of requests/s, very low latency, static IPs | Hourly + capacity units | Raw TCP/UDP, extreme throughput, static IPs for partners' allow-lists |
| **API Gateway** (REST / HTTP API) | Default account quota around 10k req/s per region (raisable); ~29 s default integration timeout; 10 MB payloads | **Per request**: roughly $1 per million for HTTP APIs, ~$3.50 per million for REST APIs (check current pricing) | Serverless backends, per-key throttling and usage plans, auth built in, low-to-medium traffic |
| **CloudFront** (CDN) | Global, built for very high volume | Per GB out and per request, cheaper per GB than serving from the origin region | Static assets, media, cacheable APIs, TLS near users |

**Cost reasoning worth saying aloud:** 10k req/s sustained is ~26 billion requests a month. At ~$1 per million that's ~$26k/month in API Gateway request fees alone, while an ALB handling the same load costs a small fraction of that. **Per-request pricing is cheap when traffic is low and expensive when it's high.** That's why high-volume APIs usually sit behind an ALB (or a gateway running on your own Kubernetes ingress) and serverless gateways suit spiky or low-volume APIs. See [proxies, gateways & Ingress](/fundamentals/proxies-gateways-and-ingress).

### WebSocket servers

| Dimension | Rough ceiling | Why |
|---|---|---|
| Mostly idle connections per server | ~50k–100k+ with tuning | Each connection costs memory (KBs to tens of KBs) and a file descriptor |
| Message fan-out | Limited by CPU and network as messages × recipients grows | Broadcasting to a big room multiplies work |
| Managed (API Gateway WebSocket) | Connections capped in duration (about 2 hours) and closed when idle (about 10 minutes) | Fine for moderate scale; per-message and per-minute pricing |

**Sizing:** 1M concurrent connections ÷ ~75k per server ≈ 14 servers, plus headroom. Servers are **stateful** (each holds its sockets), so you also need a connection registry or pub/sub (Redis pub/sub, or Kafka for durable streams) to route a message to whichever server holds the recipient, heartbeats to detect dead connections, and reconnection with jittered backoff so a server restart doesn't cause a stampede. See [real-time communication](/fundamentals/real-time-communication).

## Step 3: decision cards

Each card is a decision with a trigger, a reason, the cost, and the point where the upgrade **isn't** worth it.

### Monolith → microservices

| | Monolith (modular) | Microservices |
|---|---|---|
| Choose when | One team or a few; product still changing shape; any traffic level | Many teams blocking each other's deploys; parts with very different scaling, reliability or technology needs |
| Pros | One deploy, local transactions, simple debugging, no network between modules | Independent deploys and scaling, fault isolation, team autonomy |
| Cons | Deploys couple everyone; one bad module can crash all | Network failures, sagas instead of transactions, tracing, platform cost |
| Cost | Low | A platform team, Kubernetes or similar, observability tooling, more on-call |

**The key reasoning:** the trigger is **team and deploy friction**, not traffic. A well-built monolith scales horizontally behind a load balancer to millions of users; Stack Overflow famously served huge traffic from a small number of servers. A useful rule: under ~20–30 engineers, a modular monolith is usually the right default. Extract a service when a specific module has a measured reason: a different scaling profile (video transcoding), a different reliability need (payments), or a team constantly blocked by others. See [microservices vs monolith](/fundamentals/microservices-vs-monolith).

### Add a cache

| Add a cache when | Don't, yet, when |
|---|---|
| Reads outnumber writes by ~10:1 or more | Writes dominate, or every read is unique |
| The same items are read again and again (skewed popularity) | The database is at 20% load and latency targets are met |
| Database read load is approaching ~60–70% of capacity, or read latency misses the target | The data must never be stale and you can't design invalidation |
| The answer is expensive to compute (aggregations, joins across services) | You haven't fixed the missing index yet |

**Cost:** memory (RAM is the expensive part), invalidation bugs (stale data), stampede protection, one more component. **Pro:** often turns 10k database reads/s into 1k with sub-millisecond latency. See [caching](/fundamentals/caching).

### Add read replicas

**When:** reads are high and the cache can't absorb them (many unique queries, reporting), or you need a hot standby anyway. **Cost:** replication lag (users may not see their own write, so route read-after-write to the primary), more instances. **Doesn't help:** write throughput. Every replica replays every write.

### Shard (or move off a single primary)

| Shard when | Don't, yet, when |
|---|---|
| **Writes** exceed what the largest sensible primary handles with headroom, after batching and queueing | Only reads are high (use cache and replicas) |
| The **hot data set** no longer fits on one node | Storage is large but mostly cold (partition and archive instead) |
| Tenants need isolation or data residency | You can't name a shard key that keeps most queries on one shard |

**Cost:** cross-shard queries become scatter–gather, cross-shard transactions need sagas, resharding is a project, operations multiply. This is a one-way door, so justify it with numbers. See [database scaling](/fundamentals/database-scaling).

### SQL (Postgres) vs NoSQL

| Stay on Postgres when | Consider NoSQL when |
|---|---|
| You need transactions across rows and tables (money, inventory, bookings) | Access is by key with predictable patterns and no joins |
| Queries are varied, ad hoc or change often | Writes exceed what one primary handles **and** the data partitions cleanly by key |
| Data fits on one node, or partitioning is enough | You need multi-region writes with tunable consistency (Cassandra, DynamoDB global tables) |
| Strong consistency and constraints matter | The data is huge, append-heavy and time-ordered (events, IoT, messages) |

**Examples:** chat messages at very high write rates, partitioned by conversation ID → Cassandra or DynamoDB fit well. Orders and payments → Postgres. Product search → Elasticsearch, fed from Postgres by CDC. See [choosing a database](/fundamentals/choosing-a-database) and [NoSQL deep dive](/fundamentals/nosql-deep-dive).

### Add a message queue

| Add one when | Don't, when |
|---|---|
| Work takes longer than the user should wait (> ~1 s): emails, PDFs, transcoding, partner APIs | The caller needs the result immediately to continue |
| Traffic bursts exceed what the downstream system can absorb (load leveling) | Volume is tiny and a scheduled job would do |
| Several systems react to one event (fan-out) | You'd add it only "for scale" with no burst or slow work |
| You must not lose work when a dependency is down | |

**Cost:** asynchronous user experience (`202 Accepted`, status polling or push), at-least-once delivery so consumers must be idempotent, a DLQ to watch, harder debugging. See [messaging & scaling patterns](/fundamentals/messaging-and-scaling-patterns).

### Add a CDN

| Add one when | Note |
|---|---|
| Any static assets (JS, CSS, images): almost always | Cheap, and fingerprinted assets never need purging |
| Users are far from your region (> ~100 ms round trip) | TLS handshakes at the edge help even uncacheable API calls |
| Egress is a significant part of the bill | CDN egress is cheaper than origin egress at volume |
| Media or video at scale | Needed, not optional |
| You need DDoS absorption or a WAF at the edge | |

**Skip or defer:** an internal tool used from one office. **Risk:** caching personalised responses. See [CDN & object storage](/fundamentals/cdn-and-object-storage).

### REST vs SSE vs WebSocket vs push

| Situation | Choose | Why |
|---|---|---|
| Request–response: load a page, submit a form | **REST over HTTPS** | Cacheable, stateless, simplest to scale and debug |
| Server → client updates, client rarely sends (live scores, order status, notifications while the app is open, AI token streaming) | **SSE** (or long polling) | One direction over plain HTTP, automatic reconnect, works through proxies |
| Both directions, frequent and low-latency (chat, collaborative editing, multiplayer, live driver location) | **WebSocket** | Full-duplex on one long-lived connection, no per-message headers |
| Updates every 30 s or more, or few users | **Polling** | Simplest; no long-lived connections to manage |
| App closed or in the background | **Push notifications** (APNs, FCM) | Only the OS can wake the app; sockets die in the background |

**Reasoning to say:** a WebSocket is a **stateful** connection, so it brings sticky routing, a connection registry, heartbeats and reconnect storms. Choose it only when you need two-way, frequent, low-latency messages. If the server only pushes, SSE gives you most of the benefit with HTTP's simplicity. See [real-time communication](/fundamentals/real-time-communication) and [push notifications](/fundamentals/push-notifications).

### ALB vs API Gateway

| Choose ALB when | Choose API Gateway when |
|---|---|
| High, steady traffic (per-request pricing gets expensive) | Low, spiky or unpredictable traffic |
| Services run on EC2, ECS or EKS | Backend is Lambda |
| Long requests, WebSockets you run yourself, gRPC | You want per-client API keys, usage plans and throttling without building them |

Many systems use both: CloudFront → ALB → Kubernetes ingress for the main product, and API Gateway for a partner API or serverless functions.

### Consistency vs availability (CAP in practice)

During a network partition, a replicated system must either refuse some requests (stay consistent) or answer with possibly stale data (stay available). Choose **per feature**, not per system:

| Choose consistency (CP) when a wrong answer costs money or trust | Choose availability (AP) when a stale answer is harmless |
|---|---|
| Payments and balances | Like and view counts |
| Inventory for the last item, seat or room booking | Social feeds and timelines |
| Unique usernames, idempotency keys | Presence ("online"), typing indicators |
| Leader election, locks | Recommendations, search results |

**Say it like this:** "Booking the last seat must be consistent, so it goes through a transaction on the primary and fails if we can't confirm. The 'seats left' badge can be a few seconds stale, so it comes from the cache." See [CAP, PACELC & consistency](/fundamentals/cap-pacelc-consistency).

## Step 4: five growth stages, worked

| Stage | Numbers | What's needed, and why |
|---|---|---|
| **10–1,000 users** (MVP) | < 1 req/s | One app instance (or two for safety), one managed Postgres, object storage for files. A queue or cache would be pure cost. |
| **10k DAU × 50 req** | 500k/day ≈ 6 req/s avg, ~20 at peak | Same as above. Add backups, monitoring and a CDN for static assets. Still a monolith. |
| **1M DAU × 50 req** | 50M/day ≈ 580 avg, ~1,700 peak; ~170 writes/s | 2–4 app instances across AZs behind an ALB; Postgres with a standby; Redis for sessions and hot reads; a queue for emails and slow jobs. |
| **5M DAU × 50 req** | ~2,900 avg, ~8,700 peak; ~870 writes/s; ~9 TB/year | ~10 app instances; cache in front of hot reads; read replicas for reporting; time-partitioned tables plus archiving; a WebSocket tier if the app is live; consider extracting modules whose teams or scaling differ. |
| **50M DAU × 50 req** | 2.5B/day ≈ 29k avg, ~90k peak; ~9k writes/s; ~90 TB/year | Many app instances or services; heavy caching and CDN; write path partitioned or sharded by user/tenant; Kafka for event streams and CDC to search and analytics; multi-AZ everywhere, multi-region if latency or regulation demands it. |

Notice what drives each step: at the lower stages nothing changes, because the numbers don't justify it. Saying "we don't need X yet, and here's the number at which we would" is one of the strongest things you can say in an interview.

## Step 5: talking about cost

Every upgrade has three costs. Name the one that matters:

| Cost | Examples |
|---|---|
| **Money** | Per-request pricing at high volume, RAM for caches, cross-AZ and egress traffic, managed Kafka clusters |
| **Operations** | Another system to patch, monitor, page on and upgrade; resharding projects; DLQs to watch |
| **Guarantees lost** | Eventual consistency from caches and replicas; no cross-shard transactions; at-least-once delivery from queues |

**Affordability framing:** "A Redis cluster costs a few hundred dollars a month and removes 80% of our database reads, so it pays for itself. Sharding costs months of engineering and permanent complexity, and we're at 10% of the write ceiling, so not yet. I'd revisit when writes reach about half the ceiling."

## Honest answers for tools you haven't used

Interviewers respect honesty paired with reasoning far more than a bluff. A reusable structure:

1. **State your experience honestly.**
2. **Explain the limit of what you *have* used, with the number.**
3. **Describe what the alternative must provide, and the trade-off it makes.**
4. **Say how you'd validate it.**

**Example (Cassandra):**
> "I haven't run Cassandra in production; my experience is Postgres. What I do know is where Postgres stops being enough: one primary handles roughly tens of thousands of durable writes a second, and here we need 300k, of append-only messages that are always read by conversation. That access pattern fits a wide-column store: partition by conversation ID, cluster by time, writes spread across nodes, and we give up joins and multi-row transactions, which this data doesn't need. Before committing I'd prototype the data model and load test it, or consider a managed equivalent like DynamoDB to avoid operating the cluster."

**Example (Kafka, if you've only used RabbitMQ):**
> "I've used RabbitMQ for job queues. The reason I'd pick Kafka here is replay and multiple consumers: analytics, search indexing and notifications all read the same order events, and we want to rebuild a read model by replaying history. RabbitMQ deletes a message once it's consumed, so that's the deciding difference."

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Postgres can't scale." | One well-tuned primary handles most companies' entire workload. Teams usually hit query and indexing problems long before hardware limits. |
| "Microservices are needed for scale." | Stateless monoliths scale horizontally. Microservices mainly solve team and deploy scaling. |
| "Peak users = DAU × 2." | Peak concurrent users are a fraction of DAU; what you multiply is the peak request rate. |
| "Add Kafka for high traffic." | Kafka helps with event streams, fan-out and replay. For simple job queues it's often more machinery than needed. |
| "WebSockets are faster, so use them everywhere." | They're stateful and harder to scale. Use them for two-way, frequent messages; SSE or REST otherwise. |
| "The thresholds are exact." | They're orders of magnitude. State assumptions and confirm with load tests. |

## Interview questions

### Q: 5M DAU, 50 requests each per day. Walk me through the load and what it means for the design.
250M requests a day, ÷ 86,400 ≈ 2,900 req/s average, ~9k at peak with a 3× factor. At a 10% write share that's under 1k writes/s, well within one Postgres primary, so no sharding. About 8k reads/s at peak is where a cache earns its keep. The long-term issue is storage, at roughly 9 TB a year, so I'd partition by time and archive.

### Q: Why can't you just put 250k location updates per second into Postgres?
It's an order of magnitude beyond what one primary sustains for durable single-row writes, because each one means a WAL flush, index updates and replication. More importantly, every update creates a dead row version for vacuum, and the data is overwritten 4 seconds later anyway. Ephemeral, latest-value-only data belongs in memory (Redis), with the stream in Kafka and history batched into cheap storage.

### Q: When would you move from a monolith to microservices?
When team and deploy friction is the bottleneck: many teams blocking each other, or modules with very different scaling or reliability needs, such as transcoding or payments. Not because of traffic, since a stateless monolith scales horizontally. I'd extract one module with a measured reason and use the strangler fig.

### Q: Your Postgres primary is at 85% CPU. What do you do, in order?
Find the expensive queries and fix indexes and query plans first, since that's often enough. Then scale up the instance as a quick relief valve, pool connections, cache hot reads and send reporting to replicas. If writes are the problem, batch them or buffer bursts with a queue, partition large tables, and only then consider sharding or moving specific workloads to other stores.

### Q: WebSocket or SSE for live order tracking in a delivery app?
The customer only receives updates; they don't stream data back. So SSE, or even polling every few seconds, is enough and keeps plain HTTP semantics. The courier app, which sends its location every few seconds and receives assignments, is a better fit for a WebSocket. When the app is closed, push notifications are the only option.

### Q: When is API Gateway the wrong choice?
At high, steady volume, because per-request pricing grows linearly: 10k req/s sustained is ~26 billion requests a month, which is tens of thousands of dollars in request fees alone, while an ALB costs a fraction of that. It also has default timeouts and payload limits that don't suit long or large requests. It's a great fit for spiky, low-volume or serverless APIs.

### Q: Why, from first principles, do read replicas scale reads but not writes?
Every replica must apply every write to stay identical, so adding replicas adds copies of the write work instead of dividing it. Reads, however, can go to any copy, so each replica adds read capacity. To divide write work you have to split the data itself (sharding), so each node only handles writes for its slice.

### Q: How would you answer if asked about a database you haven't used?
Say so honestly, then reason from what I know: the measured limit of the database I have used, the access pattern the new one is good at, and what it gives up. Finish with how I'd validate it: a prototype of the data model and a load test. That shows judgement, which is what the question is really testing.

## Interview soundbites

- "Let me turn that into numbers first: about 3k requests a second on average, 9k at peak, and under 1k writes."
- "That's roughly 10% of what one Postgres primary handles, so sharding isn't justified yet. I'd revisit at about half the ceiling."
- "Reads scale by copying, writes scale by splitting."
- "The data is overwritten every 4 seconds, so paying for durable row writes is waste. It belongs in memory."
- "I haven't run Cassandra in production, but here's where Postgres stops and what a wide-column store trades to go further."

## Further reading

- Google, *Site Reliability Engineering*: capacity planning and load testing chapters.
- Martin Kleppmann, *Designing Data-Intensive Applications*: replication, partitioning and the trade-offs behind each.
- PostgreSQL documentation: WAL, MVCC and vacuum, connection management.
- AWS documentation and pricing pages for ALB, API Gateway, ElastiCache and MSK (quotas and prices change; check current values).
- Related: [Back-of-envelope estimation](/fundamentals/back-of-envelope-estimation), [Scaling from zero to millions](/fundamentals/scaling-zero-to-millions), [Choosing a database](/fundamentals/choosing-a-database), [Design patterns map](/fundamentals/design-patterns-map).
