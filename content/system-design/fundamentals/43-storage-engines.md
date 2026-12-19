---
title: How Databases Store Data — WAL, B-Trees, LSM Trees & Columns
summary: The physics of memory and disk, why every database writes a log first, how B-trees (Postgres, MySQL) and LSM trees (Cassandra, RocksDB) trade read speed against write speed, row vs column storage for OLTP vs analytics, and why in-memory stores like Redis are fast.
category: Storing Data
order: 51
---

## Why this topic unlocks the rest

"Cassandra is good for writes", "Postgres is good for transactions", "Redis is fast", "Snowflake is for analytics": these are conclusions. They all follow from **how each database lays bytes out in memory and on disk**. Once you know the three or four layouts, you can *derive* which database fits a workload instead of memorising lists.

## The physics: memory vs disk, random vs sequential

| Operation | Rough latency |
|---|---|
| Read from RAM | ~100 ns |
| Random read from SSD | ~20–150 µs (about 1,000× slower than RAM) |
| Sequential SSD/disk throughput | Hundreds of MB to several GB per second |
| Random read on a spinning disk (one seek) | ~10 ms |
| Round trip within a data centre | ~0.5 ms |

Two consequences drive every storage engine design:

1. **RAM is far faster than disk, but it's small, expensive, and lost on power failure.** So databases keep hot data in memory (a **buffer pool / page cache**) and the full dataset on disk.
2. **Sequential I/O is much faster than random I/O.** Appending to the end of a file is cheap. Updating scattered places is expensive. That's why so many systems are built around **append-only logs**.

## Pages and the buffer pool

Databases read and write disk in fixed-size **pages** (8 KB in Postgres, 16 KB in MySQL InnoDB), never single rows. A **buffer pool** in RAM caches recently used pages. A query first looks there; only a miss goes to disk. A database that fits its **working set** (the hot pages) in RAM is fast; one that doesn't is disk-bound. This is why "add RAM" is often the first effective database fix.

## The write-ahead log: durability without slow writes

The problem: a transaction updates rows spread across 10 pages. Writing all 10 pages to disk before saying "committed" would be slow (random I/O), and a crash halfway through would leave a mix of old and new pages: corruption.

The solution in nearly every serious database: **write-ahead logging (WAL)**.

```
COMMIT:
 1. Append a record describing the change to the WAL (sequential write)
 2. fsync the WAL                              ← now the commit is durable
 3. Reply "committed" to the client
 4. Update the pages in the buffer pool (RAM); flush them to disk LATER, in the background (checkpoints)

CRASH → restart → replay the WAL from the last checkpoint → every committed change is restored
```

- **Durability comes from the log, not from the data files.** That's the "D" in ACID ([transactions](/fundamentals/transactions-and-acid)).
- The same log powers much more:
  - **Replication:** Postgres streaming replication ships WAL to replicas, which replay it.
  - **Point-in-time recovery:** a base backup plus archived WAL lets you restore to any second.
  - **Change data capture:** tools like Debezium read the WAL to publish every change to Kafka ([message queues](/fundamentals/message-queues-and-kafka)).
- **Kafka is essentially this idea turned into a product:** the log *is* the database.

## B-trees: the read-optimised, update-in-place engine

Used by **PostgreSQL, MySQL InnoDB, Oracle, SQL Server, SQLite, MongoDB (WiredTiger default)**.

```
                 [ 100 | 500 ]                 ← root page (always cached)
         /             |             \
 [10|40|70]       [200|300|400]      [600|800]  ← internal pages
   /  |  \  ...                                 
 leaf pages: sorted keys → row locations (linked to neighbours for range scans)
```

- A **B+ tree** keeps keys sorted in pages. Each page holds hundreds of keys, so the tree is **very wide and shallow**: with ~500 keys per page, 4 levels index 500⁴ ≈ 60 billion keys. Any lookup is **3–4 page reads**, and the top levels are always in RAM, so in practice it's often 1 disk read.
- **Range scans** are cheap: find the start, then walk the linked leaves in order (`WHERE created_at BETWEEN …`, `ORDER BY`).
- **Writes update pages in place.** Insert into the right leaf. If the page is full, **split** it. These are random writes, plus the WAL record.
- Postgres adds **MVCC**: an update writes a **new version** of the row and marks the old one dead, so readers never block writers. The cost is dead row versions that **VACUUM** must clean up. Heavy update workloads cause **bloat** if vacuum falls behind.

