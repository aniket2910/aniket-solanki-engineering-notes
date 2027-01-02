---
title: SQL basics
summary: The order in which a query runs, WHERE and HAVING, DELETE, TRUNCATE and DROP, how NULL really works, UNION and EXISTS, and SQL injection.
---

## What is SQL, and in which order does a query run? {basic}

**In one line:** SQL (Structured Query Language) is a declarative language for relational databases: you say what you want, and the database decides how. You write SELECT first, but logically it runs after FROM, WHERE, GROUP BY and HAVING.

```sql
SELECT c.name, SUM(o.amount) AS total
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE o.status = 'delivered'
GROUP BY c.id, c.name
HAVING SUM(o.amount) > 500
ORDER BY total DESC
LIMIT 1;
```

```widget
db-sql-order
```

**This order answers many small questions:**

| Question | Answer from the order |
|---|---|
| Why can't WHERE use the alias `total`? | SELECT has not run yet |
| Why can ORDER BY use it? | It runs after SELECT |
| Why can't WHERE use `SUM()`? | The groups do not exist yet |
| Is `LIMIT` without `ORDER BY` safe? | No, you get any rows |

**Cross question: "Does the database really run it in this order?"** "This is the logical order. The planner can run it in a different way, for example it can use an index to filter while it reads the table. But the result must be the same as in this order."

## What is the difference between WHERE and HAVING? {basic}

**In one line:** WHERE filters rows before grouping. HAVING filters groups after grouping, so only HAVING can use aggregate functions like SUM and COUNT.

```sql
SELECT customer_id, COUNT(*) AS delivered_orders
FROM orders
WHERE status = 'delivered'        -- remove rows first
GROUP BY customer_id
HAVING COUNT(*) >= 2;             -- then remove groups
```

**Say this:** "If a condition can be in WHERE, I put it in WHERE. Then fewer rows go into the grouping, and an index can help. I use HAVING only for conditions on the group itself."

**Cross question: "Can you use HAVING without GROUP BY?"** "Yes. Then the full table is one group. `SELECT COUNT(*) FROM orders HAVING COUNT(*) > 100` returns one row or nothing."

## What is the difference between DELETE, TRUNCATE and DROP? {basic}

**In one line:** DELETE removes chosen rows, TRUNCATE removes all rows quickly and keeps the table, and DROP removes the table itself.

| | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Type | DML (Data Manipulation Language) | DDL (Data Definition Language) | DDL |
| Removes | Rows that match WHERE | All rows | Rows, structure, indexes |
| Speed | Slow for many rows, works row by row | Fast, it releases the storage | Fast |
| Row triggers | Run | Do not run | Do not run |
| Identity counter | Continues | Continues in PostgreSQL, unless you add `RESTART IDENTITY`. Resets in MySQL | Gone |
| Rollback | Yes | PostgreSQL yes, MySQL and Oracle no | PostgreSQL yes, MySQL and Oracle no |

**The trap:** many websites say "TRUNCATE cannot be rolled back". Say, "It depends on the database. In PostgreSQL it can be rolled back inside a transaction."

**Cross question: "I deleted 5 million rows from PostgreSQL, but the disk is not free. Why?"** "DELETE only marks the rows as dead. VACUUM makes this space usable again for the same table, but normally does not give it back to the operating system. For old data, like logs, I prefer to partition the table by month and drop the old partition. That is instant and gives the space back."

## How does NULL work in SQL? {intermediate}

**In one line:** NULL means "unknown", not zero and not an empty string. Any comparison with NULL gives unknown, and WHERE keeps only the rows where the condition is true.

| Expression | Result |
|---|---|
| `NULL = NULL` | NULL, which means unknown |
| `NULL <> 5` | NULL |
| `NULL IS NULL` | true |
| `COUNT(*)` | Counts all rows |
| `COUNT(customer_id)` | Counts only the rows where it is not NULL |
| `AVG(rating)` | Ignores NULLs. It does not treat them as 0 |
| `SUM(amount)` on no rows | NULL, not 0. Use `COALESCE(SUM(amount), 0)` |

**A bug that many people write:**

```sql
SELECT * FROM orders WHERE customer_id <> 1;
```

You expect all the orders that are not from Asha. But the guest order 106, with a NULL customer, is missing, because `NULL <> 1` is unknown. The correct version:

```sql
SELECT * FROM orders WHERE customer_id IS DISTINCT FROM 1;      -- treats NULL as a normal value
```

**The most famous NULL trap is `NOT IN`.** It has its own question in [Joins, grouping and schema changes](/read/dbms/joins-grouping-schema-changes).

## UNION or UNION ALL? IN or EXISTS? {intermediate}

**In one line:** UNION removes duplicates and UNION ALL keeps them, so UNION ALL is faster. IN compares with a list of values. EXISTS checks if at least one matching row is there.

**UNION:** to remove the duplicates, the database must sort or hash all the rows. If you know that there are no duplicates, or if you want them, use `UNION ALL`.

**A bug with UNION:** you add up amounts from two tables, and two real payments have the same values. UNION removes one of them, and the total is wrong.

**IN and EXISTS:**

```sql
SELECT name FROM customers
WHERE id IN (SELECT customer_id FROM orders WHERE amount > 300);

SELECT name FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.amount > 300);
```

**Say this:** "Old advice says that EXISTS is faster than IN. In a modern PostgreSQL, both of these normally get the same plan, a semi join. So I choose the one that is easier to read. The real difference is in the negative form: NOT IN gives a wrong result if there is a NULL in the list, so there I always use NOT EXISTS."

**"Why not a JOIN here?"** "A join would give Asha two times if she has two orders above 300. EXISTS only asks yes or no, so there are no duplicates."

## What is SQL injection, and how do you prevent it? {intermediate}

**In one line:** SQL injection happens when user input becomes part of the SQL text, so the user can change the meaning of the query. You prevent it with parameterized queries.

```ts
// Wrong: the input is a part of the SQL
db.query(`SELECT * FROM customers WHERE email = '${email}'`);
// If email is:  ' OR '1'='1     the query returns every customer

// Correct: the SQL and the value are sent separately
db.query('SELECT * FROM customers WHERE email = $1', [email]);
```

**Say this:** "With parameters, the database parses the SQL first, and the value comes later only as data. So whatever the user writes, it can never become a command. It is not the same as escaping quotes by hand."

**Cross question: "Can you use a parameter for a column name, like a dynamic ORDER BY?"** This checks real experience. "No, parameters work only for values. For a column name I use an allowlist: a fixed map from the allowed inputs to the column names, and I reject everything else."

**Other layers:** the database user of the application should have only the permissions it needs, and an ORM (Object-Relational Mapping tool) is safe only until someone writes a raw query with string joining.
