---
title: Choosing a Database (SQL vs NoSQL & friends)
summary: A decision guide — what "relational" actually guarantees, the questions to ask in order, which family fits which access pattern, how the major relational databases differ, a worked e-commerce example store by store, and the cost of running several databases.
category: Storing Data
order: 50
---

## The problem: there is no best database

For decades the answer was "use the company's relational database" for everything. Then web-scale workloads showed that **one storage layout can't be best at everything** ([storage engines](/fundamentals/storage-engines)): a B-tree row store is great at transactions and bad at analytics scans; an LSM store is great at write firehoses and weak at ad-hoc queries; RAM is fast but small. So "which database?" really means **"which access patterns dominate, and which trade-offs can this data live with?"**

## What "relational" actually gives you

A relational database stores data in **tables** (rows and typed columns), links tables through **keys**, and lets you ask any question in **SQL**, joining tables at query time.

| Guarantee | Example | Why it matters |
|---|---|---|
| **Schema and types** | `amount NUMERIC NOT NULL` | Bad data is rejected at the door, not discovered in a report |
| **Constraints** | `FOREIGN KEY`, `UNIQUE (email)`, `CHECK (balance >= 0)` | Integrity enforced by the database, even with buggy apps |
| **Joins** | Orders ⨝ users ⨝ products in one query | Store each fact once (normalised); combine it any way later |
| **ACID transactions** | Debit A and credit B, or neither | Money, inventory, bookings stay correct under concurrency ([transactions](/fundamentals/transactions-and-acid)) |
| **Ad-hoc queries** | A new report next quarter, on data modelled years ago | You don't need to predict every query up front |

**When data is relational** (entities referencing each other: users → orders → line items → products), and **correctness matters**, this is hard to beat, which is why the industry default is:

> **Start with PostgreSQL** (or MySQL) **until a specific access pattern proves it can't work.** Then add a specialised store *for that pattern*, alongside it, not instead of it.

### The relational databases you'll hear about

| Database | Known for | Typical users |
|---|---|---|
| **PostgreSQL** | Feature-rich: JSONB, rich indexes (GIN, GiST, BRIN), extensions (PostGIS, pgvector, TimescaleDB), strict standards | The modern default for new systems |
| **MySQL / MariaDB** | Simple, fast for straightforward OLTP, huge ecosystem, Vitess for sharding | Web companies (Facebook, YouTube historically, Shopify) |
| **Oracle** | Enterprise features, RAC clustering, decades in banking and telecom | Large enterprises with licences and DBAs |
| **SQL Server** | Microsoft ecosystem, strong tooling | .NET / Windows enterprises |
| **Aurora / Cloud SQL / AlloyDB** | Managed, cloud-native storage under Postgres/MySQL compatibility | Teams that want relational without running it |
| **Spanner / CockroachDB / YugabyteDB** | **Distributed SQL**: relational and ACID across many nodes and regions | Global apps needing SQL at a scale beyond one primary |

## The questions to ask, in order

1. **What are the entities and how do they relate?** Many cross-references and constraints → relational. Self-contained nested records → documents. Relationships as the core question → graph.
2. **What are the top 3–5 queries, and how are they keyed?** By ID? By owner, sorted by time? Full-text? "Near me"? Aggregations over millions of rows? Multi-hop?
3. **Read/write ratio and volume?** 500 writes/s fits one Postgres comfortably. 500,000 writes/s of events needs a partitioned, write-optimised store.
4. **Consistency needs?** Money, stock, uniqueness → transactions, strong consistency. Likes, views, feeds → eventual is fine ([CAP](/fundamentals/cap-pacelc-consistency)).
5. **Latency target?** Sub-millisecond → in memory (Redis). Single-digit ms → indexed OLTP or key-value.
6. **Data size and growth?** GBs → anything. Tens of TBs with heavy writes → partitioned stores or sharding ([database scaling](/fundamentals/database-scaling)).
7. **Operational reality?** Team skills, managed options, cost. A database the team can't operate is the wrong database.

## Families and what each is for

