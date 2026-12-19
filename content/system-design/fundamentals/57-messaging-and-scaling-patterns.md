---
title: Messaging & Scaling Patterns
summary: The patterns for moving work and data at volume. Queue-based load leveling, competing consumers, publish/subscribe, partition-by-key ordering, priority queues, dead-letter queues and poison messages, claim check, request–reply, scatter–gather, fan-out on write vs read, sharding, cache patterns and materialized views, each with its trigger and its cost.
category: Design Patterns
order: 103
---

## The problem: work doesn't arrive at the rate you can do it

A synchronous request handler does its work while the user waits. That stops working when:

- **Work is slow:** transcoding a video, generating a PDF, calling a partner API that takes 5 seconds.
- **Work is bursty:** a flash sale sends 50× normal traffic for ten minutes.
- **Work fans out:** one post has to appear in a million followers' feeds.
- **Data outgrows a machine:** one database can't hold or serve everything.

Messaging patterns decouple *accepting* work from *doing* it. Scaling patterns split data and work across machines. Most come from Hohpe and Woolf's *Enterprise Integration Patterns* (2003) and from the cloud design-pattern catalogues that followed. The brokers, Kafka partitions and consumer groups that implement them are covered in [message queues & Kafka](/fundamentals/message-queues-and-kafka). This page is about **which shape to use and why**.

## Precise definitions

| Pattern | One-line definition |
|---|---|
| **Queue-based load leveling** | Put a queue between bursty producers and a fixed-rate consumer so the consumer sees a smooth rate |
| **Competing consumers** | Several consumers read from one queue; each message goes to exactly one of them |
| **Publish/subscribe** | One message goes to every interested subscriber, each with its own copy and pace |
| **Partition by key** | Messages with the same key always go to the same partition, and so to one consumer at a time, preserving their order |
| **Priority queue** | Urgent messages are processed before less urgent ones, usually as separate queues |
| **Dead-letter queue (DLQ)** | Where messages go after failing too many times, so they stop blocking the rest |
| **Claim check** | Store a large payload elsewhere (S3) and send only a reference through the broker |
| **Request–reply** | Asynchronous request with a reply address and a correlation ID |
| **Scatter–gather** | Send a request to many workers in parallel and combine their answers |
| **Fan-out on write / on read** | Precompute each reader's view when data is written, or assemble it when it's read |
| **Sharding** | Split data across nodes by a key so each node holds and serves a fraction |
| **Materialized view** | A precomputed query result, kept up to date as the source changes |

## Explain it like I'm five

Everyday pictures you can use to open an answer, then the one-line bridge to the technical version.

| Pattern | The everyday picture | Bridge to say in the interview |
|---|---|---|
| **Queue-based load leveling** | A ticket machine at the deli counter: crowds take numbers, the staff serve at their own steady pace | "The queue absorbs the spike; the database only ever sees the workers' steady rate." |
| **Competing consumers** | Several checkout tills sharing one queue of shoppers: whoever is free takes the next person | "Add workers to go faster; each message goes to exactly one of them." |
| **Publish/subscribe** | The school newsletter: printed once, every family gets a copy and reads it when they like | "One event, many independent subscribers, and the publisher doesn't know them." |
| **Partition by key** | Each class has its own register: your marks are always in your class's book, in order | "All events for one order go to the same partition, so they stay in order." |
| **Priority queue** | A hospital emergency room treats the broken arm before the splinter, whoever arrived first | "Urgent messages have their own queue so they never wait behind bulk work." |
| **Dead-letter queue** | The post office's undeliverable-mail box: letters that keep failing go there to be checked by a person | "After a few failed retries the message is parked, alerted on and replayed after a fix." |
| **Claim check** | A coat check: you hand over the heavy coat and carry a small ticket | "Big payloads go to S3; the message carries only the reference." |
| **Scatter–gather** | A teacher asks every group for their best idea and picks the best of all of them | "Query every shard in parallel and merge; the slowest shard sets the latency." |
| **Fan-out on write vs read** | Delivering newspapers to every doorstep in the morning vs everyone fetching their own from the shop | "Precompute feeds for normal users; fetch celebrity posts at read time." |
| **Sharding** | Splitting a giant phone book into volumes A–F, G–M, N–Z | "Data is split by a key, so each node holds and serves a slice." |
| **Cache-aside** | Keeping your favourite snacks on the desk instead of walking to the kitchen each time | "Check the cache first; on a miss, read the DB and keep a copy." |

## Queue-based load leveling

```
 burst: 5,000 req/s for 2 min ─▶ [ queue ] ─▶ workers at a steady 1,000 msg/s
 backlog grows to 480,000, then drains in 8 minutes after the burst ends
```

