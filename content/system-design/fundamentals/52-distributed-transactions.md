---
title: Distributed Transactions — 2PC, Sagas, TCC & the Outbox
summary: Why one atomic change across two databases, shards or services is hard, how two-phase commit works step by step and why it blocks, where 2PC is fine (Spanner, Kafka), and the patterns used between services instead: sagas, reservations (TCC), the outbox, idempotency keys and designing the transaction away.
category: Distributed Systems
order: 84
---

## The problem: one change, two places

Inside one database, a transaction is a solved problem. You write `BEGIN … COMMIT`, and the engine's write-ahead log makes the whole thing atomic: either every row changes or none does ([transactions & ACID](/fundamentals/transactions-and-acid)).

The trouble starts when the data that must change together lives in **two places that each have their own log**:

| Situation | What must happen together |
|---|---|
| **Money transfer across shards** | Debit ₹500 from Riya (shard 3) and credit ₹500 to Arjun (shard 7) |
| **Order + payment in microservices** | Order service marks the order `PAID` and payment service captures the card |
| **Booking** | Reserve the flight seat, the hotel room and charge the card, or do none of it |
| **Database + message broker** | Save the order row *and* publish `OrderPlaced` to Kafka |

Each system can commit or abort on its own. Nothing stops one from committing while the other crashes. A crash in the middle of the transfer leaves ₹500 debited and never credited: money has vanished.

The first serious answer came from the database world in the late 1970s. Jim Gray described **two-phase commit (2PC)** in his 1978 notes on database operating systems, and it became the standard way for a coordinator to get several databases to agree on one outcome. That's the same agreement problem as in [consensus](/fundamentals/consensus-and-leader-election), but with a stricter rule: **every** participant must agree, not just a majority.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Distributed transaction** | One logical transaction whose writes span several independent resource managers (databases, shards, brokers) and must be atomic as a whole | Not "a transaction on a replicated database". Replicas of the *same* data are a replication problem ([replication](/fundamentals/replication)). |
| **Atomic commitment** | All participants commit, or all abort. No mix. | Not isolation. Atomicity says nothing about what other transactions can see midway. |
| **Coordinator** (transaction manager) | The node that runs the protocol, collects votes and decides | Not necessarily a separate service. Often one of the participating databases plays the role. |
| **Participant** (resource manager) | A database or broker that holds part of the transaction's writes | |
| **In doubt** (uncertain) | A participant that voted *yes* but hasn't heard the decision. It may neither commit nor abort on its own. | Not "failed". It's healthy and waiting. |
| **Saga** | A sequence of local transactions, each with a **compensating** action that semantically undoes it if a later step fails | Not a rollback. A compensation is a new forward action (a refund), and others may have seen the intermediate state. |
| **Compensation** | A business-level undo: refund a charge, release a seat, send a "sorry, cancelled" email | Not a database `ROLLBACK`; the original change was committed and visible. |

## Two-phase commit, step by step

### The protocol

```
            Coordinator                    Participant A        Participant B
                 │ ── PREPARE ─────────────────▶ │                   │
                 │ ── PREPARE ───────────────────┼─────────────────▶ │
                 │                     write prepare record    write prepare record
                 │                     (fsync), KEEP LOCKS     (fsync), KEEP LOCKS
                 │ ◀───────────── YES ─────────── │                   │
                 │ ◀───────────── YES ────────────┼────────────────── │
   write COMMIT decision to its log (fsync)   ← the commit point
                 │ ── COMMIT ──────────────────▶ │                   │
                 │ ── COMMIT ────────────────────┼─────────────────▶ │
                 │                     commit, release locks   commit, release locks
                 │ ◀───────────── ACK ─────────── │ ◀──────── ACK ─── │
   write END record (can forget the transaction)
```

