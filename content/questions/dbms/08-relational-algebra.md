---
title: Relational algebra
summary: The operators behind every SQL query, how joins are built from them, division for "all of them" questions, and how the optimizer uses algebra to make a query faster.
---

## What is relational algebra, and why should a developer know it? {basic}

**In one line:** relational algebra is a set of operators that take tables as input and give a table as output. SQL is what you write. Relational algebra is close to what the database really runs.

**Say this:**

"It is the theory behind SQL. Each operator takes one or two relations and returns a relation, so I can put one operator inside another. When the database gets my SQL, it converts it into a tree of these operators. Then it changes the tree into a cheaper one with the same result. So when I read a query plan, I am really reading relational algebra: scan, filter, join, project."

**Procedural or declarative?** Relational algebra says **how**, step by step. Relational calculus and SQL say **what** you want. This one-line difference is a common theory question.

## What are the basic operators? {basic}

**In one line:** there are six basic operators: selection, projection, union, difference, Cartesian product and rename. All the others, like join and intersection, can be built from them.

```widget
db-algebra
```

| Operator | Symbol | What it does | In SQL |
|---|---|---|---|
| **Selection** | σ | Chooses rows | `WHERE` |
| **Projection** | π | Chooses columns, and removes duplicates | `SELECT DISTINCT` |
| **Union** | ∪ | Rows in A or in B | `UNION` |
| **Difference** | − | Rows in A but not in B | `EXCEPT` |
| **Cartesian product** | × | Every row of A with every row of B | `CROSS JOIN` |
| **Rename** | ρ | Gives a new name | `AS` |

**Two traps:**
- **Selection is not SELECT.** σ chooses rows, so it is WHERE. The SELECT list of SQL is projection, π.
- **Duplicates.** A relation is a set, so algebra has no duplicates. SQL keeps them, unless you write `DISTINCT`.

**For union and difference, both sides must match:** the same number of columns, with compatible types. This is called union compatible.

## How are joins written in relational algebra? {intermediate}

Also asked: Difference between theta join, equijoin and natural join?

**In one line:** a join is a Cartesian product with a selection on top: `A ⋈ condition B = σ condition (A × B)`.

| Join | Condition | Example |
|---|---|---|
| **Theta join** | Any comparison: `<`, `>`, `=` | Orders with a discount range: `amount >= min AND amount < max` |
| **Equijoin** | Only `=` | `customers.id = orders.customer_id` |
| **Natural join** | `=` on all columns with the same name, and it keeps only one copy of them | `orders ⋈ customers` |
| **Outer join** | Also keeps the rows without a match, with NULL | Customers without orders |
| **Semi join** ⋉ | Rows of A that have a match in B, only columns of A | `WHERE EXISTS (...)` |
| **Anti join** ▷ | Rows of A that have no match in B | `WHERE NOT EXISTS (...)` |

**Why you should not use `NATURAL JOIN` in real code:** it joins on every column with the same name. Today it is only `customer_id`. Tomorrow someone adds `created_at` to both tables, and the query starts to return almost nothing, without any error.

**Cross question: "Does the database really make the Cartesian product first?"** "No, that is only the definition. In reality it uses a nested loop, a hash join or a merge join, and never creates all the pairs if there is an equality condition it can use."

## Find the customers who ordered from every restaurant {advanced}

Also asked: What is the division operator?

**In one line:** questions with "all" or "every" are division: `A ÷ B` gives the values in A that are connected with every row of B.

**Two ways in SQL.** The first one is easier to explain:

```sql
SELECT customer_id
FROM orders
WHERE customer_id IS NOT NULL
GROUP BY customer_id
HAVING COUNT(DISTINCT restaurant_id) = (SELECT COUNT(*) FROM restaurants);
```

"Count how many different restaurants each customer has used, and compare it with the total." `DISTINCT` is important, because two orders at the same restaurant must count as one.

The second one is the pure form, with two `NOT EXISTS`:

```sql
SELECT c.name
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM restaurants r
  WHERE NOT EXISTS (
    SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.restaurant_id = r.id
  )
);
```

Read it in words: "customers for whom there is no restaurant where they have not ordered."

**A difference in the edge case:** if the `restaurants` table is empty, the second query returns every customer, because no restaurant is missing. The first returns nobody. Mention this and the interviewer will know that you think about edge cases.

## How does the optimizer use relational algebra? {advanced}

**In one line:** many different trees of operators give the same result. The optimizer changes your query into an equal but cheaper tree, mainly by removing rows and columns as early as possible.

**Example: orders above 300 from customers in Pune.** Imagine 1 million orders and 100,000 customers. 1% of the customers are from Pune, and 10% of the orders are above 300.

```
Slow idea                              Better idea

   σ city='Pune' AND amount>300              ⋈
              │                            /   \
              ⋈                 σ amount>300   σ city='Pune'
            /   \                     │              │
       orders   customers          orders        customers

join 1,000,000 with 100,000        join 100,000 with 1,000
```

The result is the same, but the join has much less work. This is called **selection pushdown**.

**Some rules that the optimizer uses:**
- Push σ below the join, when the condition needs only one table.
- Push π down, so that fewer columns are carried.
- Change the order of inner joins: `(A ⋈ B) ⋈ C = A ⋈ (B ⋈ C)`. Start with the join that gives the fewest rows.

**Cross question: "So does the order of tables in my JOIN matter?"** "For inner joins, normally no, because the planner tries different orders. For outer joins the order has a meaning, so it cannot be changed freely. And when there are many tables, PostgreSQL stops trying every order. By default it does not reorder explicit joins beyond 8 tables, that is the setting `join_collapse_limit`."

Go deeper: [Relational algebra and SQL](/fundamentals/relational-algebra-and-sql).
