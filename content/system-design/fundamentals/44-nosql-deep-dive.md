---
title: NoSQL Families — Key-Value, Document, Wide-Column & Graph
summary: Why NoSQL appeared (Bigtable and Dynamo), what each family gives up and gains, how DynamoDB, MongoDB, Cassandra and Neo4j actually store and find data, how to model the same app in each, and how to choose — with the myths corrected.
category: Storing Data
order: 52
---

## The problem: one relational database at web scale

By the mid-2000s Google, Amazon and Facebook hit limits that a single relational primary couldn't handle:

- **Write volume:** billions of events a day. One primary takes all the writes, and vertical scaling runs out.
- **Availability across data centres:** Amazon's shopping cart had to accept writes even while data centres couldn't reach each other ([CAP](/fundamentals/cap-pacelc-consistency)).
- **Data that isn't tabular:** web pages, user activity streams, social graphs.

Sharding MySQL by hand worked but was painful: joins and transactions across shards broke, and resharding was a project. So these companies built databases that **partition data across many machines by design**, and **gave up features that don't distribute well**: joins, multi-row transactions, and sometimes strong consistency.

Two papers started most of today's NoSQL systems:

| Paper | Idea | Descendants |
|---|---|---|
| **Google Bigtable** (2006) | Sorted, wide rows partitioned by key ranges, stored in LSM-style files | HBase, Cassandra's data model, Google Cloud Bigtable |
| **Amazon Dynamo** (2007) | Leaderless key-value store, consistent hashing, tunable quorums, always writable | Cassandra's distribution model, Riak, DynamoDB's ancestry |

The word "NoSQL" came from a 2009 meetup hashtag. Today it's better read as **"not only SQL"**: many NoSQL stores have SQL-like query languages, and many SQL databases now store JSON.

## What NoSQL trades

| You gain | You give up |
|---|---|
| **Horizontal scaling built in:** data automatically split across nodes by key | **Joins:** you denormalise and duplicate data instead |
| **Write throughput** and availability across nodes and regions | **Multi-row/multi-entity transactions** (limited or within one partition) |
| **Flexible schema:** add fields without migrations | **Ad-hoc queries:** you must design tables around known queries |
| Predictable latency at any size, *for the access patterns you designed for* | **Integrity constraints:** foreign keys and uniqueness are mostly your job |

**The central NoSQL rule: model your data around your queries, not around your entities.** In SQL you normalise first and write any query later. In most NoSQL stores, a query you didn't design for is either impossible or a full scan.

## The four main families

### 1. Key-value: Redis, DynamoDB, Memcached, etcd

**Model:** `key → value`. The store doesn't look inside the value.

**How it finds data:** hash the key → which partition/node → a hash table lookup. That's O(1) regardless of data size.

**DynamoDB specifically** (key-value with a bit of structure):

```
Table: Orders
  Partition key: customer_id   → hashed → decides which partition (and storage nodes) hold the item
  Sort key:      order_ts      → items with the same partition key are stored SORTED by this
  Item: { customer_id: "c42", order_ts: "2026-11-01T10:00", total: 4500, status: "SHIPPED", ... }

Query("c42", order_ts BETWEEN Nov 1 and Nov 30)  → one partition, sorted range read → fast at any scale
Scan(status = "SHIPPED")                          → reads the whole table → slow and expensive
```

- **Global secondary indexes (GSIs)** let you query by another key. They're maintained asynchronously, so they're **eventually consistent**.
- **Single-table design:** advanced users put several entity types in one table, with key prefixes like `USER#42` / `ORDER#2026-11-01`, so one query fetches related items together. It's a way to pre-join.
- Limits worth knowing: 400 KB per item, and **hot partitions** if one key gets disproportionate traffic.

**Use for:** sessions, carts, user profiles by ID, feature flags, idempotency keys, counters, caches, rate limits, and any high-scale "get by ID" or "list by owner, sorted by time".