1. **Execute.** The application runs its writes on each participant as normal, taking row locks.
2. **Prepare (phase 1).** The coordinator asks every participant: "Can you promise to commit?" A participant that answers yes must first make that promise **durable**: it writes all the transaction's changes and a *prepared* record to its log and fsyncs. From now on it must be able to commit even if it crashes and restarts. It **keeps holding its locks**.
3. **Vote.** Each participant replies **yes** (prepared) or **no** (it hit a constraint violation, deadlock or crash, so it aborts locally).
4. **Decide.** If every vote is yes, the coordinator writes **COMMIT** to its own log and fsyncs. This write is the **commit point**: the transaction is now committed, even though no participant knows yet. Any no vote, or a timeout waiting for a vote, means ABORT.
5. **Commit (phase 2).** The coordinator sends the decision to every participant and **keeps retrying forever** until each acknowledges. Participants apply the decision and release their locks.
6. **Forget.** Once all acks arrive, the coordinator writes an end record and can drop the transaction from memory.

The trick is the **two promises**: a participant's yes is irrevocable, and the coordinator's logged decision is irrevocable. Between them, there's never a moment where a crash can lead to a mixed outcome.

### A worked example with numbers

Transfer ₹500 from Riya (shard 3) to Arjun (shard 7), in one data centre where a round trip is about 0.5 ms and an fsync about 1 ms.

| Step | Shard 3 | Shard 7 | Elapsed |
|---|---|---|---|
| Execute | `balance = 2,000 − 500` → 1,500, lock Riya's row | `balance = 300 + 500` → 800, lock Arjun's row | ~1 ms |
| Prepare + vote | Log prepared, fsync, vote yes | Log prepared, fsync, vote yes | +1.5 ms |
| Decide | | | Coordinator fsyncs COMMIT: +1 ms |
| Commit | Commit, unlock | Commit, unlock | +1.5 ms |

Roughly **two extra round trips and three extra fsyncs on the critical path**, and both rows stay locked for the whole ~5 ms instead of ~1 ms. On a single shard the same transfer would be one local commit. Across regions, with 70 ms round trips, the lock is held for well over 140 ms, and every other transaction touching Riya's account queues behind it.

### What happens when things fail

| Failure | What the protocol does | Outcome |
|---|---|---|
| Participant crashes **before voting** | Coordinator times out waiting for its vote and decides ABORT | Safe. The other participant rolls back and releases locks. |
| Participant votes **no** | Coordinator decides ABORT | Safe and fast |
| Participant crashes **after voting yes** | On restart it finds the prepared record in its log, re-acquires the locks and **asks the coordinator** for the decision | Safe. It's in doubt until it hears back. |
| Coordinator crashes **before logging the decision** | On restart it finds no decision, so it aborts (presumed abort) | Safe |
| Coordinator crashes **after logging COMMIT** | On restart it reads COMMIT from its log and re-sends it | Safe; participants just wait a bit longer |
| Coordinator crashes **after participants voted yes, and stays down** | Every participant is in doubt. It can't commit (maybe someone voted no) and can't abort (maybe the coordinator logged COMMIT). It must **wait, holding its locks**. | **Blocked.** Rows stay locked until the coordinator returns or an operator intervenes. |
| Network partition between coordinator and a prepared participant | Same as above for that participant | Blocked on that side |

### Why 2PC is called a blocking protocol

The last two rows are the famous weakness. After voting yes, a participant has **given away its right to decide**. If the coordinator disappears, the participant can't safely make progress, and the locks it holds block every other transaction on those rows. Participants can ask each other (if anyone saw an abort or a commit, everyone can follow), but if all of them voted yes and none heard the decision, only the coordinator knows.

In practice this produces the operator's nightmare: **orphaned prepared transactions** holding locks after a coordinator crash. XA implementations let an administrator force a **heuristic** commit or rollback, which breaks atomicity if they guess wrong.

### Three-phase commit

**3PC** (Dale Skeen, 1981) adds a *pre-commit* phase between voting and committing, so that a participant that knows everyone voted yes can finish the commit on its own after a timeout. It's non-blocking **only if network delays are bounded and nodes fail by crashing cleanly**. Under a real network partition, the two sides can time out into different decisions, which is worse than blocking. So 3PC is a textbook topic, almost never used in production. The real fix is to make the coordinator itself fault-tolerant, which is what the next section describes.

### XA: 2PC as a standard

