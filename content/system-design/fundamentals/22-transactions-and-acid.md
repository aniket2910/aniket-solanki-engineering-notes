---
title: Transactions, ACID & Recoverability
summary: What a transaction guarantees, how databases implement atomicity and durability (WAL), transaction states, schedules, and recoverable vs cascadeless schedules.
category: Storing Data
order: 61
---

## The problem: half-finished work

Moving ₹500 from account A to account B is two writes: subtract from A, add to B. Now imagine the server loses power **between** them. A has lost ₹500, B never received it, and the money has vanished. Or imagine two clerks doing transfers from A at the same time, each reading the old balance. Or a disk that acknowledged a write and then lost it.

Early data processing systems left these problems to each application, which meant every programmer had to invent their own recovery logic, and most got it wrong somewhere. In the 1970s, Jim Gray and others at IBM (System R) and elsewhere pulled the answer into the database itself: the **transaction**, a group of operations the system promises to treat as one indivisible unit. Theo Härder and Andreas Reuter gave the guarantees their name, **ACID**, in 1983.

The point of a transaction is to let an application pretend that **crashes don't happen halfway** and that **nobody else is touching the data**, and to let the database do the hard work of making that pretence true.

## What a transaction is

A **transaction** is a group of operations that the database treats as one unit: either all of it happens, or none of it does — even with crashes and concurrent users.

```sql
BEGIN;
UPDATE drivers SET status = 'ON_TRIP' WHERE driver_id = 7 AND status = 'AVAILABLE';
UPDATE trips   SET driver_id = 7, status = 'ASSIGNED' WHERE trip_id = 42 AND status = 'MATCHING';
INSERT INTO outbox (event, payload) VALUES ('DriverAssigned', '{...}');
COMMIT;
```

In PostgreSQL, a statement outside `BEGIN … COMMIT` runs in its own single-statement transaction (**autocommit**). `SAVEPOINT` lets you roll back part of a transaction without abandoning the rest.

## ACID

| Property | Guarantee | How databases provide it |
|---|---|---|
| **Atomicity** | All or nothing | Undo information / write-ahead log; roll back on failure |
| **Consistency** | Constraints and invariants hold before and after | Constraints, triggers, application logic |
| **Isolation** | Concurrent transactions don't see each other's half-done work | Locks or MVCC — see [concurrency control](/fundamentals/concurrency-control) |
| **Durability** | Once committed, it survives crashes | WAL flushed (fsync) at commit; replication |

> The **C** in ACID (invariants hold) is different from the **C** in CAP (every read sees the latest write). Interviewers like this distinction.

### Each letter, precisely

| Letter | Precise meaning | What it is *not* |
|---|---|---|
| **Atomicity** | On abort or crash, all of the transaction's effects are discarded | Not about concurrency. "Atomic" in multithreading means something else; here it means *abortable*. |
| **Consistency** | The transaction moves the database from one valid state to another, as defined by your rules | Mostly **your** job. The database enforces only the constraints you declared. |
| **Isolation** | Concurrent transactions behave as if run one at a time, to the degree the isolation level promises | Not always fully serial. Most databases default to a weaker level ([read committed](/fundamentals/concurrency-control)). |
| **Durability** | After `COMMIT` returns, the change survives a crash of the database process or machine | Not "can never be lost". A destroyed disk, or failover to an async replica that hadn't received it, can still lose it. |

## Write-ahead logging (WAL)

Before changing data pages, the database appends a description of the change to a sequential log and flushes it at commit. The physical details (pages, buffer pool, checkpoints, how the same log feeds replicas and CDC) are in [how databases store data](/fundamentals/storage-engines).

- **Crash recovery:** on restart, **redo** committed changes not yet in data files and **undo** uncommitted ones (ARIES-style: analysis → redo → undo).
- **Checkpoints** bound how much log must be replayed.
- **Replication** ships the same log to replicas — which is why WAL volume matters at high write rates.

### Worked example: a crash in the middle of a transfer

```
time  action                                          WAL on disk             data page in RAM
t1    BEGIN; UPDATE A: 1000 → 500                     [T1: A 1000→500]        A = 500 (dirty)
t2    UPDATE B: 200 → 700                             [T1: B 200→700]         B = 700 (dirty)
t3    COMMIT → WAL flushed with fsync                 [T1: COMMIT]            pages not yet written
t4    reply "committed" to the client
t5    ✗ power fails before the pages reach disk
t6    restart: read WAL from last checkpoint, see T1 committed → redo both changes → A=500, B=700
```

If the power had failed at t2 instead, the log would contain T1's changes but **no commit record**. Recovery treats T1 as aborted and the old values stand: A = 1000, B = 200. Either both changes exist or neither does.