**Redis** is a key-value store whose values are **data structures** (lists, sets, sorted sets, hashes, streams), kept **in memory**. That's why it's fast for both reads and writes ([Redis](/fundamentals/redis)).

### 2. Document: MongoDB, Couchbase, Firestore, DynamoDB (also)

**Model:** a collection of JSON-like documents. Each document is a self-contained, nested record, and the database **can** look inside it.

```json
{ "_id": "order_981", "customer": { "id": "c42", "name": "Riya" },
  "items": [ { "sku": "A1", "qty": 2, "price": 1200 }, { "sku": "B7", "qty": 1, "price": 2100 } ],
  "status": "SHIPPED", "created_at": "2026-11-01T10:00:00Z" }
```

**How it finds data:** documents are stored in a B-tree keyed by `_id`, plus **secondary indexes on any field**, including nested fields and arrays (`items.sku`). MongoDB shards collections across nodes by a **shard key**.

**Modelling rule: embed what you read together; reference what grows without bound.**

| Embed (nest inside) | Reference (store an ID) |
|---|---|
| An order's line items: always read with the order, bounded size | A user's posts: unbounded, read separately |
| A product's variants and specs | Comments on a viral post (could be millions) |
| Address inside a user profile | Many-to-many relationships (students ↔ courses) |

- MongoDB supports multi-document ACID transactions (since 4.0), but they're slower and the design should rarely need them. If you constantly need them, your data may be relational.
- Max document size is 16 MB, which is another reason not to embed unbounded arrays.

**Use for:** product catalogues with varied attributes, content management, user profiles with optional nested data, event payloads, and apps whose main unit is naturally one nested object.

**vs Postgres JSONB:** Postgres can store and index JSON too. If most of your data is relational and you need joins and transactions, JSONB columns avoid running a second database. Choose MongoDB when the *whole* model is document-shaped and you want its built-in sharding and developer workflow.

### 3. Wide-column: Cassandra, ScyllaDB, HBase, Bigtable

**Model:** tables with a **partition key** (which node owns the data) and **clustering columns** (sort order *within* the partition). Think of it as "a sorted map of sorted maps", spread across a cluster.

```sql
-- Cassandra (CQL looks like SQL, but it's not relational)
CREATE TABLE messages_by_conversation (
  conversation_id uuid,
  message_ts      timeuuid,
  sender_id       uuid,
  body            text,
  PRIMARY KEY ((conversation_id), message_ts)     -- partition key, then clustering column
) WITH CLUSTERING ORDER BY (message_ts DESC);

SELECT * FROM messages_by_conversation WHERE conversation_id = ? LIMIT 50;   -- one partition, pre-sorted: fast
SELECT * FROM messages_by_conversation WHERE sender_id = ?;                  -- not allowed without another table/index
```

**How it finds data:**

1. `hash(conversation_id)` → a token on the **consistent-hash ring** ([consistent hashing](/fundamentals/consistent-hashing)) → the N replica nodes that own it.
2. The client's coordinator sends the read or write to those replicas, waiting for as many as the **consistency level** requires (ONE, QUORUM, ALL).
3. On each node, data lives in an **LSM tree** ([storage engines](/fundamentals/storage-engines)), sorted by clustering key within the partition, so "latest 50 messages" is one sequential read.

**Modelling rules:**

- **One table per query.** Need messages by conversation *and* by sender? Write to two tables (denormalise at write time).
- **Bound partition size:** an all-time partition for a busy chat grows forever. Bucket the key, e.g. `((conversation_id, month), message_ts)`, keeping partitions in the tens of MB.
- **Avoid hot partitions:** a celebrity's key gets all the traffic. Add a bucket or shard suffix.
- **Tombstones hurt reads:** delete-heavy or queue-like patterns create many tombstones. Use TTLs carefully, and don't use Cassandra as a queue.

