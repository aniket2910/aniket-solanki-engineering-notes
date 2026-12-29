---
title: Concurrency control and schedules
summary: What goes wrong when transactions run together, isolation levels, how to check a schedule, recoverability, locks and deadlocks, MVCC, and the "last item in stock" question.
---

## Why do you need concurrency control? {basic}

Also asked: What problems happen when transactions run at the same time?

**In one line:** many transactions run at the same time for speed. Concurrency control makes sure that the result is still correct, as if they ran one after another.

**The simplest problem, a lost update.** A wallet has 100. Two refunds come together, 10 and 20.

```
Request A reads 100
                        Request B reads 100
Request A writes 110
                        Request B writes 120     ← the refund of A is lost. It should be 130
```

The code of A is correct. The code of B is correct. The problem is only in the timing. That is why such bugs do not appear on your laptop.

| Problem | Meaning |
|---|---|
| **Dirty read** | You read data that is not committed, and later it is rolled back |
| **Non-repeatable read** | You read the same row two times and get two different values |
| **Phantom read** | You run the same query two times, and new rows appear |
| **Lost update** | Two transactions read, then write, and one change disappears |
| **Write skew** | Two transactions check the same rule, change different rows, and together they break the rule |

**"Why not run them one by one?"** "It is correct, but slow. While one transaction waits for the disk, the others could do useful work. So databases let them overlap, and control only the conflicts."

## Explain the isolation levels {intermediate}

**In one line:** the isolation level decides which of these problems the database will prevent. A higher level is safer, but more transactions wait or fail and must be retried.

```widget
db-isolation
```

| Level | Dirty read | Non-repeatable read | Phantom | Default in |
|---|---|---|---|---|
| **Read uncommitted** | possible | possible | possible | |
| **Read committed** | no | possible | possible | PostgreSQL, Oracle, SQL Server |
| **Repeatable read** | no | no | possible in the standard, not in PostgreSQL | MySQL InnoDB |
| **Serializable** | no | no | no | |

**Say this:**

"PostgreSQL uses read committed by default. In this level, each statement sees the data that was committed when that statement started. So two SELECTs in one transaction can give different results. In repeatable read, the complete transaction works on one snapshot. Serializable is the strictest: the result is always the same as some one-by-one order.

I do not increase the level for the complete application. I keep read committed, and I protect the few places that need it, with an atomic update, a row lock or a constraint. If the rule is complex and covers many rows, then I use serializable for that transaction, and I add a retry."

**The line that shows real experience:** with repeatable read and serializable, your code **must** retry. PostgreSQL stops a transaction with error `40001`, and this is normal behaviour, not a bug.

## What is a serializable schedule, and how do you test it? {intermediate}

Also asked: What is a precedence graph?

**In one line:** a schedule is the order in which the operations of many transactions run. It is conflict serializable if its precedence graph has no cycle, because then it is equal to some serial order.

**Two operations are in conflict** when all three are true: they are from different transactions, they are on the same item, and at least one of them is a write. So read and read never conflict.

**How to test it:**
1. Make one circle for each transaction.
2. For each conflict, draw an arrow from the transaction that came first to the other one.
3. If there is a cycle, it is not conflict serializable. If there is no cycle, follow the arrows to get the serial order.

```widget
db-schedule
```

Try the "Lost update" example. T1 reads before T2 writes, so T1 → T2. T2 reads before T1 writes, so T2 → T1. This is a cycle. It means T1 must be before T2, and also T2 must be before T1, which is not possible.

**Cross questions:**

**"Is a serial schedule the same as a serializable one?"** "No. Serial means they really run one after another. Serializable means they overlap, but the result is the same as a serial one."

**"What is view serializability?"** "It is a wider definition. It compares what each read sees, and who writes last. Every conflict serializable schedule is also view serializable, but not the opposite. Testing it is NP-complete, so databases do not use it."

## What are recoverable, cascadeless and strict schedules? {advanced}

**In one line:** serializable is about a correct result. Recoverable is about what happens when a transaction fails. A schedule is recoverable if a transaction commits only after the transactions it has read from.

| Type | Rule | Problem that is still possible |
|---|---|---|
| **Not recoverable** | T2 reads from T1 and commits before T1 | T1 fails, and T2 has already committed with wrong data |
| **Recoverable** | T2 commits after T1 | If T1 fails, T2 must also roll back. This is a cascading rollback |
| **Cascadeless** | T2 reads only committed data | T2 can still overwrite a value of T1 that is not committed |
| **Strict** | T2 cannot read or overwrite the value until T1 ends | None of these. Rollback is simple |

Each type is inside the one above it: strict ⊂ cascadeless ⊂ recoverable.

**Example of the worst case:** `W1(A) R2(A) C2 C1`. T1 changes a balance, T2 reads it, uses it, and commits. If T1 now fails, the value that T2 used never existed, and T2 cannot be cancelled. You can type this in the checker of the previous question.