**Worked example:** a flash sale produces 5,000 orders/s for 2 minutes; the payment-confirmation workers handle 1,000/s. The backlog grows by 4,000/s for 120 s, reaching 480,000 messages, which drain at 1,000/s in 8 minutes. The database behind the workers never sees more than 1,000/s. Without the queue it would have seen 5,000/s and fallen over.

**Cost:** work becomes asynchronous. The API returns `202 Accepted` with a status URL or sends a notification later, and the product has to accept "your order is being processed". Monitor **queue depth and oldest-message age**: if consumers fall behind permanently, the queue only hides the problem until it's huge.

## Competing consumers

Several identical workers pull from one queue, and the broker gives each message to one of them. Add workers to go faster; a worker that dies just stops taking messages, and its unacknowledged ones go back to the queue.

- **Throughput scales with consumers,** up to a limit: in Kafka, the number of partitions (one consumer per partition per group); in SQS or RabbitMQ, effectively unlimited.
- **Ordering is lost** across consumers. If order matters, partition by key (below).
- **Delivery is at least once:** a worker can finish the work and crash before acknowledging. Consumers must be idempotent ([data & consistency patterns](/fundamentals/data-consistency-patterns)).
- **Autoscale on lag,** not CPU: KEDA on Kubernetes scales consumers from queue depth.

## Publish/subscribe

One event, many independent reactions:

```
 OrderPlaced ─▶ topic ─┬─▶ Email service        (own subscription / consumer group)
                       ├─▶ Analytics pipeline   (own pace, can replay)
                       └─▶ Loyalty points       (added later, no change to the publisher)
```

The publisher doesn't know who listens, so new consumers are added without touching it. In Kafka each consumer group gets the full stream; in SNS → SQS each subscriber gets its own queue. The cost is that the end-to-end flow is no longer visible in any one codebase, so you need tracing and an event catalogue. See [event-driven architecture](/fundamentals/event-driven-architecture).

Competing consumers and pub/sub combine: each *subscriber* is a group of competing consumers.

## Partition by key: ordering at scale

Global ordering and parallelism don't mix. If every message must be processed in order, only one consumer can work at a time. The way out is to need order only **per entity**:

```
 key = order_id ─hash─▶ partition 3 ─▶ consumer B   (all events for order 1234, in order)
 key = order_id ─hash─▶ partition 7 ─▶ consumer D   (all events for order 5678, in order)
```

Kafka partitions, SQS FIFO message groups and RabbitMQ consistent-hash exchanges all do this. Pitfalls:

- **Hot keys:** one celebrity account sends 30% of events into one partition and one consumer. Split the key (`user_id + bucket`) when per-key order isn't truly needed.
- **A poison message blocks its partition:** everything behind it waits. That's what the DLQ is for.
- **Changing the partition count reshuffles keys,** breaking ordering during the change. Choose generously up front.

## Priority queues

A single queue processes in arrival order, so a password-reset email can wait behind a million marketing emails. Instead use **separate queues per priority** with dedicated (or weighted) consumers: `notifications.critical`, `notifications.normal`, `notifications.bulk`. Separate queues are simpler and more predictable than a broker-level priority flag, and they double as a bulkhead.

## Dead-letter queues and poison messages

A **poison message** is one that fails every time: malformed data, a bug, a reference to something deleted. Retried forever, it burns capacity and, in an ordered partition, blocks everything behind it.

```
 consume ─✗─ retry (1 s) ─✗─ retry (10 s) ─✗─ retry (1 min) ─✗─▶ DLQ  +  alert
```

- Retry with backoff a **bounded** number of times, ideally through delay or retry topics so the main queue keeps moving.
- Move the message to a DLQ **with its error and attempt history**.
- **Alert on DLQ depth.** A DLQ that nobody watches is just a place where data goes to die.
- Build a **replay** tool: fix the bug, then move messages back to the main queue.

## Claim check

Brokers are built for small messages: Kafka defaults to about 1 MB, SQS allows 256 KB. Pushing 50 MB videos through them hurts throughput and memory for everyone.

```
 producer ─PUT 50 MB─▶ S3 (key: uploads/abc.mp4)
 producer ─message { "claim": "s3://bucket/uploads/abc.mp4", "size": 52428800 }─▶ queue
 consumer ─reads message─▶ GET from S3 ─▶ process
```

The message carries a reference (the "claim check"), and the payload lives in object storage. Set a lifecycle rule to delete payloads after they've been consumed, and remember the consumer now depends on two systems. See [CDN & object storage](/fundamentals/cdn-and-object-storage).

## Request–reply over messaging

