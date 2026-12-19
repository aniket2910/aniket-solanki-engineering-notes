---
title: Data & Consistency Patterns
summary: The patterns that keep data correct once it's split across services. Database per service, transactional outbox, idempotent consumer (inbox), saga with compensations and pending states, TCC reservations, CQRS read models, event sourcing, API composition and optimistic concurrency, all traced through one checkout.
category: Design Patterns
order: 102
---

## The problem: you lost the transaction

Inside one database, keeping data correct is the database's job. `BEGIN … COMMIT` gives you atomicity (all or nothing), isolation (nobody sees half your work) and constraints (no order without a customer). See [transactions & ACID](/fundamentals/transactions-and-acid).

Split the system into services that each own their own data, and that guarantee disappears at the service boundary. "Create the order, reserve the stock, charge the card" now touches three databases, and no `COMMIT` spans them. Each step can succeed or fail on its own, messages can arrive twice or late, and readers can see the world half-updated.

The patterns on this page are the standard answers. They don't bring the old guarantees back. They **rebuild the ones you need, one at a time, from local transactions, messages and idempotency**, and each one is honest about what it can't give you.

## Precise definitions

| Pattern | One-line definition | What it is *not* |
|---|---|---|
| **Database per service** | Each service owns its tables; others reach that data only through its API or events | Not "one database server per service"; it's about ownership, schemas can share a cluster |
| **Transactional outbox** | Write the event into an `outbox` table in the same local transaction as the business change; a relay publishes it afterwards | Not a queue; it's a way to get *into* a queue without dual writes |
| **Idempotent consumer (inbox)** | Record each processed message ID in the same transaction as its effect; skip IDs already seen | Not deduplication in the broker; it's done where the side effect happens |
| **Saga** | A business transaction as a sequence of local transactions, each with a compensating action that semantically undoes it | Not a rollback; compensation is a *new* action (refund, release), and it isn't isolated |
| **TCC (try–confirm–cancel)** | Each participant first *reserves* (try), then a coordinator confirms or cancels every reservation | Not 2PC; reservations are business-level and expire on their own |
| **CQRS** | Separate the model that handles writes (commands) from the model(s) that serve reads (queries) | Not necessarily two databases, and not necessarily event sourcing |
| **Event sourcing** | Store the sequence of events as the source of truth; current state is derived by replaying them | Not "we publish events"; publishing events is normal, *storing state as events* is the pattern |
| **API composition** | A query that needs data from several services calls each and joins in memory | Not a distributed join in the database; it's done in application code |
| **Optimistic concurrency** | Each record carries a version; an update succeeds only if the version hasn't changed since it was read | Not locking; conflicts are detected at write time, not prevented |

## Explain it like I'm five

Everyday pictures you can use to open an answer, then the one-line bridge to the technical version.

| Pattern | The everyday picture | Bridge to say in the interview |
|---|---|---|
| **Database per service** | Each child has their own toy box; to borrow a toy you ask, you don't rummage in theirs | "Each service owns its data; others ask through its API or listen to its events." |
| **Transactional outbox** | Writing the birthday card and putting it in the outgoing-post tray in one go; the postman collects the tray later | "The event is saved in the same transaction as the data, and a relay posts it afterwards, so it's never lost." |
| **Idempotent consumer (inbox)** | A teacher ticking names on the register: if you walk in twice, you're still only marked present once | "We record each message ID with its effect, so a duplicate delivery changes nothing." |
| **Saga** | Planning a holiday: book flight, hotel, car; if the car fails, cancel the hotel and the flight | "Each step is a local transaction with a compensating undo, run in reverse on failure." |
| **TCC / reservations** | A restaurant holds your table for 15 minutes; if you don't arrive, it's released automatically | "We reserve first, confirm later, and unconfirmed holds expire, so nobody sees a charge-then-refund." |
| **CQRS** | A library has one desk where books are returned and catalogued, and a separate, tidy display for browsing | "Writes go to a normalised model; reads come from views shaped for each screen." |
| **Event sourcing** | A bank passbook: every deposit and withdrawal is written down, and the balance is just the sum | "We store every change as an event; current state is a replay, so we get a full history." |
| **API composition** | A friend calls three shops for prices and tells you the cheapest | "A composer calls the services in parallel and joins the answers in memory." |
| **Optimistic concurrency** | Two people editing a shared document: if someone saved since you opened it, you're asked to reload first | "Each record has a version; an update only succeeds if the version hasn't changed." |