### How PostgreSQL and InnoDB differ

| | PostgreSQL | MySQL InnoDB |
|---|---|---|
| Undoing an aborted transaction | New row versions are written in place in the table; the transaction is marked aborted in the commit log (`pg_xact`), so its versions are simply invisible. No undo pass is needed. | Old values are kept in an **undo log**; rollback copies them back. |
| Redo | WAL replay from the last checkpoint | Redo log replay |
| Cleanup | `VACUUM` removes dead versions later | Purge threads clean undo records |

That difference is why a huge rollback is near-instant in Postgres but can take a long time in InnoDB, and why Postgres needs vacuum.

### Durability knobs

- `synchronous_commit = off` (Postgres) acknowledges commits before the WAL flush. A crash can lose the last fraction of a second of commits, but the database stays **consistent**, not corrupt. A reasonable trade for data like analytics events; wrong for payments.
- `fsync = off` is different and dangerous: a crash can corrupt the database.
- Durability across machines comes from **replication**: synchronous replicas mean a commit is on two machines before it is acknowledged ([replication](/fundamentals/replication)).

## Transaction states

```
Active → Partially committed → Committed
   ↘            ↘
    Failed → Aborted (rolled back) → restart or kill
```

"Partially committed" means the last statement has run but the commit record isn't durable yet. A crash at that moment still aborts the transaction.

## Schedules

A **schedule** is the interleaved order of operations from concurrent transactions.

- **Serial schedule:** transactions run one after another — always correct, no concurrency.
- **Serializable schedule:** interleaved, but equivalent to *some* serial order — the gold standard of correctness.
  - **Conflict serializable:** can be turned into a serial schedule by swapping non-conflicting operations. Test: build a **precedence graph** (edge Ti → Tj when Ti's operation conflicts with and precedes Tj's); **no cycle ⇒ conflict serializable**.
  - **View serializable:** a weaker, broader notion (hard to test — NP-complete).
- **Conflicting operations:** same item, different transactions, at least one is a write (R-W, W-R, W-W).

### Worked example: the lost update as a cycle

Two refunds on balance A = 100. T1 adds 10, T2 adds 20:

```
T1: R(A)=100                 W(A)=110
T2:           R(A)=100                  W(A)=120
```

Conflicting pairs, in order:

- T1's `R(A)` before T2's `W(A)` → edge **T1 → T2**
- T2's `R(A)` before T1's `W(A)` → edge **T2 → T1**

The graph has a cycle, so the schedule is **not** conflict serializable. Sure enough, the final balance is 120, not 130: T1's refund was lost. Any serial order (T1 then T2, or T2 then T1) would have given 130.

## Recoverability

Even a serializable schedule can be unsafe if a transaction aborts after others read its data.

| Schedule type | Rule | Why |
|---|---|---|
| **Recoverable** | If Tj reads data written by Ti, Ti commits before Tj commits | Otherwise Tj committed based on data that "never existed" |
| **Cascadeless** | Transactions only read **committed** data | Avoids cascading rollbacks (one abort forcing many) |
| **Strict** | No read *or overwrite* of uncommitted data | Makes undo simple: restore the before-image |

Hierarchy: **strict ⊂ cascadeless ⊂ recoverable**. Strict two-phase locking produces strict schedules, which is why most databases use it (or MVCC equivalents).

## Where it sits

Transactions live inside **one database**. The service opens a transaction for one unit of business work, keeps it short, and commits. Anything outside that database (sending an email, calling a payment API, publishing to Kafka) is **not** part of the transaction and is not rolled back with it. That boundary is why patterns like the outbox exist.

## When you reach for a transaction

- Two or more writes must succeed together (transfer, assignment, order + order lines).
- A read decides a write ("if seats > 0 then book"), so the read and the write need isolation.
- An event must be published if and only if a change happened: write the change and an **outbox** row in one transaction.

When **not**: wrapping a slow external call or user think-time inside a transaction. It holds locks and old snapshots open, blocks vacuum, and turns a short outage elsewhere into lock pile-ups here.

## Distributed transactions

Across databases or services, ACID needs coordination. The protocols and their failure modes are covered in depth in [distributed transactions](/fundamentals/distributed-transactions).

| Approach | How | Trade-off |
|---|---|---|
| **Two-phase commit (2PC)** | Coordinator asks all to *prepare*, then *commit* | Atomic, but blocking if the coordinator dies; slow |
| **Saga** | Sequence of local transactions with compensating actions | Available and scalable, but intermediate states are visible |
| **Outbox + idempotent consumers** | Commit the change and an event row together; publish later | Avoids dual writes; eventual consistency |