Sometimes the caller needs an answer from an asynchronous worker. The request carries a `reply_to` address and a **correlation ID**; the worker sends its answer to that address with the same ID, and the caller matches replies to the requests it's waiting for. It's useful for long-running jobs and for crossing network boundaries, but if the caller is a user waiting on a page, plain HTTP with a timeout is usually simpler.

## Scatter–gather

Send one query to many workers in parallel and merge the results:

```
 search "red shoes" ─┬─▶ shard 1 (top 10) ─┐
                     ├─▶ shard 2 (top 10) ─┼─▶ merge → global top 10
                     └─▶ shard N (top 10) ─┘
```

Search engines, price comparison across suppliers and sharded aggregations all work this way. The catch is **tail latency**: the response waits for the slowest of N shards, so with 100 shards even a 1% chance of a slow shard makes most queries slow. Mitigations: a deadline with partial results ("results may be incomplete"), hedged requests to replicas, and fewer, larger shards. See [resilience patterns](/fundamentals/resilience-patterns) and [search](/fundamentals/search-and-inverted-indexes).

## Fan-out on write vs fan-out on read

The classic news-feed decision:

| | Fan-out on write (push) | Fan-out on read (pull) |
|---|---|---|
| How | When a user posts, insert the post ID into every follower's precomputed feed | When a user opens the feed, fetch recent posts from everyone they follow and merge |
| Read cost | One cheap lookup | Many lookups and a merge |
| Write cost | Proportional to follower count (a celebrity with 50 M followers means 50 M writes) | One write |
| Good for | Ordinary users, read-heavy feeds | Celebrities, rarely active readers |

Real feeds use a **hybrid**: push for normal accounts, pull for the few accounts with huge followings, merged at read time. The same trade-off shows up in notifications, timelines and inboxes.

## Sharding

When one node can't hold or serve the data, split it by a **shard key**:

| Strategy | How | Strength | Weakness |
|---|---|---|---|
| **Hash** | `hash(key) mod N`, or consistent hashing | Even spread | Range queries hit every shard; resharding moves data |
| **Range** | Key ranges per shard (A–F, G–M…) | Efficient range scans | Hot ranges (new timestamps all land on one shard) |
| **Directory / lookup** | A table maps key → shard | Flexible moves | The directory is another critical component |
| **Geo / tenant** | Shard by region or customer | Data locality, isolation | Uneven tenant sizes |

Pick a key that spreads load and keeps most queries on **one shard**. Cross-shard queries need scatter–gather, and cross-shard writes need sagas or 2PC. Deep dives: [database scaling](/fundamentals/database-scaling) and [consistent hashing](/fundamentals/consistent-hashing).

## Cache patterns

| Pattern | Read path | Write path | Use when |
|---|---|---|---|
| **Cache-aside** | App checks the cache, on a miss reads the DB and fills the cache | App writes the DB, then deletes the cache key | The default; simple and resilient |
| **Read-through** | The cache library loads from the DB on a miss | Same as cache-aside | You want loading logic in one place |
| **Write-through** | Read from cache | Write to cache and DB together | Reads right after writes must be fresh |
| **Write-behind** | Read from cache | Write to cache, flush to DB asynchronously | Very high write rates that tolerate loss risk |

Plus the defences against **stampedes** (many misses on one hot key): request coalescing, locks around the refill, and refreshing before expiry. Full detail: [caching](/fundamentals/caching) and [Redis](/fundamentals/redis).

## Materialized views and precomputation

If a query is expensive and read often ("top 100 products this hour", "unread count per user"), compute it ahead of time and keep it updated from the change stream, instead of computing it on every request. This is the read side of CQRS, a database materialized view, a Redis counter fed by events, or a stream-processing job ([batch & stream processing](/fundamentals/batch-and-stream-processing)). Freshness is the price: decide how stale the view may be.

## When you reach for what

| Trigger | Pattern |
|---|---|
| Bursts the backend can't absorb | Queue-based load leveling |
| Slow or heavy work per request | Queue + competing consumers, `202 Accepted` |
| Many independent reactions to one event | Publish/subscribe |
| Order matters per entity | Partition by key |
| Urgent work stuck behind bulk work | Separate priority queues |
| A message keeps failing | Bounded retries + DLQ + replay |
| Payload over ~1 MB | Claim check |
| Query across all shards or sources | Scatter–gather with a deadline |
| Feed or inbox for many readers | Fan-out on write, hybrid for celebrities |
| Data or load beyond one node | Sharding by a well-chosen key |
| Hot, expensive reads | Cache-aside or a materialized view |

## Failure modes in production

