---
title: Event-Driven Architecture — Events, Sagas, Event Sourcing & CQRS
summary: Why services communicate with events, the different kinds of messages (notification, state transfer, command), designing event contracts, sagas with compensations (choreography vs orchestration), event sourcing and CQRS — what they really cost — and how to debug a system where nothing calls anything directly.
category: Moving Data
order: 73
---

## The problem: services that know too much about each other

When an order is placed, the order service might call payment, inventory, email, loyalty points, analytics and the warehouse. That design has three problems:

1. **Temporal coupling:** all of them must be up *right now*, or the order fails.
2. **Knowledge coupling:** the order service must know every downstream system. Adding "fraud scoring" means changing and redeploying the order service.
3. **Latency stacking:** the user waits for all of it ([microservices](/fundamentals/microservices-vs-monolith)).

**Event-driven architecture** flips the direction. The order service announces **"OrderPlaced"** and doesn't know or care who listens. Each interested service subscribes and reacts in its own time. Adding fraud scoring means a new subscriber, with zero changes to the order service.

```
Before:  Order ──call──▶ Payment, Inventory, Email, Loyalty, Analytics      (order knows everyone)
After:   Order ──publishes "OrderPlaced"──▶ Kafka ──▶ each service subscribes  (order knows no one)
```

## Kinds of messages

| Kind | Meaning | Naming | Example |
|---|---|---|---|
| **Command** | "Please do this." One intended handler, which may refuse. | Imperative | `ChargeCard`, `ReserveStock` |
| **Event** | "This happened." A fact about the past, with any number of listeners. It can't be refused. | Past tense | `OrderPlaced`, `PaymentFailed` |
| **Query** | "Tell me this." Usually synchronous. | Question | `GET /orders/981` |

Events come in two weights:

| | **Event notification** (thin) | **Event-carried state transfer** (fat) |
|---|---|---|
| Payload | `{ orderId: 981 }` | `{ orderId: 981, customerId, items[], total, address }` |
| Consumer behaviour | Calls back the producer to fetch details | Has everything it needs, and can keep a local copy |
| Pros | Small, no stale data in the event | Consumers work even if the producer is down; no callback storm |
| Cons | Callback load on the producer; temporal coupling returns | Larger events; the payload becomes a contract |

## Designing event contracts

An event is a **public API**. Once other teams consume it, changing it is as hard as changing a REST endpoint ([API design](/fundamentals/api-design)).

```json
{
  "event_id": "0b6f6c2e-…",          // unique: consumers deduplicate on this
  "event_type": "OrderPlaced",
  "event_version": 2,                // schema version
  "occurred_at": "2026-11-23T10:15:00Z",
  "producer": "order-service",
  "aggregate_id": "order-981",       // also the Kafka key → per-order ordering
  "trace_id": "4bf92f35…",          // correlation across services for debugging
  "data": { "customerId": "c42", "total": 4500, "items": [ … ] }
}
```

Rules that keep event-driven systems sane:

- **Key by the entity** (aggregate ID) so all events for one order are ordered within a partition ([Kafka](/fundamentals/message-queues-and-kafka)).
- **Assume duplicates and reordering across keys.** Consumers dedupe by `event_id` and check versions.
- **Evolve compatibly:** add optional fields, never remove or repurpose them. Use a schema registry with compatibility checks. For a real break, publish `v2` alongside `v1` until consumers move.
- **Publish atomically with the state change** through the [outbox + CDC](/fundamentals/change-data-capture). Never "commit, then publish".
- **The producer owns the event schema.** Consumers shouldn't ask producers to add fields only they need. If a field doesn't belong to the producer's domain, the consumer enriches it.

## Sagas: business transactions across services

"Place order" touches payment, inventory and shipping, each with its own database. There's no shared ACID transaction, and two-phase commit across services blocks and couples them ([transactions](/fundamentals/transactions-and-acid)). A **saga** is a sequence of **local transactions**, where each step has a **compensating action** that semantically undoes it if a later step fails.

