---
title: Concurrency Control, Isolation Levels & Locking
summary: The anomalies concurrent transactions cause, isolation levels, two-phase locking, MVCC, timestamp ordering, optimistic vs pessimistic control, and deadlocks.
category: Storing Data
order: 62
---

## The problem: two correct programs, one wrong answer

A wallet has ₹100. Two refunds arrive at the same moment, one for ₹10 and one for ₹20. Each request runs the same, perfectly reasonable code:

```
balance = SELECT balance FROM wallets WHERE id = 1;   -- reads 100
UPDATE wallets SET balance = balance_read + amount;    -- writes 110 or 120
```

```
time   Request T1 (+10)          Request T2 (+20)
t1     read balance = 100
t2                               read balance = 100
t3     write 110
t4                               write 120          ← T1's refund is gone
```

The final balance is 120. It should be 130. Each program is correct on its own; the bug exists only in the **interleaving**. This is the **lost update**, and it is the original reason concurrency control exists.

The easy fix is to run transactions one at a time. That's correct, but a database serving thousands of requests per second would then use one CPU core and wait on every disk read in turn. **Concurrency control** is how databases let transactions overlap for performance while keeping the result **as if** they ran one by one. The theory (serializability, two-phase locking) came out of IBM's System R work in the 1970s, notably Eswaran, Gray, Lorie and Traiger's 1976 paper.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Serializable** | The outcome equals *some* serial order of the transactions | Not "runs one at a time". Transactions still overlap. |
| **Isolation level** | Which anomalies the database promises to prevent | Not a performance setting only. Lower levels let real bugs through. |
| **Snapshot** | A consistent view of committed data as of one moment | Not a copy of the data. It's a rule for which row versions are visible. |
| **Pessimistic control** | Prevent conflicts by locking before access | Not necessarily slow. Uncontended locks are cheap. |
| **Optimistic control** | Allow conflicting work, detect conflicts at commit, retry the loser | Not lock-free in the database. The final write still takes a row lock briefly. |

## Anomalies

| Anomaly | What happens | Example |
|---|---|---|
| **Dirty read** | Read data another transaction hasn't committed | See a fare that's later rolled back |
| **Non-repeatable read** | Same row read twice gives different values | Balance changes mid-transaction |
| **Phantom read** | Same query returns new rows | "Available drivers in cell X" grows between two reads |
| **Lost update** | Two read-modify-writes; one overwrites the other | Two refunds both read balance 100 and write 100−x |
| **Write skew** | Two transactions read overlapping data and write different rows, together breaking an invariant | Two doctors both go off-call because each saw the other on call |

### Write skew, step by step

The rule: at least one doctor must be on call. Alice and Bob are both on call, and both feel unwell.

```
T1 (Alice)                                  T2 (Bob)
SELECT count(*) FROM on_call → 2            SELECT count(*) FROM on_call → 2
"2 ≥ 2, safe for me to leave"               "2 ≥ 2, safe for me to leave"
DELETE FROM on_call WHERE doc='Alice'       DELETE FROM on_call WHERE doc='Bob'
COMMIT                                      COMMIT
→ nobody is on call
```

Neither transaction touched the row the other wrote, so row locks on the written rows never conflict. Snapshot isolation lets this through. Only serializable isolation, or making the conflict concrete (lock a shared row, or a constraint), prevents it. The same shape appears in double-booking a meeting room (both check "no booking for 3 pm", both insert) and in claiming a username without a unique constraint.

## Isolation levels (SQL standard)

| Level | Dirty read | Non-repeatable | Phantom | Notes |
|---|---|---|---|---|
| Read uncommitted | possible | possible | possible | Rarely used |
| **Read committed** | ✗ | possible | possible | PostgreSQL / Oracle default |
| **Repeatable read** | ✗ | ✗ | possible* | MySQL InnoDB default; Postgres RR is snapshot isolation (no phantoms, but write skew possible) |
| **Serializable** | ✗ | ✗ | ✗ | Correct for everything; more aborts/retries |

The standard defines levels only by these three anomalies, which is why lost update and write skew don't appear as columns: real databases differ on them.

| Level in PostgreSQL | Snapshot taken | Lost update | Write skew |
|---|---|---|---|
| Read committed | Fresh snapshot **per statement** | Possible with read-then-write in app code. A single `UPDATE … SET n = n + 1` is safe. | Possible |
| Repeatable read | One snapshot for the **whole transaction** | Prevented: the second writer gets `could not serialize access due to concurrent update` and must retry | Possible |
| Serializable (SSI) | One snapshot plus dependency tracking | Prevented | Prevented: one transaction aborts with a serialization failure |

