---
title: Message Queues, Pub/Sub & Kafka
summary: Why async messaging exists, queue vs pub/sub vs log, Kafka internals (topics, partitions, consumer groups, offsets), delivery semantics, idempotency, outbox, and Kafka vs RabbitMQ vs SQS.
category: Moving Data
order: 70
---

## The problem: synchronous chains and point-to-point spaghetti

Two problems pushed the industry towards messaging:

1. **Synchronous coupling.** Checkout calls payment, then inventory, then email, then analytics. Checkout is now as slow as the slowest of them and fails when any of them fails.
2. **Integration spaghetti.** Around 2010 LinkedIn had dozens of systems (databases, search, recommendations, Hadoop, monitoring), each wired to the others with custom pipelines: N systems needing up to N² connections, each with its own format and failure modes.

LinkedIn's answer was **Kafka** (open-sourced 2011): one central, durable, replayable **log** that every system writes events to and reads from. N² pipelines become 2N connections. Jay Kreps's essay *The Log* describes the idea: **an append-only, ordered log of events is the simplest abstraction that can connect everything**, and databases, replication and stream processing are all variations of it.

## Why do we need message queues?

Synchronous call chains couple everything: if the email service is slow, checkout is slow; if it's down, checkout fails. A broker in between gives:

| Benefit | Example |
|---|---|
| **Decoupling** | Trip service publishes `TripCompleted`; billing, rating, analytics, notifications subscribe independently |
| **Load levelling** | Spike of 50k orders/min buffered; workers process at a steady rate |
| **Resilience** | Consumer down? Messages wait; nothing is lost |
| **Async UX** | Return "accepted" immediately, process video/payout in background |
| **Fan-out** | One event, many consumers |
| **Replay** (logs) | Rebuild a search index or fix a bug by re-reading history |

**Costs:** eventual consistency, harder debugging/tracing, duplicate/out-of-order messages, another system to run. Don't use async where the user needs the answer *now* (e.g. "is this seat mine?").

```widget
queue
```

## The mental model: a queue deletes, a log remembers

```
QUEUE (RabbitMQ, SQS)                          LOG (Kafka)
 producer → [m5 m4 m3 m2 m1] → worker           producer → | 0 | 1 | 2 | 3 | 4 | 5 | 6 | → (appends at the end)
 worker takes m1, acks → m1 is DELETED                       ▲ billing group at offset 3
 each message handled by ONE worker                          ▲ analytics group at offset 6
                                                 messages STAY (retention); each group keeps its own position
```

- In a **queue** the broker tracks each message's state (delivered, acked, redelivered). Once it's done, it's gone. That's ideal for **tasks**: "resize this image", "send this email".
- In a **log** the broker just appends to files and serves reads by **offset** (like an array index). Consumers track where they are. Many independent consumers, replay from any point and strict per-partition order come almost for free. That's ideal for **facts**: "order 981 was placed", which many systems care about, now and later.
- That's also why Kafka is so fast: writes are **sequential appends** to segment files ([storage engines](/fundamentals/storage-engines)), reads are sequential and mostly served from the OS page cache, and data goes from disk to the network with zero-copy.

## Three models

| Model | Semantics | Examples |
|---|---|---|
| **Work queue** (point-to-point) | Each message processed by **one** consumer; deleted after ack | SQS, RabbitMQ queues, Celery |
| **Pub/Sub** | Each subscriber gets a copy; often not stored | SNS, Redis Pub/Sub, Google Pub/Sub |
| **Distributed log** | Append-only, retained; consumers track their own position; replayable | **Kafka**, Pulsar, Kinesis, Redpanda |

## Kafka in 2 minutes

- **Topic** — a named stream (`driver-locations`).
- **Partition** — a topic is split into ordered, append-only logs. Partitions are the unit of parallelism and ordering.
- **Key** — messages with the same key go to the same partition → **ordering per key** (e.g. key = `driver_id`).
- **Broker** — server storing partitions; each partition has a leader + followers (replication factor 3 typical; `acks=all` + `min.insync.replicas=2` for durability).
- **Consumer group** — consumers sharing work; each partition is read by exactly one consumer in the group. Max useful consumers = number of partitions.
- **Offset** — position of a consumer in a partition; committed after processing. Different groups read independently (billing and analytics both see every event).
- **Retention** — by time/size (e.g. 7 days) or **compaction** (keep latest value per key — great for "current state" topics).