```
1. Order:     create order (PENDING)              compensate: mark CANCELLED
2. Payment:   authorise ₹4,500                     compensate: void authorisation / refund
3. Inventory: reserve 2 items                      compensate: release reservation
4. Shipping:  create shipment → success → Order: CONFIRMED
If step 3 fails (out of stock): run compensations for 2 and 1, in reverse.
```

Compensations aren't rollbacks: the customer may have seen "payment authorised", and an email may have gone out. Design compensations as **business actions** (refund, apology email), and make every step and compensation **idempotent**, because they'll be retried.

### Choreography vs orchestration

| | **Choreography** | **Orchestration** |
|---|---|---|
| How | Each service reacts to events and emits the next (`PaymentAuthorised` → inventory reserves → `StockReserved` → …) | A central **orchestrator** sends commands to each step and tracks the saga's state |
| Pros | No central component, very loose coupling | The flow is explicit in one place: easy to read, monitor, time out and retry |
| Cons | The flow is **implicit**, spread across services. Hard to see, change or debug as it grows. Cycles are possible. | The orchestrator is a component to run, and it can become a "god service" if it absorbs business logic |
| Fits | 2–3 simple steps | Multi-step business processes with timeouts and compensations |
| Tools | Kafka/SNS + consumers | **Temporal**, AWS Step Functions, Camunda |

A common rule: **choreography between bounded contexts, orchestration within a business process.**

## Event sourcing

**Normal storage keeps the current state** (`balance = 7,300`) and overwrites it. **Event sourcing stores the events as the source of truth** and *derives* current state from them:

```
Account 42 event store (append-only):
  1  AccountOpened      { initial: 0 }
  2  MoneyDeposited     { amount: 10000 }
  3  MoneyWithdrawn     { amount: 2000 }
  4  MoneyWithdrawn     { amount: 700 }
current balance = fold(events) = 0 + 10000 − 2000 − 700 = 7300
```

This is how accounting ledgers have always worked: you never erase an entry, you add a correcting one.

| Benefits | Costs |
|---|---|
| **Complete audit history:** *why* the state is what it is | **Event schemas live forever.** Every past version must remain readable (upcasting). |
| **Time travel:** state as of any past date | Reading current state means replaying, so you need **snapshots** (e.g. every 100 events) |
| **Rebuild or create new read models** by replaying everything | **Read models are eventually consistent** with the event store |
| Natural fit with event-driven integration | A steep learning curve. Easy to over-apply to simple CRUD. |
| Debugging: replay the exact sequence that caused a bug | GDPR deletion is awkward in an immutable log (crypto-shredding: encrypt per user, delete the key) |

**Where it fits:** ledgers, payments, wallets, trading, inventory movements, order lifecycles, and domains where the history *is* the business. **Where it doesn't:** most CRUD (profiles, settings, catalogues).

## CQRS: separate models for writing and reading

**Command Query Responsibility Segregation:** use one model to **handle writes** (enforce invariants, emit events) and separate, denormalised **read models** shaped for each query.

```
Commands ──▶ Write model (validates, stores events or rows) ──events──▶ projectors ──▶ Read model A (order list per customer, Postgres)
                                                                                    ──▶ Read model B (search, Elasticsearch)
Queries  ◀──────────────────────────────────────────────────────────────────────── read models
```

- Read models can use different databases and shapes ([choosing a database](/fundamentals/choosing-a-database)) and scale independently.
- The price is **eventual consistency** between write and read. The UX must cope: show "processing", or return the result of the command directly.
- CQRS often goes with event sourcing, but **doesn't require it**. A Postgres write model with CDC-fed read models is CQRS too.

## Debugging and operating event-driven systems

When nothing calls anything directly, "what happened to order 981?" is hard to answer. You need:

- **Correlation and trace IDs** carried in every event and log line, plus distributed tracing across producers and consumers ([observability](/fundamentals/reliability-and-observability)).
- **An event catalogue:** who produces what, who consumes it, schemas and owners (AsyncAPI, a schema registry UI).
- **Metrics per consumer:** lag, error rate, DLQ depth, age of the oldest unprocessed event.
- **Replay tooling:** reprocess a time range or a DLQ after a fix.
- **Saga dashboards** (orchestrators give this for free): which step each order is in, and what's stuck.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Event-driven means decoupled." | Events remove runtime coupling, but the **schema** is still a contract. Breaking it breaks consumers. |
| "Event sourcing = using Kafka." | Event sourcing is a *storage model* for one service's state. Kafka is a transport. Many event-sourced systems use a database as the event store. |
| "CQRS requires event sourcing." | Separate read and write models can be fed by CDC from a normal database. |
| "Sagas give you ACID across services." | They give eventual consistency with compensations. Intermediate states are visible. |
| "Choreography is always better because it's decentralised." | Beyond a few steps, implicit flows become impossible to follow. Orchestrate complex processes. |

## Interview questions

### Q: What's the difference between a command and an event?
A command asks one specific handler to do something, and it can be rejected (`ReserveStock`). An event states a fact that already happened (`StockReserved`). Any number of subscribers can react, and it can't be refused. Commands couple the sender to a receiver; events don't.

### Q: How do you implement a transaction across order, payment and inventory services?
A saga: each service runs a local transaction and the process moves step by step, with compensating actions (void the payment, release the stock) if a later step fails. I'd orchestrate it with something like Temporal for visibility, timeouts and retries, make every step idempotent, and publish each step's events through an outbox.

### Q: What is event sourcing, and when would you use it?
Storing the sequence of state-changing events as the source of truth and deriving current state by replaying them, with snapshots for speed. It's great for ledgers, wallets and order lifecycles, where audit history and time travel matter. It's overkill for plain CRUD because of schema-evolution and eventual-consistency costs.

### Q: What is CQRS, and what problem does it solve?
Separating the write model, which enforces invariants, from read models optimised for specific queries, often in different stores. It lets reads scale and be shaped independently, at the cost of eventual consistency between them. It doesn't require event sourcing.

### Q: Choreography or orchestration?
Choreography for a few simple reactions across bounded contexts, where loose coupling matters most. Orchestration for multi-step business processes with compensations and timeouts, because the flow is explicit, observable and easier to change.

### Q: Thin or fat events?
Fat (event-carried state) when consumers need the data and shouldn't depend on the producer being up, accepting a bigger contract. Thin notifications when the data is sensitive, large or changes quickly, accepting callback load and coupling.

### Q: How do you debug a lost order in an event-driven system?
Follow its trace and correlation ID across services in tracing and logs, check each consumer's lag and DLQ for that aggregate ID, inspect the saga orchestrator's state if there is one, and replay the relevant events after fixing the consumer, which works because consumers are idempotent.

## Interview soundbites

- "Order service publishes OrderPlaced via the outbox; adding fraud scoring is a new subscriber, not a change to checkout."
- "Events are past-tense facts with versioned schemas, keyed by order ID for ordering, deduplicated by event ID."
- "Checkout is an orchestrated saga in Temporal: authorise, reserve, ship, with compensations for each step."
- "Event sourcing for the wallet ledger, where history is the product; plain CRUD for profiles."
- "CQRS here just means CDC-fed read models. No event store required."

## Further reading

- Martin Fowler, *What do you mean by "Event-Driven"?* (the four patterns) and *CQRS* (articles).
- Chris Richardson, *Microservices Patterns*: sagas, outbox, CQRS, event sourcing.
- Garcia-Molina & Salem, *Sagas* (SIGMOD 1987).
- Related: [Message queues & Kafka](/fundamentals/message-queues-and-kafka), [CDC](/fundamentals/change-data-capture), [Microservices](/fundamentals/microservices-vs-monolith), [Data & consistency patterns](/fundamentals/data-consistency-patterns).
