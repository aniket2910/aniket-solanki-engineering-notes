---
title: Relational Algebra & SQL Essentials
summary: The algebra behind SQL — select, project, joins, set operations, division — how it maps to queries, join algorithms, and how the optimiser turns SQL into a plan.
category: Storing Data
order: 60
---

## The problem: asking questions without writing traversal code

Before 1970, getting an answer out of a database meant writing a **program**. In hierarchical (IBM IMS) and network (CODASYL) databases you navigated record by record: find this customer, follow the pointer to the first order, loop through the next-order pointers, check each one. The *question* ("which customers ordered product X last month?") and the *access strategy* (which pointers to follow, in what order) were the same code. Change the storage layout and the program broke; ask a new question and someone wrote and tuned a new loop.

Codd's relational model ([ER model & relational schema](/fundamentals/er-model-and-relational-schema)) came with a small, closed set of operations on tables: **relational algebra**. Each operator takes relations in and gives a relation out, so they compose like arithmetic. Two consequences changed the industry:

1. **Declarative queries.** You describe the result; the system decides how to compute it. IBM's System R project turned this into SEQUEL (later SQL) in the mid-1970s, and Oracle shipped the first commercial SQL database in 1979.
2. **Optimisation becomes possible.** Because the operators obey algebraic laws (selections commute with joins, joins are associative), the database can rewrite a query into an equivalent, cheaper one. That rewriting is the job of the [query optimiser](/fundamentals/query-optimization).

## Why it matters for system design

Relational algebra is what the query optimiser manipulates. Knowing it lets you reason about **why a query is slow**, which joins are cheap, and what an index can and cannot help with.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Relation** | A set of tuples over a fixed set of attributes | SQL tables are **bags** (duplicates allowed) unless you use `DISTINCT`, a key, or a set operator |
| **Closure** | Every operator returns a relation, so operators nest | Not the "attribute closure" of normalisation |
| **Selection σ** | Keep rows that satisfy a predicate | Not SQL's `SELECT` keyword, which is projection |
| **Projection π** | Keep some columns | In SQL it does **not** remove duplicates unless you write `DISTINCT` |
| **Join ⋈** | Cartesian product followed by a selection on the join condition | Not necessarily executed that way; that's only the definition |
| **Declarative** | You state the result, not the steps | Not "the order you write clauses in is the order they run" |
| **Three-valued logic** | SQL predicates evaluate to TRUE, FALSE or UNKNOWN (when NULL is involved); `WHERE` keeps only TRUE | Not two-valued: `NULL = NULL` is UNKNOWN, not TRUE |

## Core operators

| Operator | Symbol | SQL | Meaning |
|---|---|---|---|
| Selection | σ | `WHERE` | Keep rows matching a predicate |
| Projection | π | `SELECT col, …` | Keep some columns (set semantics removes duplicates) |
| Rename | ρ | `AS` | Rename relation/attributes |
| Union | ∪ | `UNION` | Rows in either (same schema) |
| Difference | − | `EXCEPT` | Rows in the first but not the second |
| Intersection | ∩ | `INTERSECT` | Rows in both |
| Cartesian product | × | `FROM a, b` | Every pair of rows |
| Join | ⋈ | `JOIN … ON` | Product filtered by a condition |
| Division | ÷ | (NOT EXISTS pattern) | "Entities related to **all** of a set" |

Example: *names of riders who took a trip in Bengaluru*

```
π name ( riders ⋈ σ city='BLR' (trips) )
```
```sql
SELECT DISTINCT r.name
FROM riders r JOIN trips t ON t.rider_id = r.rider_id
WHERE t.city = 'BLR';
```

### The logical order SQL is evaluated in

SQL is written `SELECT … FROM … WHERE …`, but its meaning is defined in this order, which explains many "why can't I use that alias here?" errors:

```
FROM / JOIN  →  WHERE  →  GROUP BY  →  HAVING  →  window functions  →  SELECT  →  DISTINCT  →  ORDER BY  →  LIMIT
```

`WHERE` can't see a `SELECT` alias or an aggregate because those don't exist yet; `HAVING` runs after grouping, so it can. The physical plan is free to run things in a different order, as long as the result is the same.

## Join types

| Join | Returns |
|---|---|
| **Inner** | Matching pairs only |
| **Left outer** | All left rows; nulls where no match (riders with no trips) |
| **Right / full outer** | Symmetric versions |
| **Natural** | Inner join on all same-named columns (avoid in production — fragile) |
| **Semi-join** | Left rows that have a match (`EXISTS`) |
| **Anti-join** | Left rows with no match (`NOT EXISTS`) |
| **Self join** | A table joined with itself (referrals, hierarchies) |