Why Kafka is fast: sequential disk writes, OS page cache, zero-copy transfer, batching + compression.

```widget
kafka
```

## "Put Kafka in front of the database": what it actually does

A common interview claim is "too many writes for Postgres, so we add Kafka". Here's what a queue does and doesn't change:

```
Producers ──20k events/s──▶ Kafka ──▶ consumer(s) ──batched writes──▶ Postgres (can sustain ~X writes/s)
```

| Situation | Does Kafka help? |
|---|---|
| **Bursts:** 50k/s for 2 minutes, average 3k/s, and the DB handles 5k/s | **Yes. Load levelling.** Kafka absorbs the spike and consumers drain it at a pace the DB can handle. Users get "accepted" immediately. |
| **Many tiny writes:** one row insert per event | **Yes, through batching.** Consumers group 500 events into one multi-row `INSERT` or `COPY`, which cuts per-transaction overhead dramatically. The batching is what increases throughput, and Kafka makes it easy. |
| **Producers shouldn't fail when the DB is down or slow** | **Yes. Decoupling.** Events wait durably in Kafka until the DB recovers. |
| **Sustained** write rate permanently higher than the DB can absorb, even with batching | **No.** The backlog (consumer lag) grows without limit. You need more write capacity: partitioning/sharding, a write-optimised store (Cassandra), or less data (aggregate before writing). |
| The user needs the write **confirmed and readable immediately** | **Not directly.** The write is now asynchronous. You need a "pending" UX, or read-your-writes handling. |

**Queues buffer and smooth. They don't create capacity.** The sustained consumer throughput must exceed the sustained producer rate, or lag grows forever.

### Backpressure

When consumers fall behind, something has to give:

- **Buffer** (Kafka retention, queue depth). Fine for bursts, with alerts on lag and age of oldest message.
- **Scale consumers** (up to the partition count in Kafka) and the downstream they write to.
- **Shed or sample** low-value data (keep every payment, sample debug logs).
- **Slow producers down** (bounded queues, 429s at the API) when the data can't be dropped.

## Delivery semantics

| Guarantee | Meaning | How |
|---|---|---|
| At-most-once | May lose, never duplicate | Commit offset before processing |
| **At-least-once** (common default) | Never lose, may duplicate | Commit after processing |
| Exactly-once (effectively) | No loss, no visible duplicates | Idempotent producer + transactions (within Kafka) **or** at-least-once + idempotent consumer |

**In practice: assume at-least-once and make consumers idempotent.**
- Dedup table keyed by `event_id` (insert-if-not-exists).
- Natural idempotency: `UPDATE trip SET status='completed' WHERE id=? AND status='in_progress'`.
- Idempotency keys for external side effects (payments).

## Ordering

- Kafka: ordered **within a partition** only. Pick the key that needs ordering (`trip_id`, `driver_id`).
- SQS standard: no ordering; SQS FIFO: ordering per message group, lower throughput.
- If you need global order, you need one partition → no parallelism. Usually you don't need it.

## Failure handling

- **Retries with backoff** for transient failures.
- **Dead-letter queue (DLQ)** after N attempts for poison messages; alert and replay after fix.
- **Consumer lag** is the key metric — scale consumers (up to partition count) or fix slow processing.

## The dual-write problem & the Outbox pattern

Writing to the DB **and** publishing to Kafka in the same request can't be atomic — one may fail.

**Transactional outbox:** in the same DB transaction, write the business row and an `outbox` row. A relay (polling or **CDC** with Debezium) publishes outbox rows to Kafka. Guarantees at-least-once publish of every committed change.

## Kafka deeper: what interviewers probe

### Replication, ISR and acks
Each partition has a **leader** and **followers**. Followers that are caught up form the **in-sync replica set (ISR)**.
- `acks=0` — fire and forget; `acks=1` — leader wrote it; `acks=all` — every ISR member wrote it.
- `min.insync.replicas=2` with RF=3 and `acks=all` means a write survives one broker failure and is rejected (not silently lost) if two are down.
- `unclean.leader.election=false` prevents an out-of-date follower becoming leader and losing data.

