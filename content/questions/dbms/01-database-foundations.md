---
title: Database foundations
summary: What a database and a DBMS are, why files are not enough, the three levels of a database, the types of SQL commands, relational or NoSQL, and what happens inside when you run a query.
---

## What is a database, and what is a DBMS? {basic}

Also asked: Difference between data, database and DBMS?

**In one line:** a database is an organized collection of related data, stored permanently for a specific purpose. A DBMS (Database Management System) is the software that stores this data, and controls how it is read, changed and protected.

**Say this:**

"A database is an organized collection of related data. It is persistent, which means the data stays even after the application stops. And it represents some part of the real world. For example, the database of a food delivery app has customers, restaurants and orders, and they are connected, because a customer places an order at a restaurant.

The DBMS, Database Management System, is the software on top of this data, like PostgreSQL or MySQL. My application never opens the data files directly. It sends a query to the DBMS, and the DBMS finds the data, checks the rules, handles many users at the same time, and recovers the data after a crash."

**The words that matter in this definition:**

| Word | What it means | In the food delivery app |
|---|---|---|
| **Organized** | The data has a structure, called the schema | An order always has a customer, a status and an amount |
| **Related** | One piece of data points to another | `orders.customer_id` points to `customers.id` |
| **Persistent** | It is on disk, not only in memory | Orders are there after a restart |
| **Specific purpose** | It is about one clear subject | Only the delivery business, not random data |

**Cross questions:**

**"Is an Excel sheet a database?"** "It stores organized data, but it is not a DBMS. It does not have real transactions, it does not enforce relations between sheets, and it is not made for thousands of users writing at the same time."

**"DBMS or RDBMS?"** "RDBMS means Relational Database Management System. It is a DBMS that keeps data in tables and connects them with keys. PostgreSQL is an RDBMS. MongoDB is a DBMS, but not a relational one."

## Why not just store the data in files? {basic}

Also asked: What are the advantages of a DBMS over a file system?

**In one line:** a file only stores bytes. A DBMS also gives you fast search, data rules, safe access for many users, and recovery after a crash. With files, you have to write all of that yourself.

**Take one example.** You keep all orders in `orders.json`. These problems come one by one:

| Problem | What happens with a file | What the DBMS gives |
|---|---|---|
| **Search** | To find one order, you read the complete file | Indexes |
| **Two users write together** | Both read the file, both write it, and one change is lost | Transactions and locks |
| **Crash in the middle** | The file is half written and may be broken | Atomic commit and recovery |
| **Wrong data** | Amount can be `-50` or `"abc"` | Data types and constraints |
| **Same data in many places** | The phone number of Asha is in three files, with two different values | One place for each fact, connected with keys |
| **Security** | Whoever can open the file can see everything | Permissions for each table and user |

**Say this:**

"For a small config or a log, a file is fine. But when many users read and write the same data, a file becomes a problem. The biggest one for me is concurrency. If two requests read the file and write it back, one update is lost and nobody gets an error. I would need to build locking, crash recovery and searching by myself, and a DBMS already does this."

**"So when is a file the better choice?"** For images, videos and large documents. Store the file in object storage, and store only its path and details in the database.

## What are the three levels of a database, and what is data independence? {intermediate}

Also asked: Explain the three-schema architecture. / Difference between logical and physical data independence?

**In one line:** a database is described at three levels: physical (how it is stored), logical (which tables and relations exist) and external (what each user sees). Data independence means you can change one level without changing the level above it.

```widget
db-levels
```

- **Physical level:** pages, files, indexes. The database engine works here.
- **Logical level:** tables, columns, keys, constraints. The developer works here.
- **External level:** views. The restaurant sees only its own orders and not the phone number of the customer.

**Say this:**

"The main idea is separation. When I write `SELECT * FROM orders WHERE id = 101`, I say what I want, not how to read it from the disk. So tomorrow I can add an index, and the same query becomes faster without any code change. This is physical data independence.

Logical data independence means that I change the tables, but the application still works, for example because it reads from a view. This one is harder, because applications depend on column names much more than on disk layout."

**Cross question: "Where did you see this in real work?"** Adding an index in production is the best example. The query does not change, only the plan changes.