MySQL InnoDB's repeatable read is not the same thing: plain `SELECT`s read a snapshot, but `UPDATE` and locking reads act on the **latest** committed row, and it does not detect lost updates for you. Same name, different behaviour, so check the database.

**Pick per operation:** most reads are fine at read committed; protect invariants (no double booking, no negative balance) with **row locks, conditional updates, unique constraints, or serializable isolation**.

## MVCC (multi-version concurrency control)

Writers create new row versions; readers see a **snapshot** as of their start time. **Readers never block writers and writers never block readers.**

- Used by PostgreSQL, MySQL InnoDB, Oracle, CockroachDB.
- Costs: old versions must be cleaned up (Postgres `VACUUM`), long-running transactions hold back cleanup and bloat tables.
- Snapshot isolation still allows **write skew**; Postgres "serializable" adds SSI (serializable snapshot isolation) to detect it.

### How PostgreSQL does it

Every row version (tuple) carries two hidden fields:

| Field | Meaning |
|---|---|
| `xmin` | ID of the transaction that created this version |
| `xmax` | ID of the transaction that deleted or replaced it (0 if still live) |

A **snapshot** records which transaction IDs had committed when it was taken. A version is visible to you if its `xmin` committed before your snapshot and its `xmax` is empty, aborted, or committed after your snapshot.

```
UPDATE wallets SET balance = 110 WHERE id = 1;   -- by transaction 501

before:  (xmin=400, xmax=0)    id=1 balance=100
after:   (xmin=400, xmax=501)  id=1 balance=100   ← old version, still visible to older snapshots
         (xmin=501, xmax=0)    id=1 balance=110   ← new version, visible once 501 commits
```

- An `UPDATE` is really "insert a new version, mark the old one dead". That's why readers never wait: they just read whichever version their snapshot can see.
- **Writers still lock.** Two transactions updating the same row conflict; the second waits for the first to commit or abort. At read committed it then re-checks its `WHERE` clause against the new version, which is what makes `UPDATE … WHERE status = 'MATCHING'` safe as a guard.
- **VACUUM** removes versions no snapshot can see any more. A transaction left open for hours keeps every version created since it started alive, across the whole database.
- Transaction IDs are 32-bit, so vacuum also **freezes** old rows to prevent ID wraparound. Disabling autovacuum eventually forces the database to stop accepting writes to protect itself.

## Pessimistic control: locking

- **Shared (S)** lock for reads, **exclusive (X)** for writes. S is compatible with S; X with nothing.
- **Two-phase locking (2PL):** a *growing* phase (acquire locks) then a *shrinking* phase (release). Guarantees conflict-serializable schedules.
- **Strict 2PL:** hold X locks until commit → strict, cascadeless schedules. What most databases do.
- **Granularity:** row, page, table; **intention locks** (IS, IX) let a table lock coexist with row locks efficiently.
- In SQL: `SELECT ... FOR UPDATE` takes row X locks; `FOR UPDATE SKIP LOCKED` is great for job queues in Postgres.

### Row locks in PostgreSQL

| Clause | Blocks | Use |
|---|---|---|
| `FOR UPDATE` | Other `FOR UPDATE`, updates and deletes of the row | Read-modify-write on a row you'll change |
| `FOR NO KEY UPDATE` | Similar, but doesn't block foreign-key checks | Updates that don't touch the key (what a plain `UPDATE` takes) |
| `FOR SHARE` | Writers, not other sharers | "This row must not change until I commit" |
| `NOWAIT` | Fails immediately instead of waiting | Interactive paths that should not queue |
| `SKIP LOCKED` | Silently skips locked rows | Work queues |

Fixing the refund example pessimistically:

```sql
BEGIN;
SELECT balance FROM wallets WHERE id = 1 FOR UPDATE;   -- T2 waits here until T1 commits
UPDATE wallets SET balance = 110 WHERE id = 1;
COMMIT;
```

Or, simpler, let the database do the arithmetic atomically: `UPDATE wallets SET balance = balance + 10 WHERE id = 1`.

### Job queues with SKIP LOCKED

Several workers want to pull jobs from one table without two of them taking the same job and without queueing behind each other:

```sql
BEGIN;
SELECT id, payload FROM jobs
WHERE status = 'queued' AND run_at <= now()
ORDER BY run_at
LIMIT 10
FOR UPDATE SKIP LOCKED;          -- each worker gets a different 10 rows, nobody waits
-- process the jobs …
UPDATE jobs SET status = 'done' WHERE id = ANY($1);
COMMIT;
```

