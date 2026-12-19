---
title: File Organisation & Indexing
summary: How rows live on disk (heap, sorted, hashed files), why B+ trees dominate, clustered vs secondary indexes, composite and covering indexes, LSM trees — and how to choose indexes for real queries.
category: Storing Data
order: 63
---

## The problem: finding one row among millions

Without an index, the only way to answer `WHERE phone = '98…'` is to read **every page** of the table and check every row. Take a `riders` table with 10 million rows and about 100 rows per 8 KB page:

```
full scan:     10,000,000 rows ÷ 100 rows/page = 100,000 pages read to return 1 row
B-tree lookup: ~3–4 index pages + 1 table page = ~5 pages
```

That's roughly 20,000 times less I/O for the same answer. The idea is older than databases: a book's index lets you jump to page 312 instead of reading the whole book. In databases it took shape in the late 1960s and early 1970s, culminating in Bayer and McCreight's **B-tree** (1972), designed specifically for storage where reading a block is expensive and reading a byte within it is cheap.

The catch, which most of this topic is about: an index is a **second copy** of some of your data, sorted differently. Every write must update every copy. Choosing indexes is choosing which reads to make cheap and which writes to make more expensive.

## Why storage layout matters

Disks and SSDs read in **pages** (typically 4–16 KB). Query speed is mostly "how many pages did we touch?". Indexes exist to touch fewer pages. How pages, the buffer pool and the WAL work underneath is covered in [how databases store data](/fundamentals/storage-engines).

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Index** | A separate, sorted (or hashed) structure mapping key values to row locations | Not the table. The table can exist without it; the index is derived data. |
| **Selectivity** | Fraction of rows a predicate returns (lower = more selective) | Not cardinality, though related: a column with few distinct values usually has poor selectivity. |
| **Clustered index** | The table rows themselves are stored in index order | Not just "the primary key index". Postgres has a PK index but no clustered storage. |
| **Covering index** | Contains every column a query needs, so the table isn't visited | Not a special index type. Any index can cover a particular query. |
| **Index-only scan** | A plan that answers from the index without reading table rows | In Postgres, not guaranteed: it still checks the table for pages not marked all-visible by vacuum. |

## File organisations

| Organisation | How rows are stored | Good for | Bad for |
|---|---|---|---|
| **Heap** | In insertion order, anywhere there's space | Fast inserts, full scans | Lookups without an index |
| **Sorted (sequential)** | Ordered by a key | Range scans on that key | Inserts (must keep order) |
| **Hashed** | Bucket chosen by hash(key) | Exact-match lookups | Range queries |
| **Clustered (index-organised)** | Table stored *inside* the primary-key B+ tree | PK lookups and range scans | Random PK inserts (page splits) |

PostgreSQL tables are heaps with separate indexes; MySQL InnoDB tables are clustered on the primary key.

### Why that difference matters

| | PostgreSQL (heap) | MySQL InnoDB (clustered) |
|---|---|---|
| Secondary index stores | Physical row location (TID) | The row's **primary key** |
| Secondary lookup | Index → heap page | Index → PK → walk the clustered tree again |
| Range scan on PK | Rows can be anywhere in the heap | Rows are physically adjacent: very fast |
| Wide or random PK | Affects only the PK index | Copied into **every** secondary index; random PKs (UUID v4) split pages all over the clustered table |
| Keeping physical order | `CLUSTER` reorders once; new rows aren't kept in order | Always in PK order |

## Index types

| Index | Structure | Supports |
|---|---|---|
| **B+ tree** (default) | Balanced tree; all values in leaves, leaves linked | Equality, ranges, `ORDER BY`, prefix `LIKE 'ab%'` |
| **Hash** | Hash table | Equality only |
| **Bitmap** | Bit per row per value | Low-cardinality columns in analytics |
| **GIN / inverted** | Value → list of rows | Full-text, arrays, JSONB |
| **GiST / R-tree** | Bounding boxes | Geospatial, ranges |
| **BRIN** | Min/max per block range | Huge, naturally ordered tables (time series) |

PostgreSQL ships B-tree, Hash, GiST, SP-GiST, GIN and BRIN. It doesn't store bitmap indexes, but builds **bitmaps on the fly** (a "bitmap index scan") to combine several indexes in one query. Full-text and inverted indexes are covered in [search & inverted indexes](/fundamentals/search-and-inverted-indexes); spatial ones in [geospatial indexing](/fundamentals/geospatial-indexing).

### Why B+ trees win

- **High fan-out** (hundreds of keys per node) → a billion rows is only ~3–4 levels deep → 3–4 page reads.
- Leaves are linked → range scans walk sideways without going back up.
- Self-balancing on insert/delete.

How B-trees compare with write-optimised LSM trees (page splits, write and read amplification, compaction) is covered in [storage engines](/fundamentals/storage-engines); this page focuses on *which* indexes to build.

## Primary, clustered, secondary

