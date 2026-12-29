---
title: Normalization and normal forms
summary: The problems that repeated data creates, 1NF to BCNF on one example, 4NF and 5NF in short, and when to break the rules on purpose.
---

## What is normalization, and which problems does it solve? {basic}

Also asked: What are insert, update and delete anomalies?

**In one line:** normalization means organizing the columns into tables so that each fact is stored in only one place. It removes repeated data, and with it the insert, update and delete anomalies.

**Take one wide table:**

| order_id | customer | phone | restaurant | amount |
|---|---|---|---|---|
| 101 | Asha | 98-111 | Spice Hub | 250 |
| 102 | Asha | 98-111 | Green Bowl | 400 |
| 103 | Ravi | 97-222 | Spice Hub | 150 |

| Anomaly | What goes wrong |
|---|---|
| **Update** | Asha changes her phone. If you update only one row, she now has two numbers, and nobody knows which one is right |
| **Insert** | A new restaurant joins, but you cannot save it, because there is no order yet |
| **Delete** | You delete order 103, and the phone of Ravi is also gone |

**Say this:**

"Normalization means one fact in one place. If the phone of a customer is saved in every order, then one day some rows will have the old phone and some will have the new one. This is not only about saving space. It is about correctness. When a fact is in one place, it cannot disagree with itself. So I keep customers, restaurants and orders in separate tables, and I connect them with keys."

## Explain 1NF, 2NF and 3NF with an example {intermediate}

**In one line:** in 1NF (First Normal Form) each cell has one value. In 2NF (Second Normal Form) each non-key column depends on the whole key. In 3NF (Third Normal Form) it depends only on the key, and not on another non-key column.

```widget
db-normal-forms
```

| Form | Question to ask | The problem it removes |
|---|---|---|
| **1NF** | Is there a list or a group inside a cell? | `"Dosa x2, Tea x1"` |
| **2NF** | Does a column depend on only a part of the key? | `dish_id → price`, when the key is `(order_id, dish_id)` |
| **3NF** | Does a non-key column decide another non-key column? | `customer_id → phone` inside `orders` |

**The way to remember it:** each non-key column depends on the key, the whole key, and only the key.

**Cross questions:**

**"The key is one column. Is the table already in 2NF?"** "Yes, if it is in 1NF and that is the only candidate key. A partial dependency needs a key with two or more columns."

**"Is a JSON column against 1NF?"** "If I store a list of dish ids in JSON, then yes, because I lose foreign keys and simple queries. But if I store something that I always read as one piece, like the raw response of a payment gateway, it is fine. The question is whether the database needs to look inside it."

**"The bill needs the price. If price is only in `dishes`, will old bills change?"** Yes, and this is a good catch. The order must keep the price that was paid, so `order_items` gets its own `unit_price`. It is a different fact, so it does not break normalization.

## What is the difference between 3NF and BCNF? {advanced}

**In one line:** in BCNF (Boyce-Codd Normal Form), the left side of every non-trivial dependency must be a super key. 3NF (Third Normal Form) has one exception: it also allows `X → Y` when Y is a part of some candidate key.

**When does the difference appear?** Only when a table has candidate keys that overlap. This is rare, so you need one clear example.

| customer | city | zone |
|---|---|---|
| Asha | Pune | Kothrud |
| Meera | Pune | Kothrud |
| Asha | Mumbai | Bandra |

- `(customer, city) → zone`: a customer has one delivery zone in each city.
- `zone → city`: each zone is in one city.

The candidate keys are `(customer, city)` and `(customer, zone)`. Now check `zone → city`. Zone is not a super key, so **BCNF fails**. But city is a part of a candidate key, so **3NF passes**. And the fact "Kothrud is in Pune" is repeated in two rows.

**The BCNF split:** `(zone, city)` and `(customer, zone)`. The repeated fact is gone. But now no constraint can stop Asha from having two zones in Pune, because that rule needs both tables.

**Say this:**

"BCNF is stricter than 3NF. It removes some repeated data that 3NF still allows. But the split can lose a dependency, so a rule moves from the database to my code. 3NF always keeps all the rules. In practice I design for 3NF, and most of those tables are already in BCNF. If there is a conflict, I choose by asking what is worse: a repeated fact, or a rule that the database cannot check."

## When do you denormalize? {intermediate}

Also asked: Is normalization always good?

**In one line:** denormalization means storing some data again, on purpose, to make reads faster. Do it only for a query that you measured, and keep the normalized tables as the source of truth.

| Way | Example | What you pay |
|---|---|---|
| Copy a column | `restaurant_name` inside `orders` | Update the copies when the name changes |
| Store a total | `restaurants.rating_count` | Every new rating updates the same row, so writes wait for each other |
| Summary table | `daily_sales(restaurant_id, day, total)` | A job to fill it, and the data is a little old |
| Materialized view | The same summary, managed by the database | A refresh runs the complete query again |

**Say this:**

"I start with a normalized design, because it is easier to keep correct. If one read is slow, first I check the query plan and the indexes. Most of the time that is enough. If the query still has to add up millions of rows for each request, then I denormalize. For example, a dashboard does not need to calculate the sales of the full year on every load. A scheduled job can store the totals for each day, and the dashboard reads a few rows.

The cost is that I now have two copies. So I decide three things: which one is the source of truth, how the copy is updated, and how old it can be."

**Cross question: "How do you know that the copy is correct?"** "I can always build it again from the source tables. And I run a check from time to time that compares the totals."

**A small difference that impresses:** a copy that must follow the original, like the restaurant name, is denormalization. A copy that must **not** follow, like the price on the bill, is a snapshot. That is just correct modelling.

## What are 4NF and 5NF? {advanced}

**In one line:** 4NF (Fourth Normal Form) says do not keep two independent lists in one table. 5NF (Fifth Normal Form) says a table should not be possible to rebuild from smaller tables, unless each one is based on a key.

**4NF example:** a rider knows many languages and has many vehicles. These two lists have no relation with each other.

| rider | language | vehicle |
|---|---|---|
| Sam | Hindi | Bike |
| Sam | Hindi | Cycle |
| Sam | English | Bike |
| Sam | English | Cycle |

Two languages and two vehicles need four rows. A third language adds two more rows. This is called a **multi-valued dependency**, written `rider →→ language`. The fix is two tables: `rider_languages` and `rider_vehicles`.

Notice that this table is in BCNF (Boyce-Codd Normal Form), because its key is all three columns. So BCNF alone does not catch it.

**5NF example, in one sentence:** if the rule is "a supplier sells a brand, a shop stocks the brand, and the supplier serves the shop, so the supplier sells that brand to that shop", then the three-column table can be built again from three two-column tables, and 5NF says to keep the three.

**Say this:** "In practice I stop at 3NF or BCNF. A 4NF problem is easy to notice, because two different lists are in one table. I have never needed to work with 5NF directly."

Say the last sentence only if it is true for you.

Go deeper: [Normalization](/fundamentals/normalization).