## What are DDL, DML, DQL, DCL and TCL? {basic}

**In one line:** they are groups of SQL commands. The group tells you what the command works on: the structure, the data, the permissions or the transaction.

| Group | Full form | Works on | Commands |
|---|---|---|---|
| **DDL** | Data Definition Language | Structure | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` |
| **DML** | Data Manipulation Language | Rows | `INSERT`, `UPDATE`, `DELETE` |
| **DQL** | Data Query Language | Reading rows | `SELECT` (many books put it under DML) |
| **DCL** | Data Control Language | Permissions | `GRANT`, `REVOKE` |
| **TCL** | Transaction Control Language | Transactions | `COMMIT`, `ROLLBACK`, `SAVEPOINT` |

**Cross question: "Can you roll back a DDL command?"** This is where you can show depth. "It depends on the database. In PostgreSQL, most DDL is transactional. So I can run `ALTER TABLE` inside a transaction and roll it back. In MySQL and Oracle, a DDL command commits automatically, so there is no rollback. This matters for migrations. In PostgreSQL, a failed migration can go back completely."

## Relational or NoSQL: how do you choose? {intermediate}

**In one line:** choose by the shape of the data and by the queries. If the data has relations and must always be correct, start with a relational database. Choose NoSQL when one specific need, like very high write volume or a flexible structure, is more important than joins and constraints.

| Question to ask | Relational (PostgreSQL, MySQL) | NoSQL |
|---|---|---|
| Is the data connected? | Yes: customers, orders, payments | Mostly independent items |
| Do you know all the queries? | No, new reports will come | Yes, and they are few |
| Do changes touch many records together? | Yes, transactions are natural | Better if one change is one document |
| Main types | Tables | Document (MongoDB), key-value (Redis), wide-column (Cassandra), graph (Neo4j) |

**Say this:**

"For most business applications I start with a relational database like PostgreSQL. Orders, customers and payments are related, and I want the database to protect the relations and the money. Also, with SQL I can answer new questions later without changing the data model.

I choose NoSQL when I have a clear reason. For example, Redis for a session or a cache, because I read by one key and it must be very fast. Or Cassandra for chat messages, where the writes are very high and I always read by conversation. The price is that I design the tables for specific queries, and I handle more of the consistency in my code."

**Avoid these two lines, because interviewers push back on them:**
- "NoSQL has no transactions." MongoDB supports transactions on multiple documents. They only cost more, so the usual design keeps one change in one document.
- "SQL databases do not scale." One PostgreSQL server with good indexes handles a lot, and read replicas and partitioning come before any big change.

Go deeper: [Choosing a database](/fundamentals/choosing-a-database).

## What happens inside the database when you run a query? {advanced}

**In one line:** the query is parsed, the planner chooses the cheapest plan, the executor runs it, and the pages are read from memory if possible, otherwise from the disk.

```
SELECT * FROM orders WHERE customer_id = 1
   │
   ▼
1. Parser      checks the syntax, and that the table and column exist
   ▼
2. Rewriter    replaces a view with its real query
   ▼
3. Planner     compares the plans: full scan or index scan? which join method?
   ▼
4. Executor    runs the plan and asks for pages
   ▼
5. Buffer      page is in memory? use it. If not, read it from the disk
```

**Say this:**

"SQL is declarative. I say what I want, and the database decides how. The important part is the planner. It has statistics about the table, like the number of rows and the most common values. With these it estimates the cost of each plan. For example, if my filter matches 1% of the rows, an index scan is cheap. If it matches 60%, reading the full table is cheaper, so it ignores the index.

That is why, when a query is slow, I look at the plan with `EXPLAIN ANALYZE`. If the estimated rows and the actual rows are very different, then the statistics are old, and the planner is making its decision on wrong information."

**Cross questions:**

**"Why does the second run become faster?"** "In the first run the pages came from the disk. In the second run they are already in the memory of the database, or of the operating system."

**"And for a write?"** "The page is changed in memory first, and a record goes to the WAL, the Write-Ahead Log. At commit, only the log must reach the disk. The table file is updated later." More on this in [Transactions and ACID](/read/dbms/transactions-and-acid).
