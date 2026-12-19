---
title: Change Data Capture (CDC) & Data Pipelines
summary: How to get every database change into caches, search, warehouses and other services without dual writes — why polling and triggers fall short, how CDC reads the WAL/binlog, Debezium and the outbox, ordering and idempotency, schema evolution, the replication-slot trap, and ETL vs ELT pipelines into a warehouse.
category: Moving Data
order: 71
---

## The problem: one source of truth, many copies

Your Postgres is the source of truth for products, orders and users. But other systems need to **know when it changes**:

- the **search index** must reflect new prices ([search](/fundamentals/search-and-inverted-indexes))
- the **cache** must drop stale entries ([caching](/fundamentals/caching))
- the **warehouse** needs every change for analytics ([storage engines](/fundamentals/storage-engines))
- **other teams' services** need your data in their own stores ([microservices](/fundamentals/microservices-vs-monolith))

How do the changes get out?

| Approach | How | Why it falls short |
|---|---|---|
| **Dual write** | App writes to the DB, then to search/Kafka/cache | Not atomic: a crash or error between the two leaves them permanently different. Two concurrent requests can also apply in different orders in each system. |
| **Nightly batch export (dump)** | Copy tables every night | Data is up to a day stale, and full exports are heavy on the primary |
| **Polling** `WHERE updated_at > :last` | A job queries for recent changes every minute | **Misses hard deletes**, misses rows whose `updated_at` wasn't set, risks clock and transaction-visibility gaps, and adds query load |
| **Database triggers** | Trigger writes changes to another table or calls out | Couples logic into the DB and adds latency to every write |
| **Change data capture** | Read the database's **own transaction log** | — |

**CDC's insight:** the database already records every committed change, in order, in its write-ahead log so it can recover and replicate ([storage engines](/fundamentals/storage-engines)). CDC simply **reads that log like a replica would** and turns each change into an event.

## How CDC works

```
App ─▶ Postgres ── WAL ──▶ logical decoding (replication slot) ──▶ Debezium (Kafka Connect source)
                                                                     │  1. initial SNAPSHOT of existing rows
                                                                     │  2. then STREAM every committed change
                                                                     ▼
                                     Kafka topic per table, keyed by primary key: dbserver.public.products
                                                                     ▼
                               consumers: search indexer, cache invalidator, warehouse loader, other services
```

| Database | Log CDC reads |
|---|---|
| PostgreSQL | WAL via **logical decoding** (`pgoutput`), through a **replication slot** |
| MySQL / MariaDB | **binlog** (row-based format) |
| MongoDB | **Change streams** (oplog) |
| DynamoDB | **DynamoDB Streams** |
| SQL Server / Oracle | Built-in CDC tables / LogMiner, GoldenGate |

A Debezium change event carries the full context:

```json
{ "op": "u",                                   // c = create, u = update, d = delete, r = snapshot read
  "before": { "id": 42, "price": 1999 },
  "after":  { "id": 42, "price": 1799 },
  "source": { "table": "products", "lsn": 2345678901, "ts_ms": 1767225600000, "txId": 88123 } }
```

Properties that fall out of reading the log:

- **Only committed changes** are emitted, in commit order. Rolled-back transactions never appear.
- **Deletes are captured** (`op: "d"`), which polling can't do.
- **No extra load from queries**: reading the log is cheap compared with scanning tables.
- **Ordering per row:** events are keyed by primary key, so all changes to row 42 land in the same Kafka partition, in order.

## Raw table CDC vs the outbox

Streaming your tables directly has a downside: **consumers become coupled to your internal schema.** Rename a column and three other teams' consumers break. Table-level changes also don't say *why* something changed ("status updated" vs "order cancelled by customer").

The **transactional outbox** fixes this, and CDC is the best way to run it:

```sql
BEGIN;
  UPDATE orders SET status = 'CANCELLED' WHERE id = 981;
  INSERT INTO outbox (id, aggregate_type, aggregate_id, type, payload)
  VALUES (gen_random_uuid(), 'order', '981', 'OrderCancelled',
          '{"orderId":981,"reason":"customer_request","refund":4500}');
COMMIT;
-- Debezium streams ONLY the outbox table; its outbox event router sends each row
-- to topic "order.events", keyed by aggregate_id → ordered per order
```