If a worker crashes, its transaction aborts, the locks are released and the jobs become visible again: automatic retry. The catch is that the transaction stays open while the jobs are processed. For slow jobs, **claim and commit** instead: `UPDATE … SET status='running', locked_until = now() + interval '5 minutes' … RETURNING`, process outside the transaction, and let a sweeper requeue rows whose lease expired. A partial index `ON jobs (run_at) WHERE status = 'queued'` keeps the claim query fast. This is a solid queue for moderate throughput; past that, a real broker ([message queues](/fundamentals/message-queues-and-kafka)) is the better tool.

## Optimistic control

Don't lock; **check at write time** that nothing changed.

```sql
UPDATE trips SET status='ASSIGNED', driver_id=7, version = version + 1
WHERE trip_id = 42 AND version = 3;   -- 0 rows updated → someone else won; retry or 409
```

| | Pessimistic (locks) | Optimistic (versions) |
|---|---|---|
| Best when | Conflicts are frequent | Conflicts are rare |
| Cost | Waiting, deadlocks | Retries on conflict |
| Example | Bank transfer on a hot account | Editing a profile; assigning a trip |

Optimistic control also works across a user's **think time**: load a form with `version = 3`, let the user edit for two minutes holding no locks, and reject the save if the version moved. HTTP's `ETag` and `If-Match` headers are the same idea at the API layer ([API design](/fundamentals/api-design)).

## Timestamp ordering

Each transaction gets a timestamp; operations that would violate timestamp order are aborted and restarted. **Thomas' write rule** ignores obsolete writes. No deadlocks, but more restarts. Distributed databases use variants (e.g. Spanner's TrueTime, hybrid logical clocks); see [time, clocks & ordering](/fundamentals/time-clocks-and-ordering).

## Deadlocks

T1 holds A and waits for B; T2 holds B and waits for A.

| Strategy | How |
|---|---|
| **Detection** | Wait-for graph; abort a victim when there's a cycle (what Postgres/MySQL do) |
| **Prevention** | Acquire locks in a global order (e.g. always by ascending ID) |
| **Wait-die / wound-wait** | Timestamp-based rules for who waits and who aborts |
| **Timeouts** | Give up after N ms |

A concrete case: transfer A→B locks A then B, while transfer B→A at the same moment locks B then A. Postgres waits `deadlock_timeout` (1 second by default), runs detection, finds the cycle and aborts one transaction with a deadlock error. The application must catch it and retry. Sorting the two account IDs and always locking the lower one first removes the cycle entirely.

> **Say:** *"I lock rows in a consistent order — lower driver ID first — so transfers can't deadlock."*

## Where it sits

Concurrency control runs **inside the database** on every transaction. Your choices live in the service: which isolation level, which statements take locks, and how failures are retried. Retries are part of the design: serialization failures and deadlocks are normal, retryable outcomes, not crashes.

## Choosing a technique

| Situation | Technique | Why |
|---|---|---|
| Increment a counter or balance | Atomic `UPDATE … SET n = n + ?` | One statement, no read-modify-write gap |
| Claim something once (trip, seat, coupon) | Conditional update `WHERE status = 'FREE'` or a unique constraint | Zero rows affected tells you that you lost |
| Read, think, then write one row | `SELECT … FOR UPDATE` or a version column | Lock if contention is high, version if low |
| Invariant across several rows (on-call, room bookings) | Serializable isolation, an exclusion constraint, or lock a shared parent row | Row locks on written rows can't see write skew |
| Many workers, one job table | `FOR UPDATE SKIP LOCKED` | No double processing, no waiting |
| Across services or databases | Leases with fencing tokens, idempotency keys | No shared lock manager exists |

## Distributed locks

Outside one database (e.g. "only one worker processes this job"), use leases in Redis (`SET key val NX PX 30000`) or a consensus store (etcd/ZooKeeper). Leases can expire while the holder is paused, so protect the real resource with a **fencing token** or a conditional write. See [Redis](/fundamentals/redis) and [consensus & leader election](/fundamentals/consensus-and-leader-election).

## Failure modes in production

