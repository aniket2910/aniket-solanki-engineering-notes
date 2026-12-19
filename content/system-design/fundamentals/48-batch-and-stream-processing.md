---
title: Batch vs Stream Processing
summary: Why processing moved from single machines to MapReduce and then to streams, how batch jobs (map, shuffle, reduce) and stream processors (windows, event time, watermarks, state, checkpoints) actually work, Lambda vs Kappa architectures, and how to choose for counters, trending, fraud and reporting.
category: Moving Data
order: 72
---

## The problem: data too big for one machine, then too slow for the business

**Step 1: too big.** In the early 2000s Google needed to process the whole web: count links, build the index. No single machine could hold or scan it. **MapReduce** (Google paper, 2004) and its open-source clone **Hadoop** split a job into many small tasks across thousands of cheap machines, re-running any task whose machine failed. That's **batch processing**: take a big, bounded pile of data, process it all, produce a result.

**Step 2: too slow.** Batch results arrive hours later. But fraud must be blocked *during* the payment, trending topics must update *now*, and a dashboard showing yesterday's numbers isn't "live". **Stream processing** (Storm, then Spark Streaming, Kafka Streams, Flink) processes each event **as it arrives**, continuously, over unbounded data.

| | Batch | Stream |
|---|---|---|
| Input | **Bounded**: yesterday's files, a table snapshot | **Unbounded**: events keep coming forever |
| Runs | On a schedule (hourly, nightly) | Continuously |
| Latency | Minutes to hours | Milliseconds to seconds |
| Correctness | Easy: all data is present, rerun anytime | Hard: late, out-of-order and duplicate events |
| Typical tools | Spark, Hadoop, dbt/SQL in a warehouse, orchestrated by Airflow | Flink, Kafka Streams, Spark Structured Streaming, Kinesis, Dataflow (Beam) |
| Good for | Reports, billing, ML training, backfills, reconciliation | Fraud, alerts, live metrics, trending, real-time features, CDC pipelines |

## How batch processing works

### MapReduce: the mental model behind every batch engine

Counting views per video from 10 TB of logs:

```
MAP      (on each chunk, in parallel):  log line → (video_id, 1)
SHUFFLE  (network):                     all pairs with the same video_id → the same reducer
REDUCE   (in parallel per key):         (video_id, [1,1,1,...]) → (video_id, total)
```

- **Parallelism comes from splitting the input** (map) and **partitioning by key** (shuffle). It's the same idea as Kafka partitions or database sharding.
- **The shuffle is the expensive part:** data moves across the network and is sorted by key. Minimise it by filtering and pre-aggregating early (combiners).
- **Fault tolerance through re-execution:** tasks are deterministic and inputs are immutable, so a failed task is simply re-run elsewhere.

**Spark** improved on Hadoop by keeping intermediate data **in memory** across stages instead of writing it to disk between every step, which made iterative jobs (ML, multi-stage SQL) many times faster. Today much batch work is simply **SQL in a warehouse** (Snowflake, BigQuery, often with dbt), which does the same distributed processing behind the scenes.

### Batch design rules

- **Immutable inputs, partitioned by date:** `s3://events/dt=2026-11-22/`.
- **Idempotent, rerunnable jobs:** a job for `dt=2026-11-22` **overwrites** that partition's output. Running it twice gives the same result, and fixing a bug means rerunning the affected days (a **backfill**).
- **Orchestration:** Airflow or Dagster model jobs as a DAG of dependencies (load raw → clean → aggregate → publish), with retries, alerts and SLAs.
- **Columnar files** (Parquet) so jobs read only the columns they need ([storage engines](/fundamentals/storage-engines)).

## How stream processing works

A stream processor reads from a log (usually Kafka), keeps **state**, and writes results to another topic, a database or a cache.

```
Kafka "views" (keyed by video_id) ─▶ Flink job: count views per video per 1-minute window ─▶ Redis / Kafka "view-counts"
                                    state: running counts per (video_id, window), checkpointed
```

### Windows: turning an endless stream into answerable questions

You can't "count all views" of an infinite stream, but you can count per window:

| Window | Shape | Example |
|---|---|---|
| **Tumbling** | Fixed, non-overlapping: 12:00–12:01, 12:01–12:02 | Views per minute |
| **Sliding / hopping** | Fixed size, overlapping: last 5 min, updated every 1 min | "Trending in the last 5 minutes" |
| **Session** | Activity separated by gaps of inactivity | A user's browsing session (ends after 30 min idle) |

### Event time vs processing time, late data and watermarks

A phone records a view at 12:00:50 (**event time**) but is offline in a tunnel and sends it at 12:03:10 (**processing time**). Which minute should it count in?

- Correct analytics use **event time**. But then the processor must decide **when a window is complete**, since more 12:00 events might still be on their way.
- A **watermark** is the processor's running estimate: "I believe I've now seen all events up to 12:01:30." When the watermark passes a window's end, the window is emitted.
- **Late events** after the watermark are either dropped, sent to a side output, or used to update and re-emit the result, within an allowed lateness.
- The trade-off: a generous watermark gives more correct results, later. A tight one gives faster results that miss stragglers.

### State and fault tolerance

