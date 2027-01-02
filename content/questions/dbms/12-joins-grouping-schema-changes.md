---
title: Joins, grouping and schema changes
summary: Every join type with its result, the ON and WHERE trap, finding rows without a match, wrong totals after a join, self joins, and changing a big table without stopping the application.
---

## Explain the types of joins {basic}

**In one line:** a join combines rows of two tables with a condition. INNER keeps only the matches. LEFT, RIGHT and FULL also keep the rows without a match and fill the other side with NULL. CROSS gives every combination.

```widget
db-join
```

| Join | Keeps | Use it for |
|---|---|---|
| **INNER** | Only matches | Orders with their customer name |
| **LEFT** | All of the left side | All customers, also those without orders |
| **RIGHT** | All of the right side | Rare. Change the order of tables and use LEFT |
| **FULL** | Both sides | Comparing two lists, like our payments and the bank report |
| **CROSS** | Every pair | Every restaurant with every day, for a report without gaps |

**Say this:** "I first decide which table must stay complete. If the question is 'all customers and their orders', then customers must stay complete, so it is a LEFT JOIN from customers. If I use INNER here, a customer without orders disappears, and nobody notices it."

**Cross question: "How does the database run a join?"** "Three main ways. A **nested loop**: for each row on one side, find the matches on the other. Good when one side is small and the other has an index. A **hash join**: build a hash table from the smaller side, then go through the bigger side one time. Good for large tables with an equality condition. A **merge join**: both sides are sorted, and it walks through them together. The planner chooses from the sizes and the indexes."

## In a LEFT JOIN, is a condition in ON the same as in WHERE? {intermediate}

**In one line:** no. ON decides which rows match. WHERE filters the final result. A WHERE condition on the right table removes the NULL rows, so the LEFT JOIN becomes an INNER JOIN.

```sql
-- All customers, and only their delivered orders. Kabir stays, with NULL
SELECT c.name, o.id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'delivered';

-- Kabir is gone, because his o.status is NULL, and NULL = 'delivered' is not true
SELECT c.name, o.id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'delivered';
```

**Say this:** "The rule I follow: a condition on the right table goes in ON, and a condition on the left table goes in WHERE. For an INNER JOIN there is no difference in the result, so there I write it wherever it is easier to read."

**Cross question: "What if I put a condition on the left table in ON?"** "It does not remove any left row. With `ON o.customer_id = c.id AND c.city = 'Pune'`, Ravi from Mumbai is still in the result, only with NULL orders. This surprises many people."

## Find the customers who never placed an order {intermediate}

Also asked: Why is NOT IN dangerous?

**In one line:** use `NOT EXISTS`, or a LEFT JOIN with `IS NULL`. Do not use `NOT IN` with a column that can be NULL, because one NULL makes the result empty.

```sql
-- Best: clear, and safe with NULL
SELECT c.name FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- Also correct
SELECT c.name FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;

-- Wrong: returns no rows, because of the guest order 106
SELECT name FROM customers
WHERE id NOT IN (SELECT customer_id FROM orders);
```

**Why the last one is empty, step by step:** for Kabir, the condition is `4 NOT IN (1, 1, 2, 2, 3, NULL)`. It means `4 <> 1 AND 4 <> 2 AND 4 <> 3 AND 4 <> NULL`. The last part is unknown, so the complete condition is unknown, and WHERE does not keep the row. There is no error, only an empty result.

**Say this:** "I use NOT EXISTS by default. It is safe with NULL, and PostgreSQL runs it as an anti join, so it stops at the first match. It can also use an index on `orders.customer_id`."

**With LEFT JOIN, check a column that is never NULL,** like the primary key `o.id`. If you check a column that can be NULL by itself, you get wrong rows.

## Why is my SUM too high after a join? {advanced}

Also asked: What is a fan-out in a join?

**In one line:** if one row matches many rows on the other side, it is repeated in the result. If you then add up a column of the repeated row, it is counted many times. This is called a join fan-out.

**Example:** order 101 has the amount 250. It has two items and two payments. Join orders, items and payments, and you get 2 × 2 = 4 rows for this order. `SUM(o.amount)` gives 1000 for one order of 250.