Strengths: fast point reads and range scans, predictable latency, mature transactional support. Weakness: write-heavy workloads cause lots of random I/O and page splits.

## LSM trees: the write-optimised, append-only engine

Used by **Cassandra, ScyllaDB, HBase, RocksDB, LevelDB, Bigtable**, and as the engine inside many others (CockroachDB, TiKV, Kafka Streams state).

```
WRITE: append to WAL (durability) + insert into MEMTABLE (sorted, in RAM)   ← fast: no disk seek
        memtable full → flush as an immutable, sorted file: SSTable (sequential write)

DISK:   SSTable-7 (newest)   SSTable-6   SSTable-5 ... (older)
        background COMPACTION merges SSTables, keeps the newest version of each key,
        drops deleted keys (tombstones), produces fewer, larger files

READ:   memtable → newest SSTable → older ones … until the key is found
        each SSTable has a BLOOM FILTER ("definitely not here" / "maybe here") to skip most files
```

- **Every write is sequential.** There's no read-modify-write and no page splits. That's why Cassandra can absorb hundreds of thousands of writes per second per node.
- **Updates and deletes are just new writes.** A delete writes a **tombstone**. Old versions disappear only at compaction.
- **Reads can be slower:** a key might be in several files. Bloom filters and compaction keep this manageable, but read latency is less predictable than a B-tree's, especially with many tombstones.
- **Compaction** costs background I/O and CPU. *Size-tiered* compaction favours write throughput; *leveled* compaction favours reads and space.

### The amplification trade-off

| | B-tree | LSM tree |
|---|---|---|
| **Write amplification** (bytes written to disk per byte of data) | Higher for small random updates (whole pages rewritten) | Lower at write time, but compaction rewrites data several times |
| **Read amplification** (files or pages touched per read) | Low: 3–4 pages, mostly cached | Higher: memtable plus possibly several SSTables |
| **Space amplification** | Some fragmentation and bloat | Old versions and tombstones until compaction |
| Best workload | Read-heavy, range queries, transactions | Write-heavy, append-mostly, time-ordered data |

**No engine wins all three.** Choosing a database is largely choosing which amplification you can afford.

## Row vs column storage: OLTP vs analytics

**Row-oriented** (Postgres, MySQL): all columns of a row are stored together.

```
[id=1, user=42, amount=500, country=IN, ts=…][id=2, user=7, amount=120, country=US, ts=…] …
```

Perfect for **OLTP**: "fetch order 1 with all its fields", "update this row". Terrible for "average `amount` over 2 billion rows": you'd read every column of every row to use one.

**Column-oriented** (Snowflake, BigQuery, Redshift, ClickHouse, Parquet files): each column is stored contiguously.

```
amount:  500, 120, 980, 120, 500, …
country: IN, US, IN, IN, IN, …         ← highly repetitive → compresses 5–10×
```

- A query that uses 3 of 50 columns **reads only those 3**.
- Similar values compress extremely well (run-length and dictionary encoding).
- CPUs process column chunks in batches (vectorised execution).
- **Min/max metadata per block** lets the engine skip blocks that can't match (`WHERE ts > yesterday`). Snowflake calls these micro-partitions.
- Weakness: updating or inserting single rows is expensive. Data is loaded in batches.

| | OLTP (row store) | OLAP (column store) |
|---|---|---|
| Typical query | Read or write a few rows by key | Aggregate millions to billions of rows |
| Users | The application, thousands of small requests/s | Analysts, dashboards, ML pipelines |
| Examples | Postgres, MySQL, Aurora | Snowflake, BigQuery, Redshift, ClickHouse |
| Data arrives | Row by row, in transactions | In batches or streams from OLTP systems (ETL/CDC) |

That's why analytics run in a warehouse fed from production databases, not on the production database itself.

## In-memory stores: why Redis is fast

Redis keeps **the entire dataset in RAM**, so every read and write is a memory operation (~100 ns of work plus the network round trip). Add simple data structures and a single-threaded event loop with no locking, and you get sub-millisecond operations. **Durability is optional**: periodic snapshots and/or an append-only file let it recover after a restart, possibly losing the last second of writes. The price is that **RAM limits dataset size and cost**. See [Redis](/fundamentals/redis).