**Use for:** massive write volume of append-mostly, time-ordered data accessed by a known key: chat messages, activity feeds, IoT and sensor readings, event logs, order history per user. Discord, Netflix and Apple run huge Cassandra/Scylla fleets for exactly these patterns.

### 4. Graph: Neo4j, Amazon Neptune, JanusGraph

**Model:** **nodes** (entities) and **edges** (relationships), both with properties.

```
(Riya)-[:FOLLOWS]->(Arjun)-[:FOLLOWS]->(Meera)
(Riya)-[:PURCHASED]->(Card ending 4421)<-[:PURCHASED]-(Suspicious account)
```

**How it finds data:** **index-free adjacency**. Each node stores direct pointers to its edges, so following a relationship costs the same no matter how big the graph is. In SQL, each hop is a join through an index, and 4–5 hops across millions of rows gets slow fast.

```cypher
// Friends-of-friends Riya doesn't already follow
MATCH (me:User {name:'Riya'})-[:FOLLOWS]->()-[:FOLLOWS]->(fof)
WHERE NOT (me)-[:FOLLOWS]->(fof) AND fof <> me
RETURN fof, count(*) AS mutuals ORDER BY mutuals DESC LIMIT 10
```

**Use for:** multi-hop questions where relationships *are* the data: recommendations (people you may know), fraud rings (accounts sharing devices and cards), knowledge graphs, network and dependency analysis, access control graphs.

**Don't use for:** simple one-hop relationships (SQL foreign keys handle "user's orders" fine), bulk analytics, or very high write throughput. Graphs are also hard to shard, because cutting edges across machines makes traversals expensive.

### Specialised stores (covered elsewhere)

| Family | Examples | Topic |
|---|---|---|
| Search / inverted index | Elasticsearch, OpenSearch | [Search](/fundamentals/search-and-inverted-indexes) |
| Time-series | TimescaleDB, InfluxDB, Prometheus | Append-only metrics with downsampling and retention |
| Columnar analytics | Snowflake, BigQuery, ClickHouse | [Storage engines](/fundamentals/storage-engines) |
| Geospatial | PostGIS, Redis GEO | [Geospatial indexing](/fundamentals/geospatial-indexing) |
| Vector | pgvector, Pinecone, OpenSearch k-NN | Similarity search over embeddings (semantic search, RAG) |

## Same app, four models

A **chat app** shows how the "right" store depends on the query:

| Data / query | Best fit | Why |
|---|---|---|
| Users, accounts, billing, group membership with permissions | **Relational (Postgres)** | Relationships, constraints, transactions |
| Messages: "latest 50 in this conversation", billions per day | **Wide-column (Cassandra)** | Huge append-only writes, read by partition in time order |
| Online presence, typing indicators, unread counters, sessions | **Key-value (Redis)** | Tiny, hot, short-lived values; sub-ms |
| Message search | **Search engine** | Full-text relevance |
| "Suggested contacts" from mutual groups | **Graph** (or precomputed in batch) | Multi-hop traversal |

That's **polyglot persistence**. Every extra store is another thing to run and keep in sync (via CDC/outbox), so add one only when an access pattern demands it ([choosing a database](/fundamentals/choosing-a-database)).

## Comparison at a glance