## One checkout, every pattern

Follow one order through a system with Order, Inventory and Payment services, each with its own database:

```
 Client ─POST /orders (Idempotency-Key)─▶ Order service
   ┌─ local tx ─────────────────────────────────────┐
   │ INSERT order (status = PENDING)                 │   outbox pattern:
   │ INSERT outbox (OrderCreated)                    │   one atomic commit
   └─────────────────────────────────────────────────┘
        relay / CDC ─▶ broker ─▶ OrderCreated
                                   │
            ┌──────────────────────┴──────────────────────┐
            ▼                                             ▼
   Inventory (inbox: seen?)                      Read-model projector
   ┌ local tx ───────────────────┐               updates "my orders" view (CQRS)
   │ reserve stock (try)          │
   │ INSERT inbox(msg id)         │
   │ INSERT outbox(StockReserved) │
   └──────────────────────────────┘
            ▼
   Payment (inbox) ─ charge ─▶ PaymentSucceeded ──▶ Order: status = CONFIRMED,
                          └──▶ PaymentFailed ────▶ Inventory: release stock (compensation)
                                                   Order: status = CANCELLED
```

Every arrow is a message that can be delayed or duplicated, and every box is a local transaction. The patterns below are what make that diagram correct.

## Database per service

**Problem:** if five services read and write the same tables, any schema change needs five teams, and nobody owns the invariants.

**How:** each service owns its schema. Others get data through its API, or keep their own copy updated from its events.

**Cost:** no cross-service joins or foreign keys, and consistency between services becomes eventual. That cost is the reason every other pattern here exists.

**When not to:** if two "services" can't do anything useful without each other's tables, they're probably one service. See [microservices vs monolith](/fundamentals/microservices-vs-monolith).

## Transactional outbox

**Problem:** the dual write. `save(order)` then `publish(OrderCreated)` can crash in between (event lost) or publish before a commit that later fails (event for nothing).

**How:**

1. In the same local transaction as the business change, insert the event into an `outbox` table.
2. A relay reads the outbox and publishes to the broker, either by polling (`SELECT … WHERE published = false ORDER BY id`) or, better, by tailing the database log with CDC (Debezium).
3. Mark the row published, or delete it.

**Guarantee:** if the order committed, the event *will* be published, **at least once**. A crash between publishing and marking means a duplicate, which the consumer's inbox handles.

**Cost:** an extra table and a relay to run and monitor (outbox lag is a key metric). Deep dive: [CDC](/fundamentals/change-data-capture) and [distributed transactions](/fundamentals/distributed-transactions).

## Idempotent consumer (inbox)

**Problem:** brokers deliver at least once. Redeliveries after a consumer crash, rebalances and outbox duplicates all mean the same message arrives twice. "Reserve 1 unit" twice reserves 2.

**How:**

```sql
BEGIN;
INSERT INTO processed_messages (message_id) VALUES ('evt-81f2');  -- unique key
-- duplicate? the insert fails → roll back, ack the message, done
UPDATE stock SET reserved = reserved + 1 WHERE sku = 'A1';
COMMIT;
```

The dedup record and the effect commit **together**, so there's no window where one happened without the other. Alternatives: make the operation naturally idempotent (`SET status = 'PAID'` rather than `balance = balance - 50`), or use a conditional write keyed by a business ID.