**The wrong fix:** `SUM(DISTINCT o.amount)`. Two different orders with the same amount, like 102 and 105 with 400, become one. The number looks fine in a small test and is wrong in production.

**The right fix: aggregate each side first, then join.**

```sql
SELECT o.id, o.amount, i.item_count, p.paid
FROM orders o
LEFT JOIN (SELECT order_id, SUM(qty) AS item_count FROM order_items GROUP BY order_id) i ON i.order_id = o.id
LEFT JOIN (SELECT order_id, SUM(amount) AS paid FROM payments GROUP BY order_id) p ON p.order_id = o.id;
```

**Say this:** "Before I aggregate over a join, I ask: how many rows can one order have now? If a table brings many rows for each order, I group that table first, so each side has only one row for an order. As a check, I compare the total with a simple SUM on the orders table without any join."

**About GROUP BY itself:** each column in SELECT must be in GROUP BY, or inside an aggregate function. In PostgreSQL, if you group by the primary key, the other columns of the same table are allowed, because the key decides them. This is a functional dependency in practice. Old MySQL versions allowed any column and returned a random value from the group.

## What is a self join? {intermediate}

**In one line:** a self join joins a table with itself, with two different aliases. Use it when rows of one table are related to each other, like an employee and the manager.

```sql
-- Each employee with the manager. The top person has no manager, so LEFT JOIN
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON m.id = e.manager_id;

-- Employees who earn more than their manager
SELECT e.name
FROM employees e
JOIN employees m ON m.id = e.manager_id
WHERE e.salary > m.salary;

-- Pairs of customers from the same city, each pair only one time
SELECT a.name, b.name
FROM customers a
JOIN customers b ON a.city = b.city AND a.id < b.id;
```

**Why `a.id < b.id` in the last one?** With `<>` you get both (Asha, Meera) and (Meera, Asha). Without any condition you also get (Asha, Asha).

**Cross question: "What if you need all levels of managers?"** "A self join gives one level. For all levels I use a recursive query. It is in [Advanced SQL](/read/dbms/advanced-sql)."

**"And to compare a row with the previous row?"** "It is possible with a self join, but `LAG()` is simpler and reads the table only one time."

## How do you change a big table without stopping the application? {advanced}

Also asked: How do you add a NOT NULL column in production? / How do you rename a column safely?

**In one line:** make changes that need only a short lock, and use the expand and contract way: add the new thing, move the data, switch the code, and only then remove the old thing.

**Which commands are safe in PostgreSQL:**

| Change | Is it safe on a big table? | Better way |
|---|---|---|
| Add a column that can be NULL | Yes, only a very short lock | |
| Add a column with a constant default | Yes, since version 11 | |
| Add an index | No, it blocks writes | `CREATE INDEX CONCURRENTLY` |
| Add a foreign key or CHECK | It checks all the rows while it holds a lock | Add it as `NOT VALID`, then `VALIDATE CONSTRAINT` |
| Change the type of a column | Mostly no, it rewrites the complete table | New column, copy the data, switch |
| Rename a column | The command is fast, but the running code breaks | Expand and contract |

**Expand and contract, to rename `phone` to `mobile`:**

1. **Expand:** add the column `mobile`, which can be NULL.
2. **Deploy code** that writes to both columns, and still reads the old one.
3. **Backfill** the old rows in small batches:
   ```sql
   UPDATE customers SET mobile = phone
   WHERE id BETWEEN 1 AND 5000 AND mobile IS NULL;
   ```
4. **Deploy code** that reads the new column.
5. **Contract:** when no code uses the old column, drop it.

**Say this:**

"The main reason for these steps is that during a deployment, the old and the new version of the code run at the same time. So the schema must work for both. If I rename the column directly, the old pods fail immediately. With expand and contract, each step is safe and I can go back.

I also set a `lock_timeout`, for example 5 seconds. Even a fast ALTER needs a strong lock. If a long query is running, the ALTER waits, and all the new queries wait behind it. So a command of 10 milliseconds can stop the full application. With a timeout it fails quickly, and I try again later."

**That last part, about the lock queue, is what separates someone who has read about migrations from someone who has run them.**

Go deeper: [Query optimization](/fundamentals/query-optimization).