- **Primary index:** on the primary key.
- **Clustered index:** determines the physical order of rows — only one per table.
- **Secondary (non-clustered) index:** separate structure pointing to rows (by TID in Postgres, by PK in InnoDB → a second lookup).
- **Dense** index: an entry per row. **Sparse:** an entry per page (needs sorted data).

## Composite and covering indexes

**Composite index `(city_id, status, requested_at)`:**
- Usable for `city_id = ?`, `city_id = ? AND status = ?`, and those plus a range/sort on `requested_at` — the **leftmost-prefix rule**.
- *Not* usable for `status = ?` alone.
- Order columns: **equality filters first, then range/sort**.

**Covering index:** contains every column the query needs (`INCLUDE (fare)`), so the database answers from the index alone — an *index-only scan*.

### Worked example: why column order matters

Query: *the 20 most recent matching trips in city 5.*

```sql
SELECT trip_id, fare FROM trips
WHERE city_id = 5 AND status = 'MATCHING'
ORDER BY requested_at DESC
LIMIT 20;
```

Index `(city_id, status, requested_at)` sorts entries like this:

```
(4, COMPLETED, …) …
(5, COMPLETED, 09:02) (5, COMPLETED, 09:05) …
(5, MATCHING,  09:01) (5, MATCHING,  09:03) (5, MATCHING,  09:07)   ← one contiguous run,
(5, MATCHING,  09:08) …                                              already sorted by time
(6, …)
```

The database seeks to the end of the `(5, MATCHING)` run, walks backwards 20 entries, and stops: no sort, no scanning of other cities. With `INCLUDE (fare)` and `trip_id` as the key, it never touches the table.

Put the range column first, `(requested_at, city_id, status)`, and the matching rows are **scattered** across the whole time range. The database has to walk through every city's trips in time order and filter, which can mean reading most of the index.

## More index shapes in PostgreSQL

| Shape | Example | Use when |
|---|---|---|
| **Partial index** | `CREATE INDEX ON jobs (run_at) WHERE status = 'queued'` | Queries only ever target a small subset; the index stays tiny |
| **Expression index** | `CREATE INDEX ON users (lower(email))` | Queries filter on a computed value |
| **Unique index** | `CREATE UNIQUE INDEX ON users (lower(email))` | Enforcing a rule, not just speeding up reads |
| **GIN** | `CREATE INDEX ON products USING gin (tags)` | "Contains" queries on arrays or JSONB |
| **BRIN** | `CREATE INDEX ON events USING brin (created_at)` | Append-only tables where physical order tracks the column; tiny but coarse |

Build indexes on live tables with `CREATE INDEX CONCURRENTLY`. A plain `CREATE INDEX` blocks writes to the table until it finishes.

## Where it sits

Indexes live inside the database next to the table and are maintained in the same transaction as the write that changes the row. They are the first tool for read latency, before a cache: a well-indexed query that takes 1 ms often needs no [cache](/fundamentals/caching) at all. Outside the database, the same idea reappears as search indexes, geospatial indexes and per-query tables in NoSQL stores, all of which are derived copies kept in sync with a source of truth.

## When you reach for an index