**Division example:** drivers who have served **every** city in a set → "there is no city in the set that the driver hasn't served":

```sql
SELECT d.driver_id FROM drivers d
WHERE NOT EXISTS (
  SELECT 1 FROM target_cities c
  WHERE NOT EXISTS (SELECT 1 FROM trips t WHERE t.driver_id = d.driver_id AND t.city = c.city)
);
```

### The NULL trap in NOT IN

`WHERE rider_id NOT IN (SELECT rider_id FROM blocked)` returns **no rows at all** if `blocked` contains a single NULL. `x NOT IN (1, NULL)` means `x <> 1 AND x <> NULL`, and `x <> NULL` is UNKNOWN, so the whole predicate is never TRUE. `NOT EXISTS` doesn't have this problem, which is why it's the safe way to write an anti-join.

### A filter in ON vs WHERE changes an outer join

```sql
-- All riders, with their Bengaluru trips if any (riders without one keep NULLs)
SELECT r.rider_id, t.trip_id FROM riders r
LEFT JOIN trips t ON t.rider_id = r.rider_id AND t.city = 'BLR';

-- Only riders who have a Bengaluru trip: the WHERE discards the NULL-extended rows,
-- silently turning the LEFT JOIN into an inner join
SELECT r.rider_id, t.trip_id FROM riders r
LEFT JOIN trips t ON t.rider_id = r.rider_id
WHERE t.city = 'BLR';
```

## Aggregation and grouping