| Need | Family | Examples | Why it fits |
|---|---|---|---|
| Transactions, constraints, relationships, ad-hoc queries | **Relational** | Postgres, MySQL, Aurora | B-tree + WAL + SQL + ACID |
| SQL + ACID at multi-region or huge write scale | **Distributed SQL** | Spanner, CockroachDB | Consensus-replicated ranges; pays latency |
| Lookups by key at any scale, sessions, carts | **Key-value** | DynamoDB, Redis | Hash partitioning, O(1) access ([NoSQL](/fundamentals/nosql-deep-dive)) |
| Sub-ms hot data, counters, rate limits, leaderboards, locks | **In-memory** | Redis | Data structures in RAM ([Redis](/fundamentals/redis)) |
| Varied, nested entities read as one unit | **Document** | MongoDB, Firestore (or Postgres JSONB) | Embed what's read together |
| Massive append-mostly writes read by key in time order | **Wide-column** | Cassandra, ScyllaDB, Bigtable | LSM + partition/clustering keys |
| Multi-hop relationship queries | **Graph** | Neo4j, Neptune | Index-free adjacency |
| Full-text search, relevance, facets, autocomplete | **Search** | Elasticsearch, OpenSearch | Inverted index ([search](/fundamentals/search-and-inverted-indexes)) |
| Metrics with retention and downsampling | **Time-series** | TimescaleDB, InfluxDB, Prometheus | Time-partitioned, compressed |
| Aggregations over billions of rows | **Columnar warehouse** | Snowflake, BigQuery, Redshift, ClickHouse | Column storage, compression, separate compute |
| "Nearby" queries | **Geospatial** | PostGIS, Redis GEO | Spatial indexes ([geospatial](/fundamentals/geospatial-indexing)) |
| Images, video, backups, data-lake files | **Object storage** | S3, GCS | Cheap, durable blobs ([object storage](/fundamentals/cdn-and-object-storage)) |

## SQL vs NoSQL: the honest trade-off

| Dimension | Relational | NoSQL (key-value / wide-column) |
|---|---|---|
| Schema | Enforced by the DB, changed via migrations | Enforced by your application code |
| Transactions | Multi-row, multi-table ACID | Usually per item or partition |
| Joins | Yes, at query time | No: denormalise at write time |
| Scaling writes | One primary; shard manually or use distributed SQL | Built-in partitioning across nodes |
| Query flexibility | High: any SQL later | Low: tables designed per query |
| Consistency | Strong by default | Tunable, often eventual by default |
| Best when | Data is relational and correctness matters | Access patterns are known, volume is huge, the model is naturally non-relational |

**Myth: "NoSQL is faster."** An indexed Postgres point lookup is sub-millisecond. NoSQL wins when the **write volume, data size or multi-region availability** exceeds what one primary can do, *and* you can design around known queries.

## Worked example: an e-commerce platform, store by store

| Data | Access pattern | Choice | Reasoning |
|---|---|---|---|
| Users, addresses, orders, payments, inventory | Transactions (reserve stock + create order atomically), constraints, reporting joins | **PostgreSQL** (Aurora) | Correctness first. Uniqueness and FKs enforced by the DB. |
| Product catalogue | Read-heavy, varied attributes per category (shoes have sizes, TVs have resolutions) | **Postgres with JSONB attributes** (or MongoDB if the whole catalogue model is document-shaped) | Flexible attributes without a second system |
| Product search, filters, autocomplete | Full-text + facets + typo tolerance | **Elasticsearch**, fed from Postgres via CDC | SQL `LIKE` can't do relevance or fuzzy matching |
| Cart, sessions | Read/write by user ID, short-lived, very hot | **Redis** (or DynamoDB if it must survive restarts with no ops) | Sub-ms by key, TTL built in |
| Product page cache, rate limits, flash-sale stock counter | Hot keys, atomic counters | **Redis** | `DECR` is atomic; the authoritative stock is confirmed in Postgres |
| Clickstream / browsing events | 100k+ events/s, append-only | **Kafka** → data lake / warehouse | Never on the OLTP database |
| Sales dashboards, cohort analysis | Scans over billions of rows | **Snowflake / BigQuery** | Columnar, separate compute |
| "Customers who bought X also bought" | Co-purchase relationships | Batch-computed into a key-value table (or a graph DB at scale) | Precompute offline, serve by key |
| Product images | Large blobs | **S3 + CDN** | DB stores only the key |

