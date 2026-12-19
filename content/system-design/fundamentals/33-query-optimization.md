---
title: Query Optimisation in PostgreSQL
summary: A repeatable method for slow queries — measure, read EXPLAIN ANALYZE, fix with the right index, rewrite or precompute — plus N+1, pagination, connection pooling, pre-aggregation, partitioning and vacuum.
category: Storing Data
order: 64
---

## The problem: one query, thousands of possible plans

SQL says **what** you want, not **how** to get it ([relational algebra & SQL](/fundamentals/relational-algebra-and-sql)). That's what makes it powerful, and it creates a hard problem for the database. A query joining five tables can be run with the tables in any of 120 orders, each join done by one of three algorithms, and each table read by a full scan or one of several indexes. Many of those plans give the same answer in milliseconds; others take hours.

Early relational systems chose plans with fixed rules ("always use an index if there is one"). Rules break as soon as data is lopsided: an index on `country` is great for a rare country and terrible for the common one. In 1979 Patricia Selinger and colleagues described the **cost-based optimiser** for IBM's System R: estimate how many rows each step produces using **statistics** about the data, assign each candidate plan a cost, and pick the cheapest. Almost every relational optimiser today, PostgreSQL's included, descends from that design.

So a slow query has two possible causes: the **best** plan is slow (you need an index, a rewrite or precomputation), or the planner **picked a bad plan** because its estimates were wrong. Reading `EXPLAIN ANALYZE` tells you which.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Plan** | A tree of physical operators (scans, joins, sorts) that produces the result | Not the SQL text. Two queries with different text can share a plan. |
| **Cost** | The planner's estimate in arbitrary units (by default, reading one page sequentially = 1.0) | Not milliseconds. Only useful for comparing plans for the same query. |
| **Cardinality estimate** | Predicted number of rows out of each operator | Not the actual count. `EXPLAIN ANALYZE` shows both. |
| **Statistics** | Per-column samples collected by `ANALYZE`: null fraction, distinct values, most common values, histogram, physical correlation | Not live. They're as fresh as the last analyze. |
| **Selectivity** | Fraction of rows a predicate keeps | Not the same for every value: `status = 'refunded'` and `status = 'paid'` differ wildly. |

## The method (say this in the interview)

1. **Measure first** — find the actual slow queries (`pg_stat_statements`, APM like New Relic, slow-query log). Optimise by total time (calls × mean), not by gut.
2. **Read the plan** — `EXPLAIN (ANALYZE, BUFFERS)`.
3. **Fix the cheapest thing** — index, rewrite, fewer round trips.
4. **Move work off the request path** — precompute, cache.
5. **Only then** scale hardware.

## Where it sits

The planner runs inside the database on every query, between parsing and execution. The fixes, though, are spread across the stack: indexes and statistics in the database, query shape and round trips in the service's data-access code, pooling between service and database, and caches or precomputed tables on the read path ([caching](/fundamentals/caching)).

## EXPLAIN ANALYZE, walked through

The query: *a customer's 20 most recent paid orders*, on an `orders` table with about 5 million rows.

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, total FROM orders
WHERE customer_id = 4821 AND status = 'PAID'
ORDER BY created_at DESC
LIMIT 20;
```

Illustrative output (simplified; a real plan for this size may also show parallel workers):

```
Limit  (cost=… rows=20) (actual time=812.4..812.4 rows=20 loops=1)
  ->  Sort  (cost=… rows=48) (actual time=812.4..812.4 rows=20 loops=1)
        Sort Key: created_at DESC
        Sort Method: top-N heapsort  Memory: 26kB
        ->  Seq Scan on orders  (cost=… rows=48) (actual time=0.03..811.9 rows=312 loops=1)
              Filter: ((customer_id = 4821) AND (status = 'PAID'))
              Rows Removed by Filter: 4999688
              Buffers: shared hit=2100 read=61000