- **Read-modify-write in ORM code** at read committed: loads an object, changes a field, saves. Lost updates under load, invisible in tests.
- **Serialization failures not retried**, so switching to serializable "breaks" the app. Retrying the whole transaction is part of using it.
- **Hot rows.** Every request updates the same counter row, so they queue on its lock. Shard the counter or aggregate asynchronously.
- **Long transactions** blocking vacuum, causing bloat, and holding locks that pile up behind them.
- **Lock queues behind DDL.** An `ALTER TABLE` waiting for a lock blocks every later query on that table; set `lock_timeout` for migrations.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Serializable means transactions run one at a time." | They overlap; the database only guarantees the result matches *some* serial order, aborting transactions where it can't. |
| "MVCC means there are no locks." | Readers don't lock, but two writers on the same row still wait for each other. |
| "Repeatable read means the same thing in every database." | Postgres RR is snapshot isolation and prevents lost updates; MySQL RR behaves differently for writes. |
| "SELECT then UPDATE inside a transaction is safe." | Not at read committed. Use `FOR UPDATE`, an atomic update, or a version check. |
| "Optimistic locking is always faster." | Under heavy contention most attempts fail and retry, doing more work than waiting on a lock would. |
| "A deadlock is a database bug." | It's a normal consequence of locking in different orders. The database breaks it; the app retries. |

## Interview questions

### Q: Why, from first principles, can't we just lock the whole table for each transaction?
That gives correctness by running transactions serially, but throughput collapses to one transaction at a time, and every slow transaction stalls all others. Concurrency control exists to allow overlap wherever operations don't conflict (different rows, or reads alongside writes under MVCC) and to serialise only the parts that do.

### Q: How do you prevent two drivers being assigned the same trip?
A conditional update — `UPDATE … WHERE trip_id = ? AND status = 'MATCHING'` — inside a transaction that also flips the driver's status conditionally. If either affects zero rows, roll back. No long-held locks, and correct under any concurrency.

### Q: Walk me through what happens when two transactions update the same row in Postgres.
The first writes a new row version and holds the row lock. The second blocks on that lock. If the first aborts, the second proceeds normally. If it commits, then at read committed the second re-evaluates its WHERE clause against the new version and updates it if it still matches; at repeatable read or serializable it fails with a serialization error and the application retries.

### Q: What anomaly does snapshot isolation still allow?
Write skew: two transactions read the same snapshot and write different rows, jointly breaking an invariant. Fix with serializable isolation, materialising the conflict (lock a shared row), or a constraint.

### Q: Why does MVCC need vacuuming?
Updates leave old row versions behind for readers that may still need them. Once no transaction can see them, they must be removed or tables bloat and indexes slow down.

### Q: How would you build a job queue on Postgres?
A jobs table with a status and run time, and workers that claim batches with `SELECT … FOR UPDATE SKIP LOCKED`, so each worker gets different rows without waiting. For long jobs, claim by setting a lease (`locked_until`) and commit, then process, with a sweeper requeuing expired leases. A partial index on queued rows keeps the claim fast.

### Q: Optimistic or pessimistic for a flash sale on 100 items?
Contention is extreme, so optimistic would spin on retries. Use an atomic decrement (`UPDATE stock SET n = n - 1 WHERE id = ? AND n > 0`), a Redis counter with a durable follow-up, or a queue that serialises orders per item.

### Q: How do you avoid deadlocks in money transfers?
Always lock the two accounts in a fixed order (for example, lower account ID first), so no two transfers can each hold what the other needs. Keep transactions short, and still catch the deadlock error and retry, since other code paths may lock differently.

## Interview soundbites

- "Readers don't block writers under MVCC; I only reach for row locks to protect invariants."
- "Optimistic concurrency for low-contention updates, atomic conditional updates for hot counters."
- "A Redis lock is an optimisation; the database constraint is the guarantee."
- "Serialization failures are a normal outcome, so the transaction is wrapped in a retry loop."
- "Workers claim jobs with SKIP LOCKED, so they never block each other or double-process."

## Further reading

- Eswaran, Gray, Lorie & Traiger, *The Notions of Consistency and Predicate Locks in a Database System* (1976).
- Berenson et al., *A Critique of ANSI SQL Isolation Levels* (1995): why the standard's definitions are incomplete.
- Cahill, Röhm & Fekete, *Serializable Isolation for Snapshot Databases* (2008): the basis of Postgres SSI.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 7 (Transactions: weak isolation levels and serializability).
- Silberschatz, Korth & Sudarshan, *Database System Concepts*: concurrency control chapter.
- PostgreSQL documentation: "Concurrency Control" (MVCC, transaction isolation, explicit locking) and "Routine Vacuuming".
- Related: [Transactions & ACID](/fundamentals/transactions-and-acid), [CAP & consistency models](/fundamentals/cap-pacelc-consistency).