`GROUP BY` + aggregates (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`); `HAVING` filters groups. **Window functions** (`ROW_NUMBER() OVER (PARTITION BY city ORDER BY fare DESC)`) compute per-row results over a window without collapsing rows — great for "top N per group".

Note that `COUNT(*)` counts rows while `COUNT(col)` counts non-NULL values, and aggregates other than `COUNT` ignore NULLs, so `AVG(fare)` is the average of trips that *have* a fare.

## How a query is executed

1. **Parse** → syntax tree.
2. **Rewrite** to relational algebra; apply equivalences: **push selections down** (filter early), push projections down, reorder joins.
3. **Cost-based optimisation** using statistics (row counts, value distributions) to choose access paths and join order.
4. **Execute** the physical plan.

Read plans with `EXPLAIN ANALYZE`. Look for sequential scans on big tables, misestimated row counts, and nested loops over large inputs. A full walkthrough is in [query optimisation](/fundamentals/query-optimization).

### Worked example: what pushing a selection down saves

Tables: `riders` = 10 million rows, `trips` = 500 million rows, 2 million of them in Bengaluru.

```
Naive (the definition):         Rewritten (equivalent):
  π name                          π name
   σ city='BLR'                    ⋈ rider_id
    ⋈ rider_id                     /         \
    /        \                  riders     σ city='BLR'
 riders     trips                              trips
```

The naive tree joins 500 million trips with riders, then throws 498 million results away. The rewritten tree filters first, so the join sees 2 million rows: 250 times less work. If `trips` has an index on `(city, rider_id)`, the filter itself becomes an index range scan rather than a full scan. The optimiser applies this rule automatically because σ commutes with ⋈ when the predicate only mentions one side's columns.

### Join algorithms

| Algorithm | Best when | Cost |
|---|---|---|
| **Nested loop** (with index on inner) | One side small, index on the join key | O(n · log m) |
| **Hash join** | Large unsorted inputs, equality joins | O(n + m), needs memory for the hash table |
| **Sort-merge join** | Inputs already sorted / range joins | O(n log n + m log m) |

## Where it sits

The algebra lives inside the database, between the SQL text your service sends and the storage engine ([storage engines](/fundamentals/storage-engines)): *SQL → parser → algebra tree → optimiser → physical plan → executor → B-tree and heap pages*. In a distributed design it reappears at a larger scale: a join across two shards or two services is the same ⋈, but executed by your application or a query engine over the network, which is why shard keys are chosen so the common joins stay local ([database scaling](/fundamentals/database-scaling)).

## When you reach for it

- **Writing a correct query** for "all", "none" or "at least one" questions: division, anti-join and semi-join patterns.
- **Explaining a slow query:** spotting that a filter can't be pushed below a join, or that an outer join was turned into an inner one.
- **Choosing between SQL and a key-value store:** if the product needs ad-hoc joins and aggregates, you want an engine that implements the algebra. If every read is a key lookup, you don't ([choosing a database](/fundamentals/choosing-a-database)).

## Common misconceptions

| Misconception | Reality |
|---|---|
| "SQL runs top to bottom as written." | SQL is declarative. The logical order starts with `FROM`, and the physical plan can reorder joins and filters freely. |
| "`SELECT` is selection." | `SELECT` is projection (π). Selection (σ) is `WHERE`. |
| "SQL tables are sets." | They're bags. Duplicate rows are allowed unless a key or `DISTINCT` prevents them. |
| "`NOT IN` and `NOT EXISTS` are the same." | They differ when the subquery returns NULL: `NOT IN` then returns nothing. |
| "Joins are slow, avoid them." | Joins on indexed keys within one database are cheap. Cross-shard and cross-service joins are the expensive kind. |
| "`COUNT(col)` counts rows." | It counts non-NULL values of `col`. `COUNT(*)` counts rows. |

## Interview questions

### Q: What does "push selections down" mean and why does it help?
Apply `WHERE` filters as early as possible — before joins — so later operators process fewer rows. Optimisers do this automatically when predicates allow.

### Q: Why, from first principles, can a database optimise SQL but not a hand-written loop over records?
Because relational algebra operators obey known equivalences (selections commute with joins, joins are associative and commutative), the optimiser can generate many plans that are *provably* equivalent and pick the cheapest by cost. A navigational program fixes the access order in code, so the system has no freedom to change it.

### Q: LEFT JOIN vs NOT EXISTS for "riders with no trips"?
Both express an anti-join; `NOT EXISTS` states the intent directly and avoids subtle `NULL` issues with `NOT IN`. Modern optimisers usually produce the same plan.

### Q: Why might a query with an index still do a full scan?
The predicate isn't selective (returns a large fraction of the table), it wraps the column in a function, types mismatch, or statistics are stale. The optimiser chooses a scan when it estimates that's cheaper.

### Q: How do you get the top 3 trips per city by fare?
A window function: `ROW_NUMBER() OVER (PARTITION BY city ORDER BY fare DESC)` in a subquery, then filter `rn <= 3`.

### Q: Walk me through what happens when Postgres receives a join query.
The parser builds a syntax tree, the rewriter expands views and turns it into an algebra tree, and the planner enumerates join orders and access paths (index scan vs sequential scan; nested loop, hash or merge join), estimating each plan's cost from table statistics. The cheapest plan is executed as a tree of operators that pull rows from their children, and `EXPLAIN ANALYZE` shows that tree with estimated versus actual rows.

### Q: How do you find drivers who have served every city in a list?
That's relational division. In SQL, write it as a double `NOT EXISTS` ("there is no target city this driver hasn't served"), or group trips by driver, count distinct target cities, and keep drivers whose count equals the list size.

### Q: Why did adding `WHERE t.status = 'DONE'` to a LEFT JOIN lose rows?
For unmatched left rows, `t.status` is NULL, so the predicate is UNKNOWN and `WHERE` discards them, which turns the outer join into an inner join. Move the condition into the `ON` clause to keep unmatched left rows.

## Interview soundbites

- "I'd check EXPLAIN ANALYZE before adding hardware — usually it's a missing index or a bad join order."
- "Joins are cheap inside one shard and expensive across shards; that shapes my shard key."
- "SQL says *what*, the planner decides *how* — that separation is the whole point of the relational model."
- "I write anti-joins with NOT EXISTS, because NOT IN silently returns nothing if the subquery has a NULL."

## Further reading

- E. F. Codd, *A Relational Model of Data for Large Shared Data Banks* (1970).
- Chamberlin & Boyce, *SEQUEL: A Structured English Query Language* (1974), and Selinger et al., *Access Path Selection in a Relational Database Management System* (1979): the System R optimiser.
- Silberschatz, Korth & Sudarshan, *Database System Concepts*: relational algebra, SQL, and query processing chapters.
- Ramakrishnan & Gehrke, *Database Management Systems*: relational algebra and calculus, evaluation of relational operators.
- Markus Winand, *SQL Performance Explained* / *Use The Index, Luke*: how SQL maps to index access.
- PostgreSQL documentation: "Queries" and "Using EXPLAIN".
- Related: [Normalisation](/fundamentals/normalization), [Query optimisation](/fundamentals/query-optimization), [File organisation & indexing](/fundamentals/file-organization-and-indexing).