| | Key-value | Document | Wide-column | Graph |
|---|---|---|---|---|
| Unit of data | Opaque value by key | Nested JSON document | Rows in a sorted partition | Nodes + edges |
| Query by | Key only (plus GSIs in DynamoDB) | Any indexed field | Partition key (+ clustering range) | Traversals from a starting node |
| Scaling | Hash partitioning, near-linear | Sharding by shard key | Consistent-hash ring, near-linear writes | Hard to shard |
| Transactions | Single key/item (DynamoDB has limited multi-item) | Single doc; multi-doc possible but costly | Single partition (lightweight transactions are slow) | Yes in Neo4j, single machine |
| Consistency | Tunable / strong per item | Tunable (read/write concern) | Tunable per query (ONE…ALL) | Strong (single primary) |
| Sweet spot | Lookups by ID at any scale | Varied, nested entities | Massive time-ordered writes | Relationship-heavy questions |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "NoSQL is faster." | It's faster *for the queries you modelled* at *very large scale*. For general queries at normal scale, a well-indexed Postgres is as fast or faster. |
| "NoSQL is schemaless." | The schema moves into your application code. Old and new document shapes coexist, and your code must handle both. |
| "NoSQL can't do transactions." | Most now support some (DynamoDB transactions, MongoDB multi-doc), but with limits and costs. Design to need them rarely. |
| "Redis is NoSQL, so all NoSQL is in-memory and fast." | Redis is fast because it lives in RAM. Cassandra and MongoDB are disk-based. |
| "Use MongoDB for flexibility." | Postgres JSONB gives flexible attributes inside a relational model. Flexibility alone isn't a reason for a second database. |
| "Cassandra is a good queue." | Delete-heavy queue patterns create tombstones that wreck read performance. Use Kafka or SQS. |

## Interview questions

### Q: Why did NoSQL databases appear, and what did they give up?
To scale writes and availability horizontally across many machines and data centres, which a single relational primary couldn't do. They gave up joins, most multi-row transactions and, in many cases, default strong consistency, and moved data modelling to "design around queries".

### Q: How does Cassandra find a row?
It hashes the partition key to a token on the consistent-hash ring, which identifies the replica nodes. The coordinator queries enough replicas for the requested consistency level. On each node, the partition is stored sorted by clustering key in an LSM tree, so reading a range within a partition is a sequential read.

### Q: MongoDB: embed or reference?
Embed data that's read together and bounded in size, like order line items. Reference data that grows without limit or is shared across many parents, like a user's posts or comments on a viral post. Unbounded arrays hit the 16 MB document limit and make every read and write heavier.

### Q: When would you choose DynamoDB over Postgres?
When the access patterns are known and key-based (get by ID, list by owner sorted by time), you need predictable latency at very large or spiky scale, and you want zero database operations. Not when you need ad-hoc queries, joins, or complex transactions across many entities.

### Q: When does a graph database beat SQL?
For multi-hop traversals such as friends-of-friends, fraud rings or recommendation paths, where each hop in SQL is a join and the cost explodes with depth. A graph database follows stored edge pointers, so each hop is cheap regardless of total graph size.

### Q: You need "messages by conversation" and "messages by sender" in Cassandra. How?
Two tables, one partitioned by conversation and one by sender, both written on every message (batched together, or via a stream processor). Cassandra modelling is one table per query. Secondary indexes on high-cardinality columns scatter across every node.

### Q: What's a hot partition and how do you fix it?
One partition key gets a disproportionate share of traffic, like a celebrity's feed or a viral product, so one node saturates while others idle. Fix it by adding a bucket suffix to spread the key (`product#0..9`), caching hot reads, or splitting by time.

## Interview soundbites

- "In NoSQL I model around queries: messages are partitioned by conversation and clustered by time, so the hot query is one partition read."
- "Users and payments stay relational for constraints and transactions; messages go to Cassandra; presence lives in Redis."
- "Embed what's read together and bounded; reference what's unbounded."
- "DynamoDB fits because every access is by a known key. No ad-hoc queries, no joins needed."
- "NoSQL isn't faster in general. It scales the queries you designed for."

## Further reading

- Chang et al., *Bigtable: A Distributed Storage System for Structured Data* (OSDI 2006).
- DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store* (SOSP 2007).
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 2: Data Models and Query Languages.
- Alex DeBrie, *The DynamoDB Book*: single-table design.
- Related: [Storage engines](/fundamentals/storage-engines), [Choosing a database](/fundamentals/choosing-a-database), [Consistent hashing](/fundamentals/consistent-hashing).