> Note: Redis is fast because it's **in memory**, not because it's "NoSQL". A disk-based NoSQL store like Cassandra or MongoDB has disk-like read latency, just like Postgres.

## Which database uses what

| Database | Engine / layout | What it implies |
|---|---|---|
| PostgreSQL, MySQL, Oracle | B+ tree, row store, WAL | Strong reads, range scans, transactions |
| MongoDB (WiredTiger) | B-tree, documents | Fast reads by indexed fields |
| Cassandra, ScyllaDB, HBase | LSM, wide rows by partition | Massive write throughput, queries by partition key |
| RocksDB (embedded) | LSM | Engine inside many distributed systems |
| Redis, Memcached | In-memory hash tables and structures | Sub-ms everything; RAM-bound |
| Elasticsearch (Lucene) | Immutable segments + inverted index | Full-text search, near-real-time ([search](/fundamentals/search-and-inverted-indexes)) |
| Snowflake, BigQuery, ClickHouse | Columnar, compressed | Analytics scans, not point updates |
| Kafka | Append-only segmented log | Sequential writes and reads at huge throughput |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "NoSQL is faster than SQL." | Speed comes from the storage layout and working set in RAM, not the query language. Postgres point reads are sub-millisecond. |
| "The database writes my row to disk on commit." | It writes the **log** on commit. Data pages are flushed later. |
| "LSM trees are better than B-trees." | They're better for write-heavy workloads and worse for read latency. It's a trade-off. |
| "Deletes free space immediately." | In LSM stores they write tombstones. In Postgres they leave dead tuples. Space comes back after compaction or vacuum. |
| "Run analytics on a read replica, it's the same thing." | A row store still reads whole rows. A columnar warehouse can be orders of magnitude faster for scans. |

## Interview questions

### Q: Why are Cassandra writes so fast?
It uses an LSM tree: a write is a sequential append to the commit log plus an insert into an in-memory memtable. No disk seek and no read-before-write. Memtables are later flushed as immutable sorted files and merged by background compaction.

### Q: How does a database guarantee durability without writing every page on commit?
Write-ahead logging: the change is appended to a sequential log and fsynced before the commit is acknowledged. Data pages are updated in memory and flushed later. After a crash, the database replays the log from the last checkpoint.

### Q: B-tree or LSM tree for a workload of 90% reads with many range queries?
B-tree. Reads touch three or four mostly-cached pages, and range scans walk sorted leaves. An LSM tree would add read amplification across several files for little benefit, since writes aren't the bottleneck.

### Q: Why do analytics queries run so much faster in Snowflake than in Postgres?
Columnar storage reads only the columns a query needs, compresses them heavily, skips blocks using min/max metadata, and processes data in vectorised batches on separate compute. Postgres, as a row store, must read entire rows.

### Q: Why does a Postgres table grow even though rows are being deleted?
MVCC: updates and deletes leave dead row versions until VACUUM reclaims them. If autovacuum can't keep up, for example because of long-running transactions holding old snapshots, the table bloats.

### Q: What's a Bloom filter doing inside an LSM tree?
Each SSTable has a compact probabilistic filter that answers "definitely not in this file" or "maybe in this file". Reads skip files that definitely don't contain the key, so a lookup touches only one or two files instead of all of them.

## Interview soundbites

- "Durability comes from the WAL; data pages are flushed lazily. The same log feeds replicas and CDC."
- "This is append-heavy time-series data, so an LSM store like Cassandra fits: every write is sequential."
- "Reads dominate and we need range scans, so a B-tree database like Postgres is the natural fit."
- "Analytics go to a columnar warehouse via CDC, never as scans on the OLTP primary."

## Further reading

- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 3: Storage and Retrieval (the best explanation of this topic).
- Alex Petrov, *Database Internals*: B-trees, LSM trees and storage in depth.
- O'Neil et al., *The Log-Structured Merge-Tree* (1996); Abadi et al., *Column-Stores vs. Row-Stores* (SIGMOD 2008).
- Related: [File organisation & indexing](/fundamentals/file-organization-and-indexing), [Choosing a database](/fundamentals/choosing-a-database), [NoSQL families](/fundamentals/nosql-deep-dive).