Counting, deduplication, joins and fraud rules all need **state** (running counts, last seen values, a user's recent transactions):

- State is kept **locally per key**, partitioned like the input (same key → same task), often in an embedded RocksDB ([storage engines](/fundamentals/storage-engines)).
- The processor periodically takes **checkpoints**: a consistent snapshot of all state plus the input offsets, stored durably (S3). On failure it restores the last checkpoint and replays input from those offsets.
- **Exactly-once results:** checkpointed state plus replayable input plus **transactional or idempotent sinks** means each event affects the output once, even though it may be *processed* more than once.

### Stream joins

| Join | Example |
|---|---|
| **Stream–table** (enrichment) | Each payment event joined with the current user profile (a table built from a CDC topic) |
| **Stream–stream** (within a time window) | Ad impressions joined with clicks within 30 minutes to compute click-through |

### Micro-batch vs true streaming

Spark Structured Streaming processes small batches every few hundred ms to a few seconds, which is simple and usually fast enough. Flink and Kafka Streams process event by event, for lower latency and richer event-time handling. For most products, seconds of latency is fine. Pick the tool the team can operate.

## Lambda vs Kappa architecture

| | Lambda | Kappa |
|---|---|---|
| Idea | Run **both**: a batch layer (correct, slow) and a speed layer (approximate, fast), merged at query time | **Only streaming**. To reprocess, replay the retained log through a new version of the job. |
| Pros | Batch layer corrects streaming mistakes | One codebase, one set of semantics |
| Cons | Two codebases computing the same thing, which drift apart | Needs long log retention and a capable stream processor |
| Today | Still common where batch is the source of truth for money (billing) | Increasingly the default with Kafka + Flink |

A pragmatic mix: **stream for freshness, batch for reconciliation.** Live counters come from the stream, and a nightly batch job recomputes the authoritative totals that billing and payouts use.

## Choosing: worked examples

| Problem | Choice | Why |
|---|---|---|
| **Video view counts on the watch page** | Stream: per-video counters in 1-minute windows → Redis; nightly batch recount for creator payouts | Users want fresh-ish numbers; money needs exact totals |
| **Trending hashtags** | Stream: sliding 5–15-minute windows, top-K per region | The value is freshness |
| **Card fraud detection** | Stream: per-card state (recent amounts, locations), rules/ML in milliseconds before authorisation completes | Must decide *during* the transaction |
| **Monthly invoices** | Batch over the closed month, idempotent reruns | Bounded, must be exactly correct and auditable |
| **ML training data** | Batch (daily snapshots, point-in-time correct features) | Large, bounded, reproducible |
| **Ops alerting (error rate > 5% for 2 min)** | Stream (or the metrics system) | Needs seconds, not hours |
| **Search index / cache sync** | Stream from CDC | Continuous, per-row updates ([CDC](/fundamentals/change-data-capture)) |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Streaming replaces batch." | Batch stays simpler and more exact for bounded, auditable work. Most companies run both. |
| "Real-time means milliseconds." | For most product features, seconds are "real-time". Decide the latency requirement before picking tools. |
| "Use processing time, it's simpler." | Mobile and offline clients deliver late. Processing-time windows produce wrong analytics. |
| "Exactly-once processing means each event is processed once." | It means each event *affects results* once, through checkpoints and idempotent or transactional sinks. |

## Interview questions

### Q: When would you choose stream processing over batch?
When the value depends on freshness or acting during an event: fraud checks, alerts, trending, live counters, keeping derived stores in sync. Batch remains better for bounded, exact, auditable work like invoicing, payouts, ML training sets and backfills.

### Q: What's the difference between event time and processing time, and why does it matter?
Event time is when something happened; processing time is when the system sees it. Mobile clients and retries make events arrive late and out of order, so windowing by processing time puts events in the wrong buckets. Event-time windows with watermarks give correct results, with a configurable wait for late data.

### Q: How does a stream processor recover from a crash without double counting?
It periodically checkpoints its state and input offsets together. On failure, it restores state from the last checkpoint and replays input from the matching offsets, so the restored state and the replayed events line up. Output goes to transactional or idempotent sinks, so replays don't duplicate effects.

### Q: How would you compute trending topics in the last 15 minutes?
Key events by topic (and region), count in a sliding window (15 minutes, sliding every minute) in a stream processor, and maintain a top-K per window, emitting it to a cache the API reads. Partition by key so counts are local, and pre-aggregate before the global top-K to avoid a hot reducer.

### Q: Lambda or Kappa architecture?
Kappa if the stream processor can produce correct results and the log retains enough history to replay for fixes: one codebase. Lambda-style reconciliation when exact correctness for money or compliance matters and a batch recomputation acts as the source of truth.

### Q: Why make batch jobs overwrite date partitions?
Idempotency. Rerunning a day after a bug fix or failure produces the same, correct output instead of duplicating rows, which makes retries and backfills safe.

## Interview soundbites

- "Fresh counts come from the stream; payouts come from a nightly batch recount. Freshness and exactness are different jobs."
- "Windows are by event time with a watermark, because phones send late."
- "Every batch job overwrites its date partition, so reruns and backfills are safe."
- "State is checkpointed with input offsets, which is how the stream job gets exactly-once results."

## Further reading

- Dean & Ghemawat, *MapReduce: Simplified Data Processing on Large Clusters* (OSDI 2004).
- Tyler Akidau et al., *Streaming Systems* and the *Dataflow Model* paper (VLDB 2015): event time, windows, watermarks.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 10 (Batch) and ch. 11 (Stream Processing).
- Related: [Message queues & Kafka](/fundamentals/message-queues-and-kafka), [CDC](/fundamentals/change-data-capture), [Storage engines](/fundamentals/storage-engines).
