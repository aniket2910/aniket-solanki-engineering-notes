---
title: Advanced SQL, data manipulation and aggregation
summary: Upserts, aggregates and their traps, window functions, the second highest and top N questions, removing duplicates, recursive queries, and views.
---

## How do you insert a row, or update it if it already exists? {intermediate}

Also asked: What is an upsert?

**In one line:** an upsert is one atomic statement that inserts a row, or updates it when the key already exists. In PostgreSQL it is `INSERT ... ON CONFLICT`.

```sql
INSERT INTO daily_sales (restaurant_id, day, total)
VALUES (1, '2026-01-05', 900)
ON CONFLICT (restaurant_id, day)
DO UPDATE SET total = EXCLUDED.total      -- EXCLUDED is the row that you tried to insert
RETURNING *;
```

**Say this:** "If I check with a SELECT first and then insert, two requests can both see 'not found' and both insert. An upsert does it in one step. It needs a unique constraint on the conflict columns. It is also very useful in batch jobs. If the job runs again, the same rows are updated to the same values, so there are no duplicates. This is idempotent."

**Two details that get asked:**

- **`total = EXCLUDED.total` or `total = daily_sales.total + EXCLUDED.total`?** The first is safe to run again. The second adds the amount again on every retry.
- **"What if the same key comes two times in one INSERT?"** PostgreSQL gives an error, because one statement cannot update the same row two times. Remove the duplicates before the insert.

**`RETURNING`** gives back the inserted, updated or deleted rows, so you do not need a second query to get the new id.

**A trap:** `UPDATE` and `DELETE` without `WHERE` change the complete table. In production, run them inside a transaction, check the number of rows, and then commit.

## How do aggregate functions work, and where do they give wrong results? {basic}

**In one line:** an aggregate function takes many rows and returns one value: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`. With GROUP BY, it returns one value for each group.

```sql
SELECT
  COUNT(*)                                       AS all_orders,       -- 6
  COUNT(customer_id)                             AS with_customer,    -- 5, NULL is not counted
  COUNT(DISTINCT customer_id)                    AS customers,        -- 3
  COUNT(*) FILTER (WHERE status = 'cancelled')   AS cancelled,        -- 1
  SUM(amount) FILTER (WHERE status = 'delivered') AS revenue          -- 1740
FROM orders;
```

**Say this:** "`FILTER` lets me calculate many numbers in one pass over the table, and I don't need one query for each status. In MySQL there is no FILTER, so I write `SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END)`."

**Two traps:**
- **Average of averages.** If restaurant A has 2 orders and B has 200, the average of the two averages is not the average of all orders. Keep the sum and the count, and divide at the end.
- **Integer division.** In PostgreSQL `1 / 4` is `0`. Write `1.0 / 4`, or cast to numeric, for a percentage.

## What are window functions? {intermediate}

Also asked: Difference between GROUP BY and PARTITION BY? / ROW_NUMBER, RANK or DENSE_RANK?

**In one line:** a window function calculates a value over a group of related rows, but it keeps every row. GROUP BY makes one row from the group.

```widget
db-window
```

| Function | What it gives |
|---|---|
| `ROW_NUMBER()` | 1, 2, 3, 4. Always different, also for equal values |
| `RANK()` | 1, 2, 2, 4. Equal values get the same rank, then it skips |
| `DENSE_RANK()` | 1, 2, 2, 3. Equal values get the same rank, no skip |
| `LAG(x)`, `LEAD(x)` | The value from the previous or the next row |
| `SUM(x) OVER (ORDER BY ...)` | Running total |

**Say this:**

"With GROUP BY customer, I get the total for each customer, but I lose the single orders. With a window function I can show each order, and next to it the total of that customer, or its rank. PARTITION BY divides the rows into groups, ORDER BY sorts inside the group, and the function runs on each row."

```sql
SELECT id, customer_id, amount,
       SUM(amount) OVER (PARTITION BY customer_id)             AS customer_total,
       SUM(amount) OVER (PARTITION BY customer_id ORDER BY id) AS running_total
FROM orders;
```

**Cross question: "Can I use a window function in WHERE?"** "No, because it is calculated after WHERE, GROUP BY and HAVING. I put it in a subquery or a CTE (Common Table Expression), and I filter outside."

**The next level: "What does ORDER BY change in the SUM?"** "It adds a frame. Without ORDER BY, the sum is over the full partition. With it, the default frame is from the start until the current row, including rows with an equal value. If there can be equal values and I want a strict row by row total, I write `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`."

## Find the second highest value, and the top 2 in each group {intermediate}

Also asked: Find the second highest salary. / Find the Nth highest amount.

**In one line:** use `DENSE_RANK` for the Nth highest value, and `ROW_NUMBER` with a partition for the top N rows of each group.

**First ask one question:** "If two rows have the same highest value, is the second highest the next different value?" Normally yes, and that is why `DENSE_RANK` is right.

```sql
-- The second highest order amount: 400
SELECT DISTINCT amount
FROM (SELECT amount, DENSE_RANK() OVER (ORDER BY amount DESC) AS rnk FROM orders) t
WHERE rnk = 2;

