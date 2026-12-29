---
title: Schema, constraints and keys
summary: Relations and schemas, every type of key with one example, the integrity constraints, what happens when a parent row is deleted, how to choose a primary key, and why rules belong in the database.
---

## What is a relation, and what is a relational schema? {basic}

**In one line:** a relation is a table: a set of rows, where each column has a name and a type. The relational schema is the structure: table names, columns, types, keys and constraints. The rows at one moment are called the instance.

| Theory word | Daily word | Example |
|---|---|---|
| Relation | Table | `orders` |
| Tuple | Row | order 101 |
| Attribute | Column | `amount` |
| Domain | Allowed values | amount must be a positive number |
| Degree | Number of columns | 4 |
| Cardinality | Number of rows | 6 |

**A small trap:** "cardinality" has two meanings. In the ER (Entity Relationship) model it is one-to-many. For a table it is the number of rows. Ask which one they mean.

**Say this:** "The schema is like a class, and the rows are like objects. The schema changes rarely, through migrations. The data changes every second."

**Cross question: "Does the order of rows matter?"** "No. A relation is a set, so there is no order. If I need an order, I must write `ORDER BY`. Without it, the database can return the rows in any order, even if it looks sorted today."

## Explain super key, candidate key, primary key and foreign key {basic}

Also asked: What are alternate, composite and unique keys?

**In one line:** a super key identifies a row. A candidate key is a super key with no extra column. The primary key is the candidate key you choose. A foreign key is a column that points to a key in another table.

**Take one table:** `customers(id, email, phone, name)`, where email and phone are unique and always given.

| Key | Meaning | Example |
|---|---|---|
| **Super key** | Any set of columns that identifies a row, extra columns are allowed | `(id)`, `(id, name)`, `(email, phone)` |
| **Candidate key** | A super key where you cannot remove anything | `(id)`, `(email)`, `(phone)` |
| **Primary key** | The candidate key you choose. Unique and never NULL. One for each table | `(id)` |
| **Alternate key** | Candidate keys that you did not choose. Protect them with UNIQUE | `(email)`, `(phone)` |
| **Composite key** | A key with more than one column | `(order_id, dish_id)` in `order_items` |
| **Foreign key** | Points to a primary or unique key of another table, or of the same table | `orders.customer_id` |

**Say this:**

"All these keys come from one question: which columns can identify a row? Any set that can do it is a super key. If I remove everything extra, I get a candidate key. There can be more than one, like id, email and phone. I choose one of them as the primary key, and I put UNIQUE and NOT NULL on the others, so the database still protects them. A foreign key is different. Its job is not to identify a row, but to keep the connection between two tables correct."

**Cross questions:**

**"Primary key or unique key?"** "A table has one primary key but can have many unique constraints. A primary key cannot be NULL. A unique column can have NULL, and in PostgreSQL it can have many NULLs, because one NULL is not equal to another."

**"Does a foreign key create an index?"** "In PostgreSQL, no. The primary key gets an index, but the foreign key column does not. If I join on it, or delete parent rows, I should add the index myself. MySQL InnoDB creates it automatically."

## What are integrity constraints? {basic}

**In one line:** they are rules in the schema that the database checks on every write, so wrong data cannot enter from any application.

| Type | Rule | In SQL |
|---|---|---|
| **Domain** | The value has the right type and range | `amount numeric CHECK (amount >= 0)` |
| **Entity integrity** | The primary key is never NULL | `PRIMARY KEY` |
| **Referential integrity** | A foreign key points to a row that exists, or it is NULL | `REFERENCES customers (id)` |
| **Key** | No two rows have the same key | `UNIQUE (email)` |
| **NOT NULL** | The value is required | `status text NOT NULL` |

**A trap with CHECK and NULL:** `CHECK (amount >= 0)` allows a NULL amount. The result of `NULL >= 0` is "unknown", and a CHECK fails only when the result is false. So add `NOT NULL` also.

## What happens to the orders when you delete a customer? {intermediate}

Also asked: Explain ON DELETE CASCADE, SET NULL and RESTRICT.

**In one line:** the `ON DELETE` rule of the foreign key decides it. The database can refuse the delete, delete the child rows also, or set their foreign key to NULL.

```widget
db-foreign-key
```

**Say this:**

"By default the database refuses, because the orders would point to a customer who does not exist. I choose the rule by asking: does the child have a meaning without the parent? A cart item has no meaning without the cart, so CASCADE is fine. An order is a business record. Finance needs it even if the customer leaves. So I would not cascade there.

In a real product I mostly do not delete a customer at all. I use a soft delete, a `deleted_at` column, and I remove the personal data if the user asks for it."

**Cross questions:**

**"What is the danger of CASCADE?"** "One small delete can remove millions of rows through several tables, and hold locks for a long time. The person who runs the delete does not see it coming."

**"NO ACTION or RESTRICT?"** "Both refuse. RESTRICT checks immediately. NO ACTION is the default, and it can be checked at the end of the transaction if the constraint is deferrable."

**"And the cost of soft delete?"** "Every query must remember `deleted_at IS NULL`. And a unique email needs a partial unique index, so the same email can register again."

```sql
CREATE UNIQUE INDEX ON customers (email) WHERE deleted_at IS NULL;
```

## Natural key or surrogate key? Auto-increment or UUID? {advanced}

**In one line:** a natural key comes from the business, like an email. A surrogate key is made by the system and has no meaning, like an id. Mostly use a surrogate primary key, and keep UNIQUE on the natural key.

**Why not email as the primary key?** Because it can change. Then every foreign key that points to it must also change. Also, a text key makes every index that contains it bigger.

| | `bigint` identity | UUID v4 (random) | UUID v7 (starts with time) |
|---|---|---|---|
| Size | 8 bytes | 16 bytes | 16 bytes |
| Made by | The database | Any service, even offline | Any service, even offline |
| Insert into the index | At the end, fast | At random places | Almost at the end, fast |
| Can users guess the next one? | Yes | No | Hard, but it shows the creation time |

UUID means Universally Unique Identifier.

**Say this:**

"For a normal application with one database, I use a bigint identity. It is small and fast. If ids are created in many services, or before the row reaches the database, I use a UUID. In that case I prefer version 7, because version 4 is random. Random values go to random pages of the index, so more pages must stay in memory, and more pages get split.

One more point: a bigint in a URL shows how many orders we have. But a hidden id is not security. The API must still check that this user can see this order."

## Should the rules be in the database or in the application? {advanced}

**In one line:** both, for different reasons. The application gives friendly messages. The database gives the guarantee, because only it sees all the writes at the same time.

**The example that proves it:** an email must be unique.

```ts
const existing = await findByEmail(email);     // request A and B both get nothing
if (!existing) await insertCustomer(email);    // both insert: now there are two rows
```

Both requests checked before the other one inserted. This is a **race condition**. No `if` in the code can fix it, and more servers make it more common. A UNIQUE constraint fixes it, because the second insert fails.

```ts
try {
  await insertCustomer(email);
} catch (e) {
  if (e.code === '23505') throw new Conflict('This email is already registered');   // unique_violation in PostgreSQL
  throw e;
}
```

**Say this:**

"I validate in the API with a library like Zod, so the user gets a clear message. But I still keep the constraints in the database. There are also scripts, migrations and other services that write to the same table and do not pass through my API. The constraint is the last line of protection."

**"What should not go in the database?"** Business rules that change often or need other services, like "free delivery on the first three orders". Triggers can do such things, but they are hidden from the person who reads the code, so use them carefully.