### Consumer groups and rebalancing
Partitions are divided among consumers in a group. When a consumer joins, leaves or misses heartbeats, the group **rebalances**.
- Eager rebalancing stops everyone briefly; **cooperative (incremental) rebalancing** moves only the partitions that need to move.
- **Static membership** avoids rebalances on quick restarts.
- More consumers than partitions → idle consumers (see the widget above).

### Offsets and delivery
- Commit after processing → at-least-once; commit before → at-most-once.
- **Exactly-once within Kafka:** idempotent producer (deduplicates retries per partition) + transactions (atomically write output and commit input offsets). Side effects outside Kafka still need idempotent consumers.

### Choosing the partition count
Enough for peak consumer parallelism and throughput (e.g. target MB/s ÷ per-partition MB/s), with headroom — adding partitions later changes `hash(key) % partitions` and breaks per-key ordering for existing keys.

### Hot partitions
A skewed key (one celebrity, one big tenant) overloads one partition. Fix by salting the key (`key#0..n`) when per-key ordering isn't needed, or splitting the entity.

### Retention, compaction, tiered storage
Time/size retention for event streams; **log compaction** keeps the latest value per key (great for "current state" topics and rebuilding caches); tiered storage moves old segments to object storage cheaply.

### Ecosystem
**Schema Registry** (Avro/Protobuf with compatibility rules) lets producers and consumers evolve independently; **Kafka Connect** + Debezium for CDC; **Kafka Streams / Flink** for stateful processing; **KRaft** replaced ZooKeeper for metadata.

## RabbitMQ and SQS internals worth knowing

### RabbitMQ: a smart broker

Producers publish to an **exchange**, never directly to a queue. Bindings decide which queues get a copy:

| Exchange type | Routes by | Example |
|---|---|---|
| **Direct** | Exact routing key | `resize.thumbnail` → thumbnail queue |
| **Topic** | Pattern on the routing key (`order.*.created`, `order.#`) | Region- or type-specific consumers |
| **Fanout** | Copy to every bound queue | Broadcast an event to several services |
| **Headers** | Message header values | Rare; complex matching |

- **Acks and redelivery:** a consumer acks after processing. If it dies without acking, the message is redelivered to another consumer.
- **Prefetch (QoS):** limits how many unacked messages a consumer holds at once, so one slow worker doesn't hoard work. This is RabbitMQ's backpressure knob.
- **Dead-letter exchange (DLX):** rejected or expired messages are routed to a DLQ. Combined with per-message TTL, it's also used to build delayed retries.
- **Quorum queues** (Raft-replicated) are the durable, highly available queue type for important work.

### SQS: a queue with zero operations

- A consumer **receives** a message, which becomes invisible for the **visibility timeout**. If the consumer doesn't delete it in time (crash, slow processing), it reappears for another consumer. So it's at-least-once, and the timeout must exceed your processing time.
- **Standard queues:** nearly unlimited throughput, best-effort ordering, occasional duplicates. **FIFO queues:** ordering per message group plus deduplication, with lower throughput.
- `maxReceiveCount` plus a redrive policy sends repeatedly failing messages to a DLQ.
- Often paired with **SNS** for fan-out: one SNS topic → several SQS queues, one per consuming service.

## Kafka vs RabbitMQ vs SQS

| | Kafka | RabbitMQ | SQS |
|---|---|---|---|
| Model | Distributed log | Smart broker, queues + exchanges/routing | Managed queue |
| Throughput | Very high (millions/s) | High (tens of thousands/s per node) | High, auto-scaled |
| Retention / replay | Yes (days, compaction) | No (deleted on ack) | No (max 14 days, no replay) |
| Ordering | Per partition | Per queue (single consumer) | FIFO queues only |
| Routing | By topic/key | Rich (topic, header, fanout exchanges) | Basic |
| Ops | Heavier (managed: MSK, Confluent) | Moderate | Zero |
| Pick for | Event streaming, CDC, analytics, high-volume telemetry, event sourcing | Task queues with complex routing, RPC-style work | Simple background jobs on AWS |

## Saga pattern (distributed transactions)

(Covered in more depth with event sourcing and CQRS in [event-driven architecture](/fundamentals/event-driven-architecture).)