**Cost:** a table that grows, so expire IDs older than the broker's maximum redelivery window.

## Saga

**Problem:** a business action spans services, and if step 3 fails, steps 1 and 2 must be undone.

**How:** break the action into local transactions T1…Tn. Each has a **compensation** C1…Cn that semantically undoes it. If Tk fails, run Ck-1…C1 in reverse.

| Step | Transaction | Compensation |
|---|---|---|
| 1 | Order: create, status PENDING | Mark CANCELLED |
| 2 | Inventory: reserve stock | Release reservation |
| 3 | Payment: charge card | Refund |
| 4 | Order: mark CONFIRMED | (none; final step) |

**Two coordination styles:**

| | Choreography | Orchestration |
|---|---|---|
| How | Each service reacts to the previous service's event | A saga orchestrator sends commands and tracks state |
| Good for | 2–4 steps, simple linear flows | Longer flows, branches, timeouts, human steps |
| Pain | The flow exists only implicitly across services; cycles are easy to create | A central component to build and run (often a workflow engine such as Temporal, or AWS Step Functions) |

**The catch: no isolation.** Between steps 1 and 4 other requests can see a PENDING order and reserved stock. Design for it:

- **Semantic locks / pending states:** show "processing", and don't let a PENDING order be shipped or edited.
- **Order steps by risk:** put the steps most likely to fail early, and the step that can't be compensated (sending goods, emailing the customer) last. The last step that might fail is called the **pivot**; everything after it must be retryable until it succeeds.
- **Compensations must be idempotent and must eventually succeed.** "Refund failed" can't be an end state; retry it, then escalate to a human.

Deep dive and isolation anomalies: [distributed transactions](/fundamentals/distributed-transactions).

## TCC: try, confirm, cancel

A stricter cousin of the saga, built on **reservations**. Each participant exposes three operations:

- **Try:** check and reserve (hold £50, hold 1 seat), with an expiry.
- **Confirm:** turn the reservation into the real thing.
- **Cancel:** release it. Reservations that are never confirmed also expire by themselves.

Because nothing real happens until confirm, nobody sees a "charged then refunded" state. That's why card payments work this way (authorise, then capture) and why flight and hotel bookings hold seats. The cost: every participant must support reservations and their expiry.

## CQRS (Command Query Responsibility Segregation)

**Problem:** one model serving both writes and reads is a compromise for both. Writes want a normalised model that enforces invariants. Reads want denormalised, pre-joined, search-friendly shapes, often from several services' data, and often at 100× the volume of writes.

**How:**

```
 commands ─▶ write model (normalised, invariants, transactions)
                  │ events (outbox / CDC / event store)
                  ▼
            projectors ─▶ read model A: "order history" table (Postgres)
                       ─▶ read model B: product search index (Elasticsearch)
                       ─▶ read model C: dashboard counters (Redis)
 queries ─▶ read models (fast, shaped exactly for the screen)
```

**Costs:**

- **Eventual consistency between write and read:** the user places an order and the list doesn't show it yet. Fixes: read your own writes from the write side for a few seconds, return the new data in the command response, or have the client wait for a version number.
- **More moving parts:** projectors, lag monitoring, and rebuilding a read model when its shape changes (replay events from Kafka or the event store).

**When:** reads and writes differ a lot in shape or scale, or a view needs data from several services. **Not** for plain CRUD. Most services don't need it.

## Event sourcing

**Problem:** a normal table stores only the *current* state. Why the balance is £40, who changed the address and when, what the cart looked like yesterday: that history is gone unless you built audit tables by hand.

**How:** the events are the record. An account isn't a row with `balance = 40`; it's

```
AccountOpened(£0) → Deposited(£100) → Withdrew(£50) → Withdrew(£10)  ⇒ balance = £40
```