**XA** (X/Open, 1991) is the standard interface that lets a transaction manager drive 2PC across heterogeneous resources: two different databases, or a database and a message broker. Java's JTA, MySQL `XA START … XA PREPARE … XA COMMIT` and PostgreSQL's `PREPARE TRANSACTION` / `COMMIT PREPARED` all speak it.

XA works, but it has well-known costs: the coordinator is often the application server itself (a single point of failure), every resource must support XA, the lowest common denominator limits features (no deadlock detection across systems, no SSI across systems), and prepared transactions that outlive their coordinator hold locks indefinitely. Most modern microservice stacks avoid it.

## Where 2PC works well: replicated participants

2PC blocks because one node (the coordinator) is a single point of failure for the decision. **Replace each single node with a consensus group** and that weakness goes away:

```
 Coordinator = Raft/Paxos group (leader + 2 followers)
      │  PREPARE / COMMIT
      ├────▶ Participant shard 3 = Raft group
      └────▶ Participant shard 7 = Raft group
 The decision and every prepared record are replicated to a majority.
 If the coordinator's leader dies, a follower takes over within seconds and knows the decision.
```

| System | How it uses 2PC |
|---|---|
| **Google Spanner** | Cross-shard transactions use 2PC where each participant is a Paxos group; one participant group's leader acts as coordinator. Combined with TrueTime for ordering ([clocks](/fundamentals/time-clocks-and-ordering)). |
| **CockroachDB, YugabyteDB, TiDB** | 2PC-style commit over Raft ranges, with a transaction record stored in the database itself so any node can find the decision |
| **Kafka transactions** | A transaction coordinator (backed by a replicated internal topic, `__transaction_state`) runs 2PC across partitions: it logs prepare, then writes commit markers into every partition touched. This is how exactly-once stream processing works ([Kafka](/fundamentals/message-queues-and-kafka)). |

The latency cost remains (extra round trips, locks held longer), so even these systems are fastest when a transaction touches **one** shard. But the blocking problem is gone, because "the coordinator is down" now means "a majority of its replicas is down".

## Across services: sagas, reservations and the outbox

Between independently owned services you usually **can't** use 2PC: services don't expose prepare/commit, they use different databases, and holding locks across a network call to a payment provider for seconds is unacceptable. Instead you give up atomic isolation and design for **eventual** atomicity.

### Sagas

A saga (Garcia-Molina and Salem, 1987) splits the work into **local transactions**, each committed immediately, plus a **compensation** for each step.

```
 Forward:  T1 Create order (PENDING) ─▶ T2 Reserve stock ─▶ T3 Charge card ─▶ T4 Mark order CONFIRMED
                                                                  │
                                                       card declined ✗
                                                                  ▼
 Backward: C1 Mark order CANCELLED ◀──────── C2 Release stock ◀──┘
```

| Style | How | Use when |
|---|---|---|
| **Orchestration** | A saga orchestrator (a workflow engine such as Temporal, AWS Step Functions, or a state machine in the order service) calls each step and the compensations | Several steps, branching logic, you want one place to see the saga's state |
| **Choreography** | Each service reacts to the previous service's event and emits its own ([event-driven architecture](/fundamentals/event-driven-architecture)) | Two or three steps, loosely coupled teams |

Rules that make sagas correct:

- **Compensations must be retried until they succeed** and must be idempotent. "Refund failed" isn't an option; you retry or escalate to a human.
- **Order steps by risk.** Put steps that are likely to fail (validation, stock reservation) first and hard-to-undo steps (charging a card, sending an email) last. An irreversible step (an email already sent) is a *pivot*: after it, the saga can only go forwards.
- **Persist saga state**, so a crashed orchestrator resumes where it left off.

### Saga isolation: the missing "I"

A saga is ACD without I. Between T1 and T4, other requests can see the half-finished order, and a compensation can undo something another transaction already relied on. Countermeasures:

| Countermeasure | How | Example |
|---|---|---|
| **Semantic lock** | Mark records as in-flight with a status, and make other operations respect it | Order is `PENDING` until the saga finishes; the "ship" job ignores `PENDING` orders; a second cancel request is rejected |
| **Commutative updates** | Design updates so their order doesn't matter | `balance += 500` and `balance −= 200` commute; "set balance = 1,800" doesn't |
| **Version check (optimistic)** | Each step re-reads and checks a version before acting | Compensation releases the seat only if `seat.held_by = this_saga` |
| **Reread value** | Re-validate assumptions before an irreversible step | Re-check the price before charging |
| **Pessimistic ordering** | Do the risky reads late and the commits in an order that minimises exposure | Reserve before charging, charge last |

### TCC: try, confirm, cancel (the reservation pattern)

TCC makes each step an explicit **reservation with an expiry**, which is how humans already do it.

```
 Try:     Hold seat 14C for booking B-91 until 10:10        (seat is HELD, nobody else can take it)
 Confirm: Payment succeeded → seat 14C BOOKED for B-91
 Cancel:  Payment failed, or 10:10 passes → seat 14C FREE again
```

It's 2PC's prepare phase rebuilt at the business level, with one key difference: **the hold expires on its own**, so a crashed coordinator can't block anyone forever. Ticketing, hotel booking, inventory holds and card authorisations (authorise now, capture later, auto-void after some days) all work this way. Pat Helland's essay *Life beyond Distributed Transactions* (2007) argues for exactly this style of tentative operations between entities.

### The outbox: database + message atomically

The most common "distributed transaction" isn't between two databases. It's **writing a row and publishing an event**. Doing both naively fails either way:

| Order | Crash between the two | Result |
|---|---|---|
| Write DB, then publish | Crash after commit | Order exists, no event: downstream never hears about it |
| Publish, then write DB | Crash after publish | Event announces an order that doesn't exist |

The **transactional outbox** fixes it with one local transaction:

```
BEGIN;
  INSERT INTO orders (...);
  INSERT INTO outbox (event_id, type, payload) VALUES (..., 'OrderPlaced', ...);
COMMIT;
-- a relay (poller or CDC on the WAL, e.g. Debezium) publishes outbox rows to Kafka, then marks them sent
```

The relay may publish an event twice (crash after publish, before marking), so consumers must be **idempotent**, deduplicating on `event_id`. Reading the outbox from the WAL is covered in [change data capture](/fundamentals/change-data-capture). The mirror image on the consumer side is the **inbox**: record processed `event_id`s in the same local transaction as the side effect.

## Avoiding distributed transactions by design

The best distributed transaction is the one you didn't need. Before reaching for 2PC or a saga, try:

| Technique | How | Example |
|---|---|---|
| **Co-locate by shard key** | Choose the shard key so data changed together lives together ([database scaling](/fundamentals/database-scaling)) | Shard by `tenant_id`: all of one shop's orders, stock and invoices are on one shard, so a local transaction suffices |
| **Single owner per entity** | Each piece of state has exactly one service that writes it; others send it commands | Only the wallet service changes balances; a transfer is one transaction inside it |
| **Ledger instead of balances** | Record an immutable transfer entry in one place, derive balances from it | Write one `transfers` row on the ledger shard; credit and debit are both derived from it |
| **Escrow / quota splitting** | Pre-split a shared counter so each node can decide locally | 10,000 concert tickets split as 2,500 per region; regions rebalance leftovers occasionally |
| **Accept eventual consistency** | Ask whether the business truly needs both changes at the same instant | "Points appear within a minute of purchase" is fine; no need for atomicity with the payment |

## Idempotency: exactly-once effects over at-least-once delivery

Every pattern above retries: 2PC re-sends COMMIT, sagas retry steps, outbox relays re-publish. Retries are only safe if repeating an operation has **the same effect as doing it once**. Networks can't give exactly-once *delivery*, but you can build exactly-once *effects*.

The standard tool is the **idempotency key**, popularised by payment APIs such as Stripe:

```
POST /payments   Idempotency-Key: 7f3c…   {amount: 500, to: "arjun"}
Server:
  1. INSERT key into idempotency_keys (UNIQUE) inside the payment's transaction
  2. If the key already exists → return the stored response, don't charge again
```