| | Raw table CDC | Outbox + CDC |
|---|---|---|
| Event meaning | Row changed (technical) | Business event (`OrderCancelled`) |
| Contract | Your table schema, which leaks | An explicit, versioned event schema you own |
| Good for | Replicating data to search, cache, warehouse within your team | Publishing events for **other teams** |
| Atomic with the business change | Yes (it's the same commit) | Yes (same transaction) |

Common practice: **raw CDC for your own derived stores, outbox events for cross-team contracts.**

## Delivery, ordering and idempotency

- CDC pipelines are **at-least-once**. After a connector restart, some events are re-sent from the last committed log position.
- Consumers must be **idempotent**. Use the row's primary key plus a **version or log position (LSN)**: apply an event only if it's newer than what you already have. That also protects against reordering during retries.

```sql
-- in the consumer's own store
INSERT INTO product_search_doc (id, price, version) VALUES ($1, $2, $3)
ON CONFLICT (id) DO UPDATE SET price = EXCLUDED.price, version = EXCLUDED.version
WHERE product_search_doc.version < EXCLUDED.version;   -- ignore stale or duplicate events
```

- **Ordering is per key only.** Changes to *different* rows may be consumed in different orders. Design consumers not to depend on cross-row ordering, or key related rows together (e.g. key outbox events by order ID).

## Schema evolution

Tables change. Events must keep flowing without breaking consumers:

- Use a **schema registry** (Avro, Protobuf or JSON Schema) with **compatibility rules**: *backward compatible* means new consumers can read old events, and the usual safe changes are adding optional fields.
- **Expand–contract migrations:** add the new column, write both, migrate consumers, then drop the old one. Never rename in place.
- DDL changes, such as adding a NOT NULL column with a default, can stall or confuse connectors. Test schema changes against the CDC pipeline in staging.

## Operational traps

| Trap | What happens | Mitigation |
|---|---|---|
| **Replication slot left behind** | Postgres keeps every WAL segment the slot hasn't confirmed. If the connector stops for days, **the primary's disk fills and the database goes down.** | Alert on slot lag and retained WAL size; cap it (`max_slot_wal_keep_size`); drop abandoned slots |
| Initial snapshot of a huge table | Long-running read, load on the primary | Incremental snapshots, run from a replica if supported, off-peak scheduling |
| Huge transactions | A 10M-row update produces 10M events at once | Batch big backfills; size consumers for spikes |
| Postgres TOAST / partial before-images | Unchanged large columns may be missing from update events | `REPLICA IDENTITY FULL` on tables that need full before/after images (costs WAL volume) |
| Failover | The replication slot may not exist on the new primary | Use slot failover support (newer Postgres / managed services) and test the failover path |

## Data pipelines: getting data to analytics

CDC is usually the first stage of a pipeline into the warehouse or lake:

```
OLTP DBs ──CDC──▶ Kafka ──▶ object storage (data lake: Parquet files, partitioned by date) ──▶ Snowflake / BigQuery
                                         └──────────────▶ stream processors (real-time metrics) 
```

| Pattern | Order | Notes |
|---|---|---|
| **ETL** (extract, transform, load) | Transform *before* loading into the warehouse | The classic approach, when warehouse compute was expensive |
| **ELT** (extract, load, transform) | Load raw data first, transform *inside* the warehouse with SQL (dbt) | The modern default: warehouse compute is elastic, and raw data stays available for re-modelling |
| **Reverse ETL** | Warehouse → back into operational tools (CRM, marketing) | Push computed segments to where teams work |

Orchestrators (Airflow, Dagster, dbt Cloud) schedule and monitor the batch steps ([batch vs stream](/fundamentals/batch-and-stream-processing)).

## Where CDC is used

| Use | How |
|---|---|
| Search index sync | Product changes → indexer → Elasticsearch |
| Cache invalidation | Row changes → delete cache keys, with no app code on the write path |
| Microservice data sharing | Outbox events → other teams' read models |
| Warehouse / lake loading | All tables → Kafka → S3 → Snowflake |
| Audit trails | Every change with before/after images |
| Zero-downtime database migration | Snapshot plus stream from the old DB to the new one, then cut over (also useful for a strangler-fig split) |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Polling `updated_at` is basically CDC." | It misses deletes and unset timestamps and can skip rows from concurrent transactions. Log-based CDC doesn't. |
| "CDC is exactly-once." | It's at-least-once. Consumers dedupe by key and version. |
| "Streaming raw tables to other teams is fine." | It turns your internal schema into a public API. Use the outbox for cross-team events. |
| "CDC is free for the database." | It's cheap, but an unconsumed replication slot can fill the primary's disk. Monitor it. |

## Interview questions

### Q: What's wrong with writing to the database and then publishing to Kafka?
It isn't atomic. If the publish fails after the commit, or the process crashes in between, other systems never hear about a change that happened. If you publish first and the commit fails, they hear about one that didn't. Fix it with an outbox written in the same transaction, published via CDC.

### Q: How does CDC work under the hood?
It reads the database's transaction log (Postgres WAL via logical decoding and a replication slot, MySQL binlog), the same log used for replication. A connector like Debezium snapshots existing rows, then streams each committed insert, update and delete as an event keyed by primary key into Kafka.

### Q: Why not just poll for rows where `updated_at` changed?
Polling misses hard deletes, depends on every code path setting the timestamp, can skip rows whose transactions commit late with older timestamps, and adds query load. Log-based CDC sees every committed change in order, deletes included.

### Q: Raw CDC or outbox for publishing to other teams?
Outbox. Raw CDC exposes internal tables as a contract, so a column rename breaks consumers, and row changes don't carry business meaning. Outbox events are explicit, versioned business events written atomically with the change. Raw CDC is fine for your own derived stores like search and cache.

### Q: How do you make a CDC consumer correct under duplicates and retries?
Key by primary key so per-row order holds, and apply an update only if its version or LSN is newer than the stored one. Upserts with a version guard make replays and duplicates harmless.

### Q: What's the biggest operational risk with Postgres CDC?
A replication slot whose consumer stops: Postgres retains WAL for it indefinitely, and the primary can run out of disk. Monitor slot lag and retained WAL, cap retention, and remove unused slots.

## Interview soundbites

- "No dual writes: the order change and its event commit in one transaction via the outbox, and Debezium publishes it."
- "Search and cache are fed by CDC, so no request path code has to remember to update them."
- "Consumers upsert with a version guard, so duplicates and replays are harmless."
- "We alert on replication-slot lag. An abandoned slot can take the primary down."

## Further reading

- Debezium documentation: architecture, PostgreSQL connector, outbox event router.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 11: change data capture and event sourcing.
- Related: [Message queues & Kafka](/fundamentals/message-queues-and-kafka), [Event-driven architecture](/fundamentals/event-driven-architecture), [Batch vs stream processing](/fundamentals/batch-and-stream-processing).