-- The simple way, without a window function
SELECT MAX(amount) FROM orders WHERE amount < (SELECT MAX(amount) FROM orders);
```

If there is no second value, the first query returns no row, and the second one returns NULL.

```sql
-- The 2 biggest orders of each customer
SELECT customer_id, id, amount
FROM (
  SELECT customer_id, id, amount,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC, id) AS rn
  FROM orders
  WHERE customer_id IS NOT NULL
) t
WHERE rn <= 2;
```

**Why `id` in the ORDER BY?** If two orders have the same amount, their order is not fixed, and the result can change between two runs. One more unique column makes it stable.

**"`LIMIT 1 OFFSET 1`?"** It works only if the values are different: `SELECT DISTINCT amount FROM orders ORDER BY amount DESC LIMIT 1 OFFSET 1`. Without DISTINCT, two equal highest values give the wrong answer.

## How do you find and delete duplicate rows? {intermediate}

**In one line:** group by the columns that should be unique to find the duplicates. To delete them, number the rows in each group and remove all except the first. Then add a UNIQUE constraint, so it cannot happen again.

```sql
-- Find
SELECT email, COUNT(*) FROM leads GROUP BY email HAVING COUNT(*) > 1;

-- Delete, keep the oldest row
DELETE FROM leads
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn FROM leads
  ) t
  WHERE rn > 1
);

-- Stop it from coming back
ALTER TABLE leads ADD CONSTRAINT leads_email_key UNIQUE (email);
```

**Say this:** "Deleting the duplicates fixes only today. The real question is how they came: maybe a retry, or two requests at the same time. So the last step, the constraint, is the most important one. Before deleting, I also check if other tables point to the rows that I will remove, and I move those foreign keys to the row that I keep."

## What is a CTE, and how does a recursive query work? {advanced}

**In one line:** a CTE (Common Table Expression) is a named result inside one query, written with `WITH`. A recursive CTE uses its own result again and again, so it can walk through a tree, like categories or managers.

```sql
WITH RECURSIVE tree AS (
  SELECT id, name, parent_id, 1 AS level        -- start: the top category
  FROM categories
  WHERE parent_id IS NULL
  UNION ALL
  SELECT c.id, c.name, c.parent_id, t.level + 1 -- repeat: the children of the last step
  FROM categories c
  JOIN tree t ON c.parent_id = t.id
)
SELECT * FROM tree ORDER BY level, id;
```

**How it runs:** first the start part. Then the second part runs on the rows of the last step only. It stops when a step gives no new rows.

**Say this:** "I use a normal CTE to make a long query readable, step by step. I use a recursive one for a tree with unknown depth, like a category inside a category. Without it, I would send one query for each level from my code."

**Cross questions:**

**"What if there is a cycle in the data?"** "With UNION ALL it never stops. I keep the path of visited ids and stop when an id comes again. PostgreSQL 14 and later has a `CYCLE` clause for this. A limit on the level is also a simple protection."

**"Is a CTE slower than a subquery?"** "Before PostgreSQL 12, a CTE was always calculated separately, so a filter from outside could not go into it. Since version 12, a CTE that is used only once is merged into the main query. I can still force the old behaviour with `AS MATERIALIZED`."

## View or materialized view? {advanced}

**In one line:** a view is a saved query and stores no data, so it is always fresh. A materialized view stores the result, so reading is fast, but the data is old until you refresh it.

| | View | Materialized view | Summary table that you manage |
|---|---|---|---|
| Stores data | No | Yes | Yes |
| Fresh | Always | After a refresh | After your job runs |
| Speed | Same as the query | Fast | Fast |
| Update | Not needed | `REFRESH` runs the full query again | You can update only the changed days |

**Say this:**

"I use a view to hide a complex join, or to hide columns from some users. It does not make the query faster. If the query is heavy and the data can be a little old, I use a materialized view.

In PostgreSQL there are two problems with it. A normal refresh blocks the readers until it is finished. `REFRESH MATERIALIZED VIEW CONCURRENTLY` does not block them, but it needs a unique index. And both run the complete query again, also when only one day of data has changed. When this becomes too heavy, I use my own summary table with an upsert, and calculate only the days that changed."