- The client generates the key **once per logical operation** and reuses it on every retry.
- The key check and the side effect must be in the **same local transaction**, or a crash between them breaks it.
- Keep keys long enough to cover realistic retry windows (Stripe, for example, keeps them for at least 24 hours).
- Natural keys work too: "one payment per `order_id`" enforced by a unique constraint.

More on this in [API design](/fundamentals/api-design).

## Where it sits, and when to reach for it

```
client ─▶ gateway ─▶ order service ──local txn + outbox──▶ orders DB
                          │  saga orchestrator (commands, compensations)
                          ├──▶ inventory service ──local txn──▶ inventory DB
                          └──▶ payment service ──idempotency key──▶ PSP
inside a distributed SQL DB: gateway node ─▶ 2PC over Raft ranges (hidden from the app)
```

The **atomic-commit protocol lives inside the storage layer** (Spanner, CockroachDB, Kafka), where it's invisible to the application. **Sagas, reservations and outboxes live in the service layer**, written by you.

Reach for each when:

- **Two rows on different shards must change together** and you can't re-key them: use a distributed SQL database's built-in transactions, or a ledger with one owner.
- **A business process spans services** owned by different teams: a saga, with TCC holds for scarce stock.
- **A service writes state and must announce it**: an outbox, every time.
- **Not at all**, if a slightly stale view is acceptable ("points appear within a minute"). Eventual consistency plus idempotent consumers is simpler than any protocol.

## Choosing an approach

| Approach | Atomicity | Isolation | Latency / availability | Use when |
|---|---|---|---|---|
| **Single local transaction** | Full | Full | Best | You can co-locate the data. Always try this first. |
| **2PC / XA across independent DBs** | Full | Full (locks) | Extra round trips; blocks if the coordinator dies | Rarely: a few homogeneous databases in one data centre, low volume |
| **2PC over consensus groups** (Spanner, CockroachDB) | Full | Full | Extra round trips, but non-blocking | You want SQL transactions across shards and accept the latency |
| **Kafka transactions** | Full within Kafka | Read-committed consumers | Small overhead | Consume-process-produce pipelines that need exactly-once |
| **Saga** | Eventual (via compensation) | None without countermeasures | Each step local and fast | Business processes across services |
| **TCC / reservation** | Eventual, with holds | Holds act as locks that expire | Fast; never blocks forever | Scarce inventory: seats, rooms, stock |
| **Outbox + idempotent consumers** | DB write and event are atomic | n/a | Small publishing lag | Any service that must publish events about its own writes |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "2PC guarantees the transaction always completes." | It guarantees all-or-nothing. It doesn't guarantee progress: a dead coordinator leaves participants blocked. |
| "3PC solves blocking." | Only under bounded delays. With real partitions it can reach inconsistent decisions. Replicating the coordinator is the practical fix. |
| "Distributed transactions are always too slow to use." | Spanner and CockroachDB run them in production. They cost round trips and lock time, so keep them short and rare, not forbidden. |
| "A saga is a distributed rollback." | Compensations are new, visible actions. Customers may have seen the charge before the refund. |
| "Kafka gives exactly-once delivery end to end." | Kafka transactions give exactly-once *within* Kafka. Side effects outside it (emails, other DBs) still need idempotency. |
| "Publish the event after the DB commit; crashes are rare." | At scale, rare means daily. Use the outbox. |
| "An idempotency key check before the charge is enough." | Only if the check and the charge are atomic. Otherwise two concurrent retries both pass the check. |

## Where it's used

| Feature | Technique |
|---|---|
| Cross-shard SQL transaction in Spanner or CockroachDB | 2PC over Paxos/Raft groups |
| Exactly-once stream processing (Kafka Streams, Flink with Kafka sinks) | Kafka transactions, or Flink's two-phase commit sink tied to checkpoints |
| E-commerce checkout across order, inventory, payment services | Orchestrated saga with a `PENDING` order status |
| Cinema seats, flights, hotel rooms | Reservation with expiry (TCC) |
| Card payments | Authorise (hold) then capture, plus idempotency keys on every API call |
| Publishing domain events from a service | Transactional outbox, often read via CDC |
| Wallets and ledgers | Single-owner ledger service; one local transaction per transfer |

## Interview questions