When a business transaction spans services (book trip → hold payment → assign driver), avoid 2PC. Use a **saga**: a sequence of local transactions with **compensating actions** on failure (release payment hold if no driver found).
- **Choreography** — services react to each other's events (simple, but flow is implicit).
- **Orchestration** — a coordinator tells each step what to do (explicit, easier to monitor; Temporal/Step Functions).

## Interview questions

### Q: The database can't keep up with writes. Does putting Kafka in front fix it?
Only partly. Kafka absorbs bursts, decouples producers from DB outages, and lets consumers batch many small writes into bulk inserts, which raises effective throughput. But if the sustained event rate exceeds what the database can write even with batching, consumer lag grows forever, and you need more write capacity: sharding, a write-optimised store, or aggregating before writing.

### Q: Queue or log: how do you decide?
If a message is a task to be done once by one worker, use a queue (RabbitMQ, SQS): per-message acks, retries, DLQs, routing. If it's a fact that several systems need, possibly later or replayed, use a log (Kafka): retention, independent consumer groups, ordering per key.

### Q: How does Kafka guarantee ordering?
Only within a partition. Messages with the same key go to the same partition, so choose the key that needs ordering (trip_id, account_id). There's no global order across partitions.

### Q: Can Kafka deliver exactly once?
Inside Kafka, yes — idempotent producers plus transactions that commit outputs and consumer offsets atomically. End to end with external side effects (sending an email, charging a card), you still design idempotent consumers.

### Q: Your consumer lag keeps growing. What do you check?
Whether consumers are slower than producers (slow downstream calls, poison messages, GC), whether you're at the partition limit for parallelism, rebalancing storms, and skew on one hot partition. Then scale consumers up to the partition count or speed up processing.

### Q: What happens if a consumer crashes after processing but before committing the offset?
The message is redelivered to whichever consumer takes over the partition — a duplicate. That's why consumers must be idempotent.

### Q: Why can't you just add partitions to fix throughput?
You can, but key → partition mapping changes for existing keys, breaking per-key ordering during the transition, and each partition costs broker resources. Size partition count up front with headroom.

### Q: Kafka or SQS for sending order confirmation emails?
SQS: it's a simple work queue, one consumer per message, fully managed, with built-in retries and DLQs. Kafka shines when many consumers need the same events or you need replay.

### Q: What's a dead-letter queue and when do you use it?
A queue where messages go after repeated failures, so a poison message doesn't block the rest. Alert on it, inspect, fix, and replay.

### Q: What's the transactional outbox pattern solving?
The dual-write problem: you can't atomically write to the database and publish to Kafka. Write the event to an outbox table in the same transaction; a relay or CDC publishes it, giving at-least-once publication of exactly the committed changes.

## Interview soundbites

- "Location pings go to Kafka keyed by driver_id so each driver's updates stay ordered while we scale consumers across partitions."
- "I'll assume at-least-once delivery and make the consumer idempotent with an event_id dedup."
- "To avoid dual writes, trip state changes go through an outbox table published via CDC."
- "Kafka over SQS here because multiple teams consume the same events and we want replay."
- "Kafka levels the burst and lets consumers batch inserts, but sustained throughput still has to fit the database."

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Kafka increases database write capacity." | It buffers and enables batching. Sustained capacity still comes from the database (or a different store). |
| "Kafka guarantees order." | Only within a partition, so choose the key that needs ordering. |
| "Exactly-once means my side effects happen once." | Only inside Kafka. Emails, payments and DB writes need idempotent consumers. |
| "More consumers = more throughput." | Up to the partition count. Beyond that, extra consumers in a group sit idle. |
| "RabbitMQ and Kafka are interchangeable." | A queue deletes after ack and routes smartly; a log retains and replays. Different jobs. |

## Further reading

- Jay Kreps, *The Log: What every software engineer should know about real-time data's unifying abstraction* (2013).
- Narkhede, Shapira & Palino, *Kafka: The Definitive Guide*.
- RabbitMQ documentation: exchanges, consumer acknowledgements and prefetch, quorum queues. AWS documentation: SQS visibility timeout and DLQs.
- Related: [CDC & data pipelines](/fundamentals/change-data-capture), [Batch vs stream processing](/fundamentals/batch-and-stream-processing), [Event-driven architecture](/fundamentals/event-driven-architecture), [Messaging & scaling patterns](/fundamentals/messaging-and-scaling-patterns).