| Failure | Cause | Fix |
|---|---|---|
| Lag grows without limit | Consumers slower than producers, all the time | Scale consumers on lag; add partitions; shed or degrade |
| One partition far behind the rest | Hot key | Salt or split the key; dedicated handling for hot entities |
| Partition stuck | Poison message at its head | Bounded retries and a DLQ |
| DLQ full of week-old messages | Nobody alerts on it | Alert on DLQ depth and age; replay tooling |
| Broker slow for everyone | Huge messages | Claim check; enforce size limits |
| Search p99 terrible | Scatter–gather over many shards | Deadlines, partial results, hedging |
| Celebrity post takes 20 minutes to appear | Pure fan-out on write | Hybrid push/pull |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "A queue makes a system faster." | It makes it *smoother*. Total throughput is still the consumers' capacity. |
| "Kafka guarantees ordering." | Only within a partition. Across partitions there's no order. |
| "More consumers always means more throughput." | In Kafka, consumers beyond the partition count sit idle. |
| "The DLQ handles failures." | It *parks* them. Someone still has to look, fix and replay. |
| "Sharding fixes database scaling." | It fixes capacity, but makes cross-shard queries, transactions and rebalancing harder. Exhaust indexing, caching and read replicas first. |

## Where it's used

- **Video platforms:** uploads go to object storage, and a claim-check message triggers competing transcoding workers.
- **Social feeds:** hybrid fan-out, partitioned by user ID.
- **Notifications:** priority queues per channel and urgency, DLQs for undeliverable messages.
- **E-commerce flash sales:** queue-based load leveling in front of order processing.
- **Search engines:** scatter–gather across index shards with deadlines.

## Interview questions

### Q: Walk me through what happens to a 10× traffic spike when there's a queue in front of the workers.
Producers keep enqueueing at 10×, so the queue depth grows at (incoming − processing) per second while workers keep consuming at their steady rate. The downstream database sees no spike. After the burst, the backlog drains at the spare rate. You size it by asking whether the delay is acceptable and alert on oldest-message age; if it isn't acceptable, autoscale consumers on lag.

### Q: How do you keep per-order ordering while processing in parallel?
Partition by order ID: every event for one order hashes to the same partition, which only one consumer in the group reads at a time, so that order's events are processed in sequence. Different orders go to different partitions and run in parallel. Watch for hot keys and poison messages blocking a partition.

### Q: Why, from first principles, does scatter–gather hurt tail latency?
The response is only as fast as the slowest shard. If each shard is slow 1% of the time, the chance that at least one of 100 is slow is 1 − 0.99¹⁰⁰ ≈ 63%. So the system's median starts to look like a shard's p99. Deadlines with partial results, hedged requests and fewer shards help.

### Q: Fan-out on write or on read for a Twitter-like feed?
Write-time fan-out for most users, because reads vastly outnumber posts and a precomputed feed is one lookup. Accounts with millions of followers would cause millions of writes per post, so their posts are fetched at read time and merged in. The hybrid caps write amplification while keeping reads fast.

### Q: A message keeps crashing your consumer. What do you do?
Stop it blocking everything: retry a bounded number of times with backoff, then move it to a dead-letter queue with the error and attempt count, and alert. Fix the bug or the data, then replay from the DLQ. Make sure the consumer is idempotent, since replayed messages may have partly succeeded before.

### Q: How do you send a 200 MB file through a messaging system?
You don't put it in the message. Upload it to object storage and send a claim-check message holding its key, size and checksum. Consumers fetch the payload from storage, and a lifecycle rule cleans up afterwards.

### Q: Competing consumers vs publish/subscribe?
Competing consumers split one stream of work among workers, so each message is handled once. Pub/sub delivers each message to every subscriber, so each gets its own copy. They combine: each subscriber of a topic is usually a group of competing consumers.

## Interview soundbites

- "The queue levels the load; the database never sees the spike, only the consumers' steady rate."
- "Order per key, not globally. Partition by order ID and run partitions in parallel."
- "Bounded retries, then a DLQ we alert on and can replay."
- "Big payloads go to S3; the message carries a claim check."
- "Push for normal accounts, pull for celebrities: the hybrid feed."

## Further reading

- Gregor Hohpe & Bobby Woolf, *Enterprise Integration Patterns*.
- Martin Kleppmann, *Designing Data-Intensive Applications*: partitioning and stream processing.
- Microsoft Azure Architecture Center, "Cloud Design Patterns": queue-based load leveling, claim check, competing consumers.
- Related: [Message queues & Kafka](/fundamentals/message-queues-and-kafka), [Database scaling](/fundamentals/database-scaling), [Caching](/fundamentals/caching).