### Q: Walk me through what happens in 2PC when the coordinator crashes after participants vote yes.
Each participant has durably prepared and is holding locks, but doesn't know the outcome. It can't commit, because someone may have voted no, and it can't abort, because the coordinator may already have logged COMMIT. So it waits, keeping the rows locked, until the coordinator recovers and re-sends its logged decision. That waiting is why 2PC is called blocking.

### Q: Why, from first principles, does a participant have to fsync before voting yes?
A yes vote is a promise that it can commit no matter what happens next, including its own crash. If the prepared state lived only in memory, a crash after voting would lose the changes while the coordinator went on to log COMMIT, and the other participants would commit alone. Making the vote durable is what makes atomicity survive crashes.

### Q: How do Spanner and CockroachDB make 2PC acceptable?
They make every participant and the coordinator a Paxos or Raft group, so the decision and prepared state are replicated to a majority. A single machine failing just triggers a leader change within seconds, and the new leader knows the decision, so nobody blocks indefinitely. The latency cost remains, which is why they still favour single-range transactions.

### Q: How would you implement checkout across order, inventory and payment services?
An orchestrated saga: create the order as `PENDING`, reserve stock with an expiry, charge the card with an idempotency key, then confirm the order. If the charge fails, release the stock and cancel the order. Each step publishes through an outbox, consumers are idempotent, and the `PENDING` status acts as a semantic lock so nothing ships a half-finished order.

### Q: What's the difference between a saga and TCC?
A saga commits each step for real and undoes it with a compensating action if a later step fails. TCC makes each step a tentative reservation (try) that's later confirmed or cancelled, and the reservation expires on its own. TCC gives better isolation, since nothing is really sold until confirm, but every service must support holds.

### Q: How do you atomically update the database and publish an event?
Use the transactional outbox: insert the event into an outbox table in the same local transaction as the business change, then have a relay or CDC connector publish it. The relay can publish twice, so consumers deduplicate on the event ID.

### Q: How do you make a payment API safe to retry?
Require an idempotency key from the client, store it with a unique constraint in the same transaction that records the payment, and on a repeat key return the stored response instead of charging again. The client reuses the key for every retry of the same logical payment.

### Q: How would you avoid a distributed transaction for a money transfer between two users on different shards?
Record the transfer as one immutable entry in a ledger owned by a single service, and derive both balances from the ledger, so the write is one local transaction. If balances must be stored per shard, run a saga: debit with a `PENDING` transfer record, credit idempotently using the transfer ID, and reverse the debit if the credit can't happen.

## Interview soundbites

- "My first move is to co-locate the data by shard key so the transaction is local. Distributed commit is the fallback, not the default."
- "Plain 2PC blocks with locks held if the coordinator dies. It's fine when the coordinator is a Raft group, as in Spanner or CockroachDB."
- "Across services I'd use a saga with a `PENDING` status as a semantic lock, and order the steps so the irreversible one is last."
- "Writes and events go through an outbox, and every consumer dedupes on the event ID. That's exactly-once effects over at-least-once delivery."
- "Every payment call carries an idempotency key checked in the same transaction as the charge."

## Further reading

- Jim Gray, *Notes on Data Base Operating Systems* (1978), and Gray & Reuter, *Transaction Processing: Concepts and Techniques* (1992).
- Bernstein, Hadzilacos & Goodman, *Concurrency Control and Recovery in Database Systems* (1987), ch. 7 on atomic commitment.
- Garcia-Molina & Salem, *Sagas* (SIGMOD 1987).
- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* (CIDR 2007).
- Corbett et al., *Spanner: Google's Globally-Distributed Database* (OSDI 2012).
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 9 (atomic commit and 2PC) and ch. 12 (exactly-once and end-to-end arguments).
- Chris Richardson, *Microservices Patterns* (2018): sagas, countermeasures and the outbox.
- Related: [Transactions & ACID](/fundamentals/transactions-and-acid), [Concurrency control](/fundamentals/concurrency-control), [Event-driven architecture](/fundamentals/event-driven-architecture), [Change data capture](/fundamentals/change-data-capture), [Data & consistency patterns](/fundamentals/data-consistency-patterns).
