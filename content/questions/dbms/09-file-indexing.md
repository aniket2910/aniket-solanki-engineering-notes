---
title: File organization and indexing
summary: Why an index is fast, how a B+ tree works, clustered and non-clustered indexes, the order of columns in an index, why the database ignores your index, and how to fix a slow query.
---

## What is an index, and why does it make a query fast? {basic}

**In one line:** an index is a separate, sorted structure that stores the column value and the location of the row. So the database can go directly to the row, and does not need to read the full table.

```widget
db-index
```

**Say this:**

"It is like the index at the end of a book. To find a topic, I do not read all the pages. I look in the index, get the page number, and go there.

Without an index, the database reads the complete table. This is a full table scan. For 10 million rows it can be around 100,000 pages. With a B+ tree index, it reads around 4 pages. The important point is how it grows: when the table becomes 100 times bigger, the scan is 100 times slower, but the tree needs only about one more level."

**What is stored, simply:** `value → location of the row`. In PostgreSQL the location is called `ctid`, which is the page number and the position in that page.

**Cross question: "Then why not index every column?"** "Because an index is not free. Every insert must also write to every index. The indexes need disk and memory. And an index with few different values, like a gender column, usually does not help."

## Why do databases use a B+ tree? {intermediate}

Also asked: B-tree or B+ tree? / Why not a binary search tree or a hash table?

**In one line:** a B+ tree is very wide and very short, so a search needs only a few disk reads. All the values are in the leaves, and the leaves are sorted and linked, so range queries are also fast.

| Structure | One value | Range, like `BETWEEN` | Why or why not |
|---|---|---|---|
| **Binary search tree** | About 23 steps for 10 million rows | Yes | Each step can be one disk read. Too tall |
| **Hash index** | Very fast, about 1 step | No | The hash destroys the order. Also no `ORDER BY` |
| **B-tree** | 3 to 4 pages | Yes, but it moves up and down in the tree | Data is in every node, so fewer keys fit in a page |
| **B+ tree** | 3 to 4 pages | Yes, just follow the leaves | Inner nodes have only keys, so they are wider and the tree is shorter |

**Say this:**

"The slow part is not comparing two numbers. It is reading a page from the disk. So the goal is to read as few pages as possible. A binary tree has two children for each node, but a B+ tree node is one full page and has hundreds of children. That is why three or four levels are enough for millions of rows. The top levels are almost always in memory, so in practice there are only one or two real disk reads."

**A detail:** PostgreSQL calls it `btree`, but it keeps the row pointers only in the leaves and the leaves are linked, so it works like a B+ tree.

## Clustered or non-clustered index: what is the difference? {intermediate}

Also asked: Primary and secondary index? / Dense and sparse index?

**In one line:** in a clustered index the table rows themselves are stored in the order of the index, so there can be only one. A non-clustered index is a separate structure that points to the rows, so there can be many.

| | Clustered | Non-clustered |
|---|---|---|
| Leaf has | The complete row | The key and a pointer to the row |
| How many | One for each table | Many |
| Good for | Ranges on that key | Finding by other columns |
| Extra step | No | Yes, go to the table to get the other columns |

**It depends on the database, and saying this shows depth:**

- **MySQL InnoDB:** the table is always clustered on the primary key. A secondary index stores the primary key, so a search by email is two tree searches: first the email index, then the primary key tree. That is why a long primary key makes all the other indexes bigger.
- **PostgreSQL:** there is no clustered index in this meaning. The table is a heap, which means the rows have no fixed order. Every index, also the primary key, points to the heap. The `CLUSTER` command sorts the table one time, but new rows do not keep this order.

**Dense or sparse:** a dense index has an entry for each row. A sparse index has one entry for each page, and it works only if the table is sorted on that key.

**How to avoid the extra step:** a **covering index** has all the columns that the query needs, so the table is not read at all. PostgreSQL calls it an index-only scan.

```sql
CREATE INDEX ON orders (customer_id) INCLUDE (amount);
SELECT amount FROM orders WHERE customer_id = 1;       -- can be answered from the index alone
```

## In an index on (a, b), does the order of columns matter? {intermediate}

Also asked: What is the leftmost prefix rule?

**In one line:** yes. The index is sorted by `a` first, and by `b` only inside each `a`. So it helps queries that filter on `a`, or on `a` and `b`, but normally not on `b` alone.