**Say this:** "Real databases give strict behaviour for writes. A transaction holds its row locks until it commits, so nobody can overwrite an uncommitted value. And from read committed and above, nobody can read it."

## What is two-phase locking, and what is a deadlock? {intermediate}

**In one line:** in 2PL (Two-Phase Locking), a transaction first only takes locks, and after it releases the first one, it cannot take any new lock. This guarantees serializable schedules, but deadlocks can happen.

| Lock | Used for | Together with others |
|---|---|---|
| **Shared (S)** | Reading | Many transactions can have it together |
| **Exclusive (X)** | Writing | Only one, and no shared lock at the same time |

**Strict 2PL** keeps the exclusive locks until commit. This also prevents cascading rollbacks. Do not confuse 2PL with 2PC (Two-Phase Commit), which is about one transaction on many databases.

**A deadlock:**

```
A: locks wallet 1                 B: locks wallet 2
A: wants wallet 2, waits for B    B: wants wallet 1, waits for A
```

Both wait forever. The database finds this cycle, cancels one of them with an error, and the other one continues.

**Say this:**

"I cannot remove deadlocks completely, but I can make them rare. The best way is to always lock in the same order. For a transfer, I lock the wallet with the smaller id first, whoever is the sender. Then there can be no cycle. I also keep transactions short, and I retry when the database returns a deadlock error, which is `40P01` in PostgreSQL."

```sql
SELECT id FROM wallets WHERE id IN (1, 2) ORDER BY id FOR UPDATE;   -- same order for everyone
```

## What is MVCC? {advanced}

Also asked: How can PostgreSQL read without locks?

**In one line:** MVCC (Multi-Version Concurrency Control) keeps several versions of a row. A reader sees the version that belongs to its snapshot, so readers do not block writers, and writers do not block readers.

```
Row: dish 7          xmin   xmax    price
old version          100    205     200      ← created by transaction 100, replaced by 205
new version          205    -       250      ← created by transaction 205

A transaction whose snapshot was taken before 205 committed reads 200.
A transaction that starts later reads 250.
```

**Say this:**

"In PostgreSQL, an update does not overwrite the row. It creates a new version, and marks the old one with the id of the transaction that replaced it. Each query has a snapshot, and with it the database decides which version is visible. So a long report can read old data while other users update the same rows.

There is a cost. The old versions stay in the table until VACUUM removes them. If one transaction stays open for hours, VACUUM cannot remove the versions that it may still need. So the table and its indexes grow, and queries become slower. This is called bloat."

**Cross question: "Does MVCC remove all locks?"** "No. Two writers on the same row still block each other. The second one waits until the first one commits or rolls back."

## Two users buy the last item at the same time. How do you handle it? {advanced}

Also asked: Optimistic or pessimistic locking? / How do you prevent double booking?

**In one line:** do not check in one step and write in another. Make the check and the write one atomic operation, or lock the row, or use a version number.

**The wrong way:** `SELECT stock` gives 1 for both users. Both see "1 is available", and both buy.

**Way 1, atomic update. Try this first:**

```sql
UPDATE dishes SET stock = stock - 1 WHERE id = 7 AND stock > 0;
-- 1 row changed: you got it.   0 rows changed: sold out.
```

The second update waits for the first one. Then it checks `stock > 0` again on the new value, and changes 0 rows.

**Way 2, pessimistic lock,** when you need to do some logic between read and write:

```sql
BEGIN;
SELECT stock, price FROM dishes WHERE id = 7 FOR UPDATE;   -- others wait here
-- check the coupon, calculate the price ...
UPDATE dishes SET stock = stock - 1 WHERE id = 7;
COMMIT;
```

**Way 3, optimistic lock,** when a user takes a long time, like editing a form:

```sql
UPDATE dishes SET price = 250, version = version + 1 WHERE id = 7 AND version = 3;
-- 0 rows changed: someone else edited it. Show the new data and ask again.
```

| | Pessimistic | Optimistic |
|---|---|---|
| Idea | Lock first, then work | Work first, check at the end |
| Good when | Conflicts are common | Conflicts are rare |
| Cost | Others wait, deadlocks are possible | The loser must try again |

**Say this:**

"First I check if one atomic UPDATE with a condition is enough, and for stock it is. For booking a seat or a room, I use a unique constraint, so the second insert fails. If there is logic in the middle, I use SELECT FOR UPDATE and keep the transaction short. For a form that a user edits for five minutes, I use a version column, because I cannot hold a lock for five minutes."

**The next question is usually scale: "What if 50,000 people come for 100 items?"** "Then all of them wait for the same row, and the database becomes the bottleneck. I would put something in front, like a Redis counter or a queue that lets only a limited number of requests in. But the final check still stays in the database."

Go deeper: [Concurrency control](/fundamentals/concurrency-control).