> **Say:** *"I keep the assignment in one database transaction by putting the driver and trip on the same shard; across services I use a saga with compensations instead of 2PC."*

## Failure modes in production

- **Idle in transaction.** Application code opens a transaction, then waits on an HTTP call. Locks and the old snapshot are held the whole time; vacuum can't clean up and tables bloat.
- **Ignoring serialization failures.** At higher isolation levels the database aborts some transactions with a retryable error. Code that doesn't retry surfaces it as a 500.
- **Dual writes.** Writing to the database and then publishing to Kafka separately: a crash between the two leaves them disagreeing. Use the outbox or [CDC](/fundamentals/change-data-capture).
- **Async replica failover.** A commit acknowledged by the primary but not yet shipped to the replica is lost when the replica is promoted.
- **Very large transactions.** Deleting 50 million rows in one transaction holds locks for a long time and produces a burst of WAL that replicas must replay. Batch it.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "ACID consistency means every read sees the latest write." | That's CAP's C (linearisability). ACID's C means your declared invariants hold. |
| "COMMIT means the rows are written to the data files." | It means the **log** is flushed. Data pages are written later; the log makes that safe. |
| "Wrapping code in a transaction prevents all race conditions." | Only up to the isolation level. At read committed, read-modify-write can still lose updates. |
| "Rolling back undoes everything the request did." | It undoes database changes only. Emails sent and APIs called stay done. |
| "Durable means the data can never be lost." | It survives a crash of that machine. Disk loss or async failover can still lose it; that's what replication and backups are for. |
| "A single statement doesn't need a transaction." | Every statement already runs in one (autocommit). You need an explicit transaction when *several* statements must be atomic. |

## Interview questions

### Q: Why, from first principles, do we need atomicity? Can't the application just do the two writes carefully?
The process can crash, lose its connection, or be killed between any two instructions, and no amount of care in application code prevents that. After a crash, only something that recorded the intent before acting (the log) can tell whether the work finished. Atomicity puts that log and the recovery logic in one well-tested place instead of every application.

### Q: How does a database guarantee durability if it hasn't written the data pages yet?
The commit isn't acknowledged until the log record is flushed to disk. After a crash, the database replays the log to rebuild the committed changes.

### Q: Walk me through what happens when Postgres crashes in the middle of a transaction.
On restart it finds the last checkpoint and replays the WAL forward from there, reapplying every logged change to the pages. Transactions with a commit record are now fully present. Transactions without one are marked aborted, so the row versions they wrote are invisible to everyone and later cleaned up by vacuum.

### Q: How do you test whether a schedule is conflict serializable?
Draw the precedence graph from conflicting operation pairs. If it has no cycle, the schedule is conflict serializable, and a topological order gives the equivalent serial order.

### Q: Recoverable vs cascadeless?
Recoverable only requires commit order to follow read-from dependencies; you may still need cascading aborts. Cascadeless forbids reading uncommitted data, so one abort never forces others.

### Q: Why put the outbox insert in the same transaction as the business change?
Because then they commit or abort together: you can never have an order without its event, or an event for an order that was rolled back. A separate relay reads committed outbox rows and publishes them, retrying until it succeeds, so delivery is at-least-once and consumers must be idempotent.

### Q: Why are long-running transactions harmful in Postgres?
They hold row locks that block other writers, and their old snapshot prevents vacuum from removing dead row versions anywhere in the database, so tables and indexes bloat. Keep transactions short and never wait on external calls inside one.

### Q: Why avoid 2PC in microservices?
It couples availability of all participants (one slow service blocks everyone holding locks) and the coordinator is a blocking point of failure. Sagas trade atomic visibility for availability.

## Interview soundbites

- "Commit returns only after the WAL is fsynced — that's durability."
- "No cycle in the precedence graph means the interleaving is safe."
- "Across services I don't do 2PC; I do a saga with compensating actions."
- "The change and its event go in one transaction via an outbox, so they can't disagree."
- "Transactions stay short: no network calls between BEGIN and COMMIT."

## Further reading

- Jim Gray, *The Transaction Concept: Virtues and Limitations* (1981).
- Härder & Reuter, *Principles of Transaction-Oriented Database Recovery* (1983): where "ACID" comes from.
- Mohan et al., *ARIES: A Transaction Recovery Method* (1992).
- Silberschatz, Korth & Sudarshan, *Database System Concepts*: transactions and recovery system chapters.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 7 (Transactions).
- PostgreSQL documentation: "Reliability and the Write-Ahead Log".
- Related: [Storage engines & WAL](/fundamentals/storage-engines), [Concurrency control](/fundamentals/concurrency-control), [Distributed transactions](/fundamentals/distributed-transactions).