Execution Time: 812.6 ms
```

How to read it:

1. **Read inside out.** The most indented node runs first and feeds its parent. Here: scan, then sort, then limit.
2. **`rows=48` vs `actual … rows=312`.** Estimate vs reality. Off by 6×, which is mild. Off by 1,000× is how bad join choices happen.
3. **`Rows Removed by Filter: 4999688`.** The scan read 5 million rows to keep 312. That's the problem.
4. **`Buffers: read=61000`.** Pages that weren't in Postgres's cache. Lots of reads means lots of I/O.
5. **`actual time=a..b`** is milliseconds to the first row and to the last row, **per loop**. Multiply by `loops` for nodes inside a nested loop.

The fix is an index that matches equality columns first, then the sort:

```sql
CREATE INDEX CONCURRENTLY orders_cust_status_created_idx
  ON orders (customer_id, status, created_at DESC);
```

```
Limit  (actual time=0.05..0.12 rows=20 loops=1)
  ->  Index Scan using orders_cust_status_created_idx on orders  (actual time=0.04..0.11 rows=20 loops=1)
        Index Cond: ((customer_id = 4821) AND (status = 'PAID'))
        Buffers: shared hit=24
Execution Time: 0.15 ms
```

The sort node is gone because the index already returns rows in `created_at DESC` order, and the scan stops after 20 rows. Same query, thousands of times faster, and the hardware didn't change. Why column order matters is explained in [file organisation & indexing](/fundamentals/file-organization-and-indexing).

> `EXPLAIN ANALYZE` **runs** the statement. For an `UPDATE` or `DELETE`, wrap it in `BEGIN; … ROLLBACK;`.

## Reading EXPLAIN ANALYZE

| Look for | Means | Typical fix |
|---|---|---|
| `Seq Scan` on a big table with a selective filter | No usable index | Add an index matching the predicate |
| Estimated rows ≫ or ≪ actual rows | Stale/insufficient statistics | `ANALYZE`, extended statistics |
| `Nested Loop` over many rows | Bad join order or missing index on the join key | Index the FK; let the planner pick hash join |
| `Sort` spilling to disk | Not enough `work_mem` or no index for ORDER BY | Index supporting the sort; LIMIT early |
| High `Buffers: read` | Data not in cache, too many pages | Covering index, narrower rows |
| `Rows Removed by Filter` huge | Reading far more than returned | Better index / partial index |

## Planner statistics

`ANALYZE` (run automatically by autovacuum) samples each table and stores, per column, what you can see in the `pg_stats` view:

| Statistic | Used for |
|---|---|
| `null_frac` | How many rows `IS NULL` matches |
| `n_distinct` | Selectivity of equality on a value not in the common list |
| `most_common_vals` / `most_common_freqs` | Exact selectivity for frequent values (`status = 'PAID'` → 70%) |
| `histogram_bounds` | Selectivity of ranges (`created_at > …`) |
| `correlation` | How closely physical row order follows the column; affects index scan cost |

Where estimates go wrong:

- **Stale statistics** after a bulk load or a big delete, before autovacuum's analyze catches up. Run `ANALYZE table` after large data changes.
- **Correlated columns.** The planner assumes predicates are independent, so `city = 'Bengaluru' AND state = 'Karnataka'` is estimated as the product of two selectivities, far too low. `CREATE STATISTICS … (dependencies) ON city, state FROM addresses` teaches it the relationship.
- **Skewed values** beyond the most-common list. Raise the column's statistics target (`ALTER TABLE … ALTER COLUMN … SET STATISTICS 1000`) so more values are tracked.
- **Functions and expressions** the planner can't see into get default guesses; an expression index also gathers statistics on the expression.
- **Cost settings that don't match the hardware.** The default `random_page_cost` of 4 assumes random reads cost four times sequential ones, a spinning-disk assumption. Lowering it on SSDs is common practice so the planner doesn't avoid useful index scans.

## Join algorithms

| Algorithm | How | Planner picks it when | Danger |
|---|---|---|---|
| **Nested loop** | For each outer row, look up matches in the inner (ideally via an index) | Outer side is small and inner has an index on the join key | If the outer estimate is 10 rows but reality is 1 million, it does a million index lookups |
| **Hash join** | Build a hash table on the smaller input, stream the larger one through it | Equality joins on large, unsorted inputs | Hash table larger than `work_mem` spills to disk in batches |
| **Merge join** | Walk two inputs sorted on the join key in step | Both sides already sorted (from indexes) or sorting is cheap | Paying for big sorts when inputs aren't sorted |

Most "the query suddenly got slow" stories end here: a cardinality misestimate makes the planner choose a nested loop over what it thought was a tiny input. Fix the estimate first, rather than forcing a plan.

## Indexing techniques

- **B-tree** for equality/range/sort; **composite** with equality columns first, then range/sort.
- **Covering index** (`INCLUDE`) → index-only scans.
- **Partial index** — index only the rows you query: `CREATE INDEX ON jobs (created_at) WHERE processed = false;` stays tiny and shrinks as work drains.
- **Expression index** — `ON users (lower(email))` when queries use the expression.
- **GIN** for JSONB/arrays/full-text; **BRIN** for huge time-ordered tables.
- Every index slows writes — drop unused ones (`pg_stat_user_indexes`).

## Query rewrites

- Select only needed columns; avoid `SELECT *` on wide rows.
- **Don't wrap indexed columns in functions** (`WHERE date(created_at) = …` → use a range).
- Replace `NOT IN (subquery)` with `NOT EXISTS`.
- Use `UNION ALL` when duplicates are impossible.
- Window functions for top-N-per-group instead of correlated subqueries.
- Batch writes (`INSERT … VALUES (…), (…)`, `COPY`) instead of row-by-row.

## Application-level problems

| Problem | Fix |
|---|---|
| **N+1 queries** (one query per row from an ORM loop) | Eager-load / join, or batch with `WHERE id = ANY($1)` (DataLoader pattern) |
| **Deep OFFSET pagination** | **Keyset pagination**: `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20` |
| **Too many connections** (Node pods × pool size) | Connection pooling — app pool + **PgBouncer** / RDS Proxy; size pools to the DB's capacity |
| **Long transactions** | Hold locks and block vacuum; keep transactions short |
| **Heavy aggregation per request** | **Pre-aggregate on a schedule** into a summary table, or a materialized view refreshed `CONCURRENTLY`; serve reads from it |
| **Hot repeated reads** | Cache (Redis) with TTL + invalidation |

### N+1, with numbers

An order-list page loads 50 orders, then the ORM fetches each order's customer lazily:

```
SELECT * FROM orders WHERE … LIMIT 50;          -- 1 query
SELECT * FROM customers WHERE id = 17;          -- 50 queries, one per order
SELECT * FROM customers WHERE id = 23;
…
```

Each query is fast, maybe 0.2 ms in the database. But each is also a network round trip, say 1 ms between service and database. That's 51 round trips ≈ 51 ms of mostly waiting, and it grows linearly with page size. Two queries (`… WHERE id = ANY($1)` with the 50 IDs) or one join take about 2 ms. N+1 rarely shows up as a slow query in the database; it shows up as a slow **endpoint** with many fast queries, so look at query counts per request in your APM.

### Pagination, with numbers

`OFFSET 100000 LIMIT 20` makes the database produce 100,020 rows and throw away the first 100,000. Page 5,000 costs 5,000 times more than page 1, and if rows are inserted while a user pages, they see duplicates or miss items. Keyset (cursor) pagination remembers the last row's sort key and seeks straight to it through the index, so every page costs the same. The trade-off: no "jump to page 400", only next and previous, which is what infinite scroll needs anyway ([API design](/fundamentals/api-design)).

## Materialized view vs pre-aggregated table

| | Materialized view | Scheduled pre-aggregated table |
|---|---|---|
| Definition | One SQL query stored as a view | Your job computes and writes rows |
| Refresh | `REFRESH MATERIALIZED VIEW` — full recompute (CONCURRENTLY needs a unique index, still recomputes everything) | Incremental or full, fully controlled; can process only changed rows |
| Indexing | Can index it | Shape columns/indexes exactly for the reader |
| Failure handling | All-or-nothing refresh | Per-record retries, monitoring, alerts |
| Freshness | As of last refresh | As of last job run |

Both trade **freshness for read latency**. Pick by how stale users can tolerate the data. Example: a merchant dashboard showing "revenue per day for 90 days" over a billion order rows. Computing it per request scans millions of rows each time. A job that rolls up each finished day into `daily_revenue(merchant_id, day, total)` once makes the dashboard read 90 rows. Only "today" needs live computation, over a small range.

## Maintenance and scale

- **VACUUM / autovacuum** clean dead row versions from MVCC updates; tune for high-churn tables; watch bloat. See [concurrency control](/fundamentals/concurrency-control).
- **Partitioning** (by time or tenant) for very large tables: partition pruning, cheap deletion of old partitions.
- **Read replicas** for heavy read/reporting queries ([replication](/fundamentals/replication), [database scaling](/fundamentals/database-scaling)).

## Common misconceptions

| Misconception | Reality |
|---|---|
| "`EXPLAIN ANALYZE` is read-only." | It executes the statement. An `UPDATE` really updates unless you roll back. |
| "Plan cost is in milliseconds." | Cost is in abstract units, useful only to compare plans for the same query. |
| "A sequential scan is always bad." | For small tables or queries returning a large fraction of rows, it's the cheapest plan. |
| "If it's slow, add a cache." | A cache hides a slow query on hits and still runs it on every miss. Fix the query first. |
| "`COUNT(*)` is instant in Postgres." | Under MVCC each transaction may see a different count, so it must scan a table or index. Use estimates or counters when exact isn't needed. |
| "Forcing the plan is the fix." | Wrong estimates are usually the root cause. Fix statistics and the planner picks well across all queries, not just one. |

## Interview questions

### Q: Why, from first principles, does a database need a cost-based planner?
SQL is declarative, so the same query can be executed by many plans whose speed differs by orders of magnitude, and which one is best depends on data sizes and distributions that change over time. Fixed rules can't capture that. A cost-based planner estimates rows using statistics and picks the cheapest plan, which is also why stale or misleading statistics are the most common cause of sudden slowdowns.

### Q: A query that used to take 50 ms now takes 5 s. Walk me through it.
Confirm with metrics which query and when it changed, run EXPLAIN ANALYZE, compare estimated vs actual rows (stale stats after a data change?), check whether the index is still used, check locks and bloat, then fix the cause — analyze, index, rewrite — and verify with the plan again.

### Q: How do you read an EXPLAIN ANALYZE plan?
Read from the innermost node outwards. For each node compare estimated rows with actual rows, check how many rows were removed by filters, multiply times by loops, and look at buffer reads for I/O. The node with the most actual time, or the first big estimate error, is where to start.

### Q: Why is OFFSET slow and what's better?
The database must read and discard all skipped rows, so page 10,000 is slow and results shift when rows are inserted. Keyset pagination seeks directly to the position using an index and is stable.

### Q: How do you fix N+1 queries?
Load related rows in one query — a join or `WHERE id = ANY(...)` batch — instead of one query per parent row. ORMs offer eager loading; DataLoader batches per request.

### Q: When would you use a partial index?
When queries only ever target a small subset of rows — unprocessed jobs, active users, open orders. The index is smaller, cheaper to maintain, and stays in memory.

### Q: Why does connection pooling matter with Node and Postgres?
Each Postgres connection is a backend process with real memory. Many pods each opening many connections can exhaust the server. Pools reuse connections; PgBouncer multiplexes many clients onto few server connections.

### Q: Materialized view or a pre-aggregated table?
A materialized view is simple when a full refresh is cheap enough. A purpose-built table refreshed by a job gives incremental updates, exact indexes, and per-record failure handling — better when the refresh itself is heavy or needs to be monitored.

## Interview soundbites

- "Measure, read the plan, fix the cheapest thing, move work off the request path, and only then add hardware."
- "A partial index on unprocessed rows stays tiny and shrinks as the backlog drains."
- "Pre-aggregation trades freshness for latency — fine for a dashboard, wrong for a balance."
- "When estimated and actual rows disagree by orders of magnitude, I fix statistics before I touch the query."
- "N+1 hides as many fast queries, so I look at query count per request, not just slow queries."

## Further reading

- Selinger et al., *Access Path Selection in a Relational Database Management System* (SIGMOD 1979): the System R optimiser.
- Markus Winand, *SQL Performance Explained* and the site *Use The Index, Luke*.
- PostgreSQL documentation: "Using EXPLAIN", "Statistics Used by the Planner" and "Planner Cost Constants".
- Silberschatz, Korth & Sudarshan, *Database System Concepts*: query processing and query optimisation chapters.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 3 (indexes) and ch. 10–11 (derived data, precomputation).
- Related: [Relational algebra & SQL](/fundamentals/relational-algebra-and-sql), [File organisation & indexing](/fundamentals/file-organization-and-indexing), [Caching](/fundamentals/caching).