The pattern: **one transactional source of truth, with derived, specialised stores fed from it.**

## Polyglot persistence: the cost

Each extra store brings:

- **Data synchronisation.** Derived stores must be fed reliably. Use CDC or the **outbox pattern** into Kafka ([message queues](/fundamentals/message-queues-and-kafka)), with idempotent consumers, and make every derived store **rebuildable by replaying**.
- **Eventual consistency between stores.** Search results may trail the database by a second. Design the UX for it.
- **Operational load:** backups, upgrades, monitoring, on-call expertise for each one.

So justify each store with a **concrete access pattern** that the existing ones can't serve.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "NoSQL scales, SQL doesn't." | Read replicas, partitioning, Citus/Vitess and distributed SQL scale relational systems a long way. NoSQL makes scaling *built in* in exchange for query flexibility. |
| "We need MongoDB for flexible data." | Postgres JSONB handles flexible attributes inside a relational model. |
| "Elasticsearch can be our main database." | It's eventually consistent, not transactional, and routinely reindexed. Keep the source of truth elsewhere. |
| "Pick one database for the whole system." | Large systems use a few, each for a reason, with one source of truth per fact. |
| "Redis is a database for fast reads." | It's an in-memory store, fast for reads *and* writes. Treat it as a cache unless you've configured durability and accept its limits. |

## Interview questions

### Q: How do you choose a database for a new system?
Start from access patterns: the entities and relationships, the top queries and how they're keyed, the read/write volume, consistency needs, latency targets and data growth, plus what the team can operate. Default to Postgres for the transactional core, and add specialised stores only for patterns it can't serve, fed via CDC.

### Q: When would you pick Cassandra over PostgreSQL?
When write volume per key is huge and access is by a known partition key in time order (messages per conversation, events per device), and you can live without joins and multi-row transactions. Otherwise Postgres.

### Q: MongoDB or PostgreSQL JSONB for flexible attributes?
If the rest of the data is relational and needs transactions, JSONB keeps one system to operate and still indexes the JSON. MongoDB wins when the whole model is document-shaped and you want its built-in sharding and developer workflow.

### Q: Why not use Elasticsearch as the primary database?
It's eventually consistent (near-real-time refresh), has no multi-document transactions, and indexes are routinely rebuilt when mappings change. Keep the source of truth in a transactional store and feed search through CDC.

### Q: How do you keep a cache, a search index and a database in sync?
Make the database the source of truth and propagate changes through CDC or an outbox into Kafka. Each derived store consumes idempotently and can be rebuilt by replaying. For caches, also delete keys on write and use TTLs as a safety net.

### Q: Where would you store a flash-sale inventory counter?
Decrement atomically in Redis to absorb the spike and reject quickly when it hits zero, then confirm each reservation transactionally in Postgres, which stays the source of truth. Reconcile periodically, and never let Redis alone decide a sale is final.

## Interview soundbites

- "My source of truth for orders and payments is Postgres because I need transactions; search and analytics are derived stores fed by CDC."
- "Messages are append-heavy and always read by conversation in time order, which is exactly Cassandra's partition + clustering key model."
- "I'll start with Postgres JSONB for flexible attributes rather than adding Mongo — one less system to operate."
- "Each extra datastore has to earn its place with an access pattern the others can't serve."

## Further reading

- Martin Kleppmann, *Designing Data-Intensive Applications*, chapters 2–3.
- Related: [Storage engines](/fundamentals/storage-engines), [NoSQL families](/fundamentals/nosql-deep-dive), [Database scaling](/fundamentals/database-scaling), [Redis](/fundamentals/redis), [Search](/fundamentals/search-and-inverted-indexes), [Scaling thresholds & decisions](/fundamentals/scaling-thresholds-and-decisions).