- A frequent query filters or sorts on a column and `EXPLAIN` shows a sequential scan reading far more rows than it returns.
- A foreign key is used in joins or in `ON DELETE` checks (Postgres doesn't index referencing columns automatically).
- A uniqueness rule must hold under concurrency.

When **not**:

- The table is small (a few thousand rows fit in a handful of pages; a scan is as fast).
- The predicate matches a large fraction of rows (`WHERE country = 'IN'` on an Indian app). Random index lookups for 40% of the table cost more than one sequential scan.
- The table is write-heavy and the query is rare or can run on a replica or warehouse.

## When indexes hurt

| Cost | Why it happens |
|---|---|
| **Slower writes** | Every insert, and most updates, must add entries to every index; entries for deleted rows must be cleaned up later. Ten indexes ≈ ten extra B-tree modifications per inserted row. |
| **Lost HOT updates** (Postgres) | An update that changes no indexed column can stay on the same page without touching indexes (a heap-only tuple). Index a frequently updated column and every update must write new index entries. |
| **Memory pressure** | Indexes compete with table pages for the buffer cache. Unused indexes push useful pages out. |
| **Index bloat** | Dead entries accumulate on high-churn tables until vacuum or `REINDEX` cleans them. |
| **Planner confusion** | Many overlapping indexes give the planner more ways to pick a bad plan when statistics are off. |
| **Random I/O at low selectivity** | Fetching many rows through an index means many random table-page reads. |

Find unused indexes with `pg_stat_user_indexes` (`idx_scan = 0` over a representative period) and drop them. Check replicas too, since queries there count separately.

## The cost of indexes

Every index:
- slows **every write** (insert/update/delete must update it),
- uses storage and memory,
- can be ignored by the optimiser if not selective.

Index for your **top queries**, measure with `EXPLAIN ANALYZE` ([query optimisation](/fundamentals/query-optimization)), and drop unused indexes.

## LSM trees (write-optimised storage)

Cassandra, RocksDB, ScyllaDB and HBase don't update a B-tree in place. They append writes to an in-memory memtable, flush it as immutable sorted files, and merge those files in the background, using Bloom filters to skip files on reads. That makes writes very cheap and reads somewhat more expensive. The mechanism and the amplification trade-offs are explained in [storage engines](/fundamentals/storage-engines). For index design the practical consequence is: in those stores you rarely add secondary indexes; you design a table per query, keyed by what you look up ([NoSQL families](/fundamentals/nosql-deep-dive)).

## Hashing details (for completeness)

- **Static hashing:** fixed buckets; overflow chains grow.
- **Extendible hashing:** a directory that doubles; only the overflowing bucket splits.
- **Linear hashing:** buckets split one at a time in round-robin order.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "More indexes make the database faster." | They make some reads faster and every write slower, and they compete for memory. |
| "If an index exists, the query will use it." | The planner uses it only when it estimates that's cheaper. Low selectivity, functions on the column or type mismatches all lead to a scan. |
| "An index on each column covers multi-column queries." | Postgres can combine them with bitmap scans, but a composite index in the right order is usually much better and can provide sort order. |
| "Indexing a boolean or status column is pointless." | A full index often is, but a **partial** index on the rare value (`WHERE status = 'queued'`) is small and very effective. |
| "`CLUSTER` keeps a Postgres table sorted." | It reorders once. New and updated rows go wherever there's space. |
| "Index-only scans never touch the table." | In Postgres they skip only pages vacuum has marked all-visible; on a busy, poorly vacuumed table they may visit the heap a lot. |

## Interview questions

### Q: Why, from first principles, does an index speed up reads but slow down writes?
An index is a second copy of some columns kept in sorted order, so a lookup can binary-search a few pages instead of scanning all of them. Keeping that copy correct means every insert, delete and key update must also find and modify the right place in every index, inside the same transaction. You're moving cost from reads to writes, which pays off only for queries that run often.

### Q: Why is a B+ tree preferred over a binary search tree on disk?
A BST has fan-out 2, so it's ~30 levels deep for a billion rows — 30 random page reads. A B+ tree packs hundreds of keys per page, giving 3–4 levels, and its linked leaves make range scans sequential.

### Q: You have an index on (a, b). Which queries use it?
`a = ?`, `a = ? AND b = ?`, `a = ? AND b > ?`, and `a = ? ORDER BY b`. Not `b = ?` alone (leftmost prefix), unless the database supports skip scans.

### Q: Walk me through designing an index for "a rider's last 20 trips".
The query filters by `rider_id` and sorts by `requested_at DESC` with `LIMIT 20`. An index on `(rider_id, requested_at DESC)` puts each rider's trips in one contiguous, time-sorted run, so the database seeks to it and reads 20 entries with no sort. Add `INCLUDE` columns for the fields the screen shows to make it an index-only scan.

### Q: When would you not add an index?
When the table is write-heavy and the query is rare, when the column has very low selectivity (e.g. a boolean), or when the table is small enough to scan.

### Q: Why can a UUID v4 primary key hurt performance?
Random keys insert into random leaf pages, so the working set of the index is the whole index rather than its right edge, and pages split constantly. In InnoDB it's worse because the table itself is ordered by the PK and every secondary index stores the 16-byte key. Time-ordered IDs such as UUID v7 or Snowflake IDs keep inserts local.

### Q: When does a partial index make sense?
When queries target a small, well-defined subset of rows: queued jobs, active sessions, unpaid invoices. The index contains only those rows, so it's small, stays in memory and is cheap to maintain, and it shrinks as rows leave the subset.

### Q: Why do Cassandra writes stay fast at huge volumes?
Writes are appends to a commit log and a memtable — no random disk I/O. The cost moves to reads (merging several files) and background compaction.

## Interview soundbites

- "Equality columns first, then the range column — that's how I order a composite index."
- "A covering index turns this into an index-only scan."
- "Write-heavy and append-only? That's an LSM-tree store's sweet spot."
- "Every index is a tax on writes, so each one has to name the query it serves."
- "A partial index on the queued rows stays tiny no matter how big the table grows."

## Further reading

- Bayer & McCreight, *Organization and Maintenance of Large Ordered Indexes* (1972): the B-tree paper.
- Markus Winand, *SQL Performance Explained* and the site *Use The Index, Luke*: the best practical guide to index design.
- Silberschatz, Korth & Sudarshan, *Database System Concepts*: indexing and hashing chapter.
- Ramakrishnan & Gehrke, *Database Management Systems*: file organisations and tree-structured indexing.
- Alex Petrov, *Database Internals*: B-tree variants in depth.
- PostgreSQL documentation: "Indexes" (types, multicolumn, partial, index-only scans).
- Related: [Storage engines](/fundamentals/storage-engines), [Query optimisation](/fundamentals/query-optimization).