Current state is a fold over the events. For speed you keep **snapshots** (state as of event #10,000) and replay only what came after. Read models are projections of the event stream, which makes this a natural partner for CQRS.

**What you get:** a complete audit trail, the ability to rebuild state as of any point in time, new read models built by replaying history, and easy debugging ("replay the exact events that caused this").

**What it costs:**

| Cost | Why |
|---|---|
| Event schema evolution | Old events live forever; you need versioning and "upcasters" that convert old shapes on read |
| Queries | "All accounts with balance > £1,000" needs a projection; the event store can't answer it directly |
| Deleting personal data | Events are immutable; a common fix is **crypto-shredding**: encrypt personal fields with a per-user key and delete the key |
| Learning curve | Most engineers haven't built one; mistakes in event design are permanent |

**When:** domains where history *is* the product (ledgers, accounting, compliance, collaborative editing, workflow audit). **Not** as a default architecture.

## API composition and read-side joins

**Problem:** "Show my orders with product names and delivery status" needs Order, Catalog and Shipping data.

| Option | How | Trade-off |
|---|---|---|
| **API composition** | A composer (gateway, BFF or service) calls each service, ideally in parallel, and joins in memory | Simple; latency and availability are those of the slowest and least available service; bad for large result sets |
| **CQRS read model** | Maintain a pre-joined view from all three services' events | Fast and independent of the sources being up; eventually consistent, more infrastructure |
| **Data replication** | Order service keeps a small local copy of product names (from Catalog events) | Fast local joins; the copy can be slightly stale |

## Optimistic concurrency

Two users edit the same document; two consumers update the same stock row. Instead of locking, store a version:

```sql
UPDATE products SET price = 12, version = 8 WHERE id = 42 AND version = 7;
-- 0 rows updated → someone else changed it first → reload and retry, or show a conflict
```

The same idea appears in HTTP as `ETag` + `If-Match` (412 on conflict), in DynamoDB as conditional writes, and in event stores as "append only if the stream is at version N". It's the default way to keep concurrent updates correct across services and APIs. See [concurrency control](/fundamentals/concurrency-control).

## Choosing among them

| Requirement | Pattern |
|---|---|
| Publish an event whenever data changes, reliably | Outbox (or CDC on the table) |
| Consume at-least-once messages safely | Idempotent consumer / inbox |
| A multi-service action that must complete or be undone | Saga (orchestrated if more than ~4 steps) |
| Nobody may see "charged then refunded" | TCC / reservations |
| Reads have a very different shape or scale from writes | CQRS read models |
| Full history and replay are requirements | Event sourcing |
| A screen needs data from several services | API composition first; a read model if it's hot or slow |
| Concurrent edits must not silently overwrite | Optimistic concurrency (version / ETag) |

## Failure modes in production

| Failure | Cause | Fix |
|---|---|---|
| Event never published | Dual write; crash between DB commit and publish | Outbox |
| Stock reserved twice | Redelivered message, non-idempotent consumer | Inbox in the same transaction as the effect |
| Saga stuck in PENDING forever | A step's reply was lost and nothing timed out | Saga timeouts, an orchestrator that resumes, alerting on old pending sagas |
| Compensation fails | Refund API down | Retry compensations indefinitely with backoff; escalate to manual handling |
| "My order disappeared" right after placing it | Reading from a lagging read model | Read-your-writes from the write side, or return the result in the command response |
| Projection broken after a schema change | Old events don't match the new code | Versioned events, upcasters, replay tests in CI |
| Outbox table grows to millions of rows | Relay down or too slow | Monitor outbox lag; delete published rows |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Exactly-once delivery solves duplicates." | Across a network you get at-least-once delivery; exactly-once *effects* come from idempotent consumers. |
| "A saga rolls back like a transaction." | Compensation is a new forward action; others may have seen, and acted on, the intermediate state. |
| "CQRS means event sourcing." | CQRS is about separate read and write models; most CQRS systems feed read models from an outbox or CDC, not an event store. |
| "Event sourcing gives you an audit log for free." | It gives you a history, but you pay with schema evolution, projection rebuilds and hard deletes. |
| "Database per service means a separate server for each." | It means separate ownership and schema. Several services can share a cluster as long as they don't share tables. |

## Where it's used

- **E-commerce checkout:** saga with order, inventory and payment; outbox for events; idempotent consumers everywhere.
- **Card payments:** TCC-style authorise (hold) then capture, with automatic release if never captured.
- **Banking ledgers and accounting:** event sourcing or append-only ledgers, where history is the record.
- **Product search and "my orders" pages:** CQRS read models in a search index or denormalised tables.
- **Travel bookings:** reservations with expiries across airlines, hotels and payment.

## Interview questions

### Q: Walk me through what happens when payment fails halfway through a checkout saga.
The order is PENDING and stock is reserved. Payment publishes PaymentFailed; the orchestrator (or the services, in choreography) runs compensations in reverse: Inventory releases the reservation and Order is marked CANCELLED. Each compensation is idempotent and retried until it succeeds, and the user sees a clear failure instead of a half-finished order.

### Q: Why, from first principles, does the inbox insert have to be in the same transaction as the side effect?
If they're separate, a crash can land between them: effect done but ID not recorded (so the redelivery repeats the effect), or ID recorded but effect not done (so the work is skipped forever). Committing both together makes "processed" and "effect applied" the same fact.

### Q: When would you use TCC instead of a plain saga?
When intermediate states must not be visible or irreversible, as with money and inventory that other customers compete for. Reservations hold resources without committing them, so a cancel just releases a hold instead of undoing a real charge. The cost is that every participant must support holds with expiries.

### Q: When is CQRS worth it, and what does it cost?
When the read side differs sharply from the write side in shape (search, aggregated dashboards, pre-joined views across services) or in scale. It costs eventual consistency between writes and reads, projectors to run and monitor, and rebuilds when a read model changes. For simple CRUD it's pure overhead.

### Q: How do you delete a user's personal data in an event-sourced system?
Events are immutable, so you can't simply edit them. Common answers are crypto-shredding (encrypt personal fields with a per-user key and destroy the key), keeping personal data outside the events and referencing it by ID, or rewriting the stream as a controlled migration. Mention it early, because regulators won't accept "events are immutable".

### Q: A dashboard needs data from five services. What are your options?
API composition (call all five in parallel and join), which is simple but as slow and fragile as the worst service. Or a CQRS read model built from their events, which is fast and resilient but eventually consistent. Or local replicas of the few fields you need. I'd start with composition and move to a read model if the page is hot or the fan-out hurts latency.

### Q: How do you prevent two concurrent updates from overwriting each other across an API?
Optimistic concurrency: the resource carries a version or ETag, the client sends it back with `If-Match`, and the server updates only if it still matches, returning 412 otherwise. The client then reloads and retries or shows a conflict. No locks are held between read and write.

## Interview soundbites

- "Every service owns its data; the price is eventual consistency, and the outbox and inbox are how I pay it safely."
- "At-least-once delivery plus an idempotent consumer gives me exactly-once effects."
- "A saga has no isolation, so the order sits in a visible PENDING state until it's confirmed."
- "Money uses reservations: authorise first, capture later, and holds expire on their own."
- "CQRS when the read side looks nothing like the write side; event sourcing only when history is the product."

## Further reading

- Chris Richardson, *Microservices Patterns*: database per service, sagas, outbox, CQRS, API composition.
- Hector Garcia-Molina & Kenneth Salem, *Sagas* (SIGMOD 1987).
- Pat Helland, *Life beyond Distributed Transactions* (CIDR 2007).
- Martin Kleppmann, *Designing Data-Intensive Applications*: derived data and stream processing.
- Related: [Distributed transactions](/fundamentals/distributed-transactions), [Event-driven architecture](/fundamentals/event-driven-architecture), [Change data capture](/fundamentals/change-data-capture).
