---
title: Transactions and ACID
summary: What a transaction is, the four ACID properties with one transfer, how a database survives a crash, transaction states, and what you should never do inside a transaction.
---

## What is a transaction? {basic}

**In one line:** a transaction is a group of database operations that work as one unit. Either all of them are saved, or none of them.

```sql
BEGIN;
UPDATE wallets SET balance = balance - 100 WHERE customer_id = 1;
UPDATE wallets SET balance = balance + 100 WHERE customer_id = 2;
COMMIT;      -- or ROLLBACK to cancel everything
```

**Say this:**

"The best example is a money transfer. There are two updates: take from one wallet and add to the other. If the server crashes between them, the money is taken but never received. A transaction makes these two updates one unit. If anything fails before the commit, the database goes back to the state before the transaction started."

**In Node.js, one detail matters a lot:** all the queries of a transaction must run on the **same connection**.

```ts
const client = await pool.connect();        // one connection for the whole transaction
try {
  await client.query('BEGIN');
  await client.query('UPDATE wallets SET balance = balance - $1 WHERE customer_id = $2', [100, 1]);
  await client.query('UPDATE wallets SET balance = balance + $1 WHERE customer_id = $2', [100, 2]);
  await client.query('COMMIT');
} catch (e) {
  await client.query('ROLLBACK');
  throw e;
} finally {
  client.release();
}
```

**Common mistake:** writing `pool.query('BEGIN')` and then `pool.query('UPDATE ...')`. The pool can give a different connection each time, so the update may run outside the transaction.

**Cross question: "If I run one UPDATE without BEGIN, is it a transaction?"** "Yes. Each single statement is its own transaction, this is called autocommit. So an update of 1,000 rows never saves only 500 of them."

## Explain the ACID properties {basic}

**In one line:** ACID means Atomicity, Consistency, Isolation and Durability. These are the four guarantees that make a transaction safe, even with crashes and many users.

| Letter | Meaning | In the transfer | Who does it |
|---|---|---|---|
| **Atomicity** | All or nothing | Both updates, or none | The log of the database |
| **Consistency** | The rules are true before and after | Balance never goes below 0, total money is the same | Constraints, and your code |
| **Isolation** | Transactions running together do not disturb each other | Nobody sees the money taken but not received | Locks and row versions |
| **Durability** | After commit, the data is safe | A crash one second later changes nothing | The log is on disk before "success" |

**Say this:**

"I explain it with a transfer of 100 rupees. Atomicity: both updates happen, or none. Consistency: the rules, like balance cannot be negative, are true before and after. Isolation: another transaction cannot see the middle state, where the money has left one account but has not reached the other. Durability: once the user sees success, a power failure cannot remove it.

One point about consistency. The database can only check the rules that I give it. If I forget to add the second update, the database will happily commit. So C is a shared responsibility between the database and my code."

**Cross question: "Is the C in ACID the same as the C in CAP?"** "No. In ACID, consistency means the rules of the data are valid. In CAP, the theorem about Consistency, Availability and Partition tolerance, it means that every read sees the latest write, on whichever server it goes to. The word is the same, but the ideas are different."

## How does the database survive a crash? {advanced}

Also asked: How are atomicity and durability implemented? / What is a write-ahead log?

**In one line:** the database writes every change to a log on disk before it changes the table files. This is the WAL (Write-Ahead Log). After a crash, it reads the log, repeats the committed changes, and ignores or undoes the others.

```widget
db-crash
```

**Say this:**

"When I update a row, the database changes the page in memory, and it adds a record to the write-ahead log. At commit, it must force the log to disk, and only then it says success. The table file is still old at this moment, and that is fine, because the log has everything.

If there is a crash, the database starts from the last checkpoint and reads the log. Changes of committed transactions are applied again. If a transaction has no commit record, it does not count."

**"Why not write directly to the table file?"** Two reasons. One transaction can change many pages at different places on the disk, and that is slow. The log is one file where you add at the end, and that is fast. Also, a crash in the middle of many page writes leaves a mix of old and new pages.

**A detail for depth: PostgreSQL and InnoDB are different here.**

| | PostgreSQL | MySQL InnoDB |
|---|---|---|
| An update | Writes a new version of the row, the old one stays | Changes the row in place, and saves the old value in an undo log |
| Rollback | Marks the transaction as aborted, so its versions are never visible | Uses the undo log to restore the old values |
| Clean up | VACUUM removes the old versions | Purge removes the old undo records |

**Cross question: "Can you make commits faster?"** "Yes, with `synchronous_commit = off` in PostgreSQL. The commit does not wait for the disk. The data does not become corrupt, but a crash can lose the last few transactions. It is fine for page view counts, and never for payments."

## What are the states of a transaction? {intermediate}

**In one line:** a transaction is active while it runs, partially committed after its last statement, and committed when the log is safe on disk. If something goes wrong, it is failed, and after the rollback it is aborted.

```
          all statements done            log is on disk
 ACTIVE ─────────────────► PARTIALLY ─────────────────► COMMITTED
   │                       COMMITTED
   │ error                     │ error
   ▼                           ▼
 FAILED ──────────────────────────► ABORTED
                 rollback done      (start again, or give up)
```

**The state that matters most is "partially committed".** All the statements are finished, but the result is not safe yet. A crash here still means a rollback.

**Cross question: "The client sent COMMIT, and the connection broke. Was it saved?"** This is a real production problem. "The client cannot know. Maybe the commit failed, or maybe it was done and only the reply was lost. So the operation must be safe to retry. I send an idempotency key, which is a unique id for this request, and I put a UNIQUE constraint on it. If the first try was saved, the second one finds it and does not create a second payment."

## Why are long transactions a problem? {advanced}

Also asked: Can you call an external API inside a transaction?

**In one line:** a transaction holds its locks and its connection until it ends. In PostgreSQL it also stops the clean up of old row versions. So keep it short, and never wait for a network call inside it.

**What goes wrong when you call a payment API inside a transaction:**

1. The API takes 5 seconds. For 5 seconds the row is locked, and every other request for this row waits.
2. The connection is busy. With a pool of 20 connections, 20 such requests are enough to block the complete service.
3. The API charges the card, and then your commit fails. The rollback cannot take the money back.

**The better way:**

```
1. Short transaction:  INSERT payment with status 'pending', COMMIT
2. No transaction:     call the payment API, with the payment id as idempotency key
3. Short transaction:  UPDATE payment to 'paid' or 'failed', COMMIT
4. A job checks payments that stay 'pending' for too long, and asks the payment API for the real status
```

**Say this:**

"A transaction protects only my own database. It cannot roll back an API call or an email. So I save my intention first, call the API outside the transaction, and then save the result. If I need to send an event with my change, I use the outbox pattern: the change and the event row are saved in the same transaction, and a separate worker sends the event."

**For a big update,** like 10 million rows, do not run one UPDATE. Do it in batches of a few thousand rows, each with its own commit. The locks are short, and if it stops, you continue from the last batch.

Go deeper: [Transactions and ACID](/fundamentals/transactions-and-acid), [Distributed transactions](/fundamentals/distributed-transactions).