**Think of a phone book** that is sorted by surname and then by first name. Finding "Rao, Asha" is easy. Finding all "Rao" is easy. Finding all "Asha" means reading the complete book.

For an index on `(customer_id, created_at)`:

| Query | Does the index help? |
|---|---|
| `WHERE customer_id = 1` | Yes |
| `WHERE customer_id = 1 AND created_at > '2026-01-01'` | Yes, very well |
| `WHERE customer_id = 1 ORDER BY created_at DESC LIMIT 20` | Yes, and it does not need to sort |
| `WHERE created_at > '2026-01-01'` | Normally no |

**The rule for choosing the order:** first the columns with `=`, then the column with a range or a sort. After a range column, the next columns cannot narrow the search much.

**Say this:** "I design the index from the query, not from the table. For 'last 20 orders of a customer', I put customer_id first, because it is an equality, and then created_at for the sort. The database goes to that customer, reads 20 entries, and stops."

**An honest update for depth:** PostgreSQL 18 added **skip scan**. It can use an index on `(a, b)` for a filter on only `b`, when `a` has few different values. It helps in some cases, but I would still not design for it.

## Why is the database not using my index? {advanced}

**In one line:** either the query is written in a way that the index cannot be used, or the planner thinks that a full scan is cheaper, and many times it is right.

| Reason | Example | Fix |
|---|---|---|
| **Function on the column** | `WHERE lower(email) = 'a@example.com'` | Index on the expression: `CREATE INDEX ON customers (lower(email))` |
| **Wildcard at the start** | `WHERE name LIKE '%sha'` | A trigram index (`pg_trgm`) or full-text search |
| **Too many rows match** | `status = 'delivered'` is 90% of the table | Nothing, a full scan is really cheaper |
| **Small table** | 200 rows | Nothing, the table is only a few pages |
| **Wrong column order** | The index is `(a, b)`, the filter is on `b` | A new index |
| **Old statistics** | You loaded a lot of data just now | `ANALYZE orders` |
| **Different types** | A text column compared with a number, in MySQL | Use the correct type |

**Say this:**

"People think that a full scan is always bad, but it is not. With an index, for each matching row the database jumps to a page of the table. If 60% of the rows match, that is a lot of random jumps, and reading the table from start to end is faster. The planner compares both costs."

**When only a small part of the rows is interesting, use a partial index:**

```sql
CREATE INDEX ON orders (created_at) WHERE status = 'pending';
```

Only 1% of the orders are pending, so this index is very small, and it stays small.

## A query became slow in production. How do you find and fix it? {advanced}

**In one line:** first find which query is slow, then read its plan with `EXPLAIN (ANALYZE, BUFFERS)`, fix the biggest problem, and measure again.

**Say this:**

"I go step by step. First I confirm which query is slow, from the monitoring tool or from `pg_stat_statements`. I also check what changed: a deployment, more data, or more traffic. Maybe the query is not slow, but it is waiting for a lock.

Then I run EXPLAIN ANALYZE with the same kind of parameters. I look for three things. A sequential scan on a big table that returns few rows, which means an index is missing. A big difference between the estimated rows and the actual rows, which means the statistics are old. And a nested loop that runs thousands of times.

Then I make one change, and measure again."

**Example of reading a plan:**

```
Seq Scan on orders  (cost=0.00..180000.00 rows=20 width=48) (actual time=950.1..951.3 rows=18 loops=1)
  Filter: (customer_id = 42)
  Rows Removed by Filter: 9999982
```

It read 10 million rows and threw away almost all of them to return 18. So it needs an index:

```sql
CREATE INDEX CONCURRENTLY orders_customer_idx ON orders (customer_id, created_at DESC);
```

`CONCURRENTLY` is important in production. Without it, the writes on the table are blocked until the index is ready. With it, the build takes longer, it cannot run inside a transaction, and if it fails you must drop the invalid index and start again.

**Other common reasons, when the index is already fine:**

- **N+1 queries.** One query for 50 orders, and then one more query for each order. Use a join, or `WHERE id = ANY($1)`.
- **Large OFFSET.** `OFFSET 100000` reads 100,000 rows and throws them away. Use keyset pagination: `WHERE id < $last ORDER BY id DESC LIMIT 20`.
- **Too much work for each request.** If a dashboard adds up millions of rows every time, no index will save it. Calculate the totals before, in a summary table.

Go deeper: [Indexing](/fundamentals/file-organization-and-indexing), [Query optimization](/fundamentals/query-optimization).
