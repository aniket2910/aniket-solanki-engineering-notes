---
title: Design Patterns Map
summary: What a distributed-systems pattern actually is, the problem-to-pattern lookup table you can use in an interview, the five pattern families in this track, the anti-patterns they replace, and how to name a pattern without sounding like you're reciting a catalogue.
category: Design Patterns
order: 100
---

## The problem: the same failures keep coming back

Every team that splits a system across machines hits the same handful of problems. A dependency gets slow and takes everything down with it. Two services need to change data "together", but there's no shared transaction. A queue fills up faster than consumers drain it. A legacy system has to be replaced without a big-bang rewrite.

None of these is new. Engineers kept solving them, the good solutions kept looking the same, and eventually people gave them names: *circuit breaker*, *saga*, *outbox*, *strangler fig*. That's all a pattern is: **a named, reusable answer to a recurring problem, along with the trade-off it costs you.**

The names matter for two reasons:

1. **They compress a conversation.** "Put a circuit breaker around the payment provider" means a state machine, thresholds, fail-fast behaviour and a recovery probe, all in five words.
2. **They carry known costs.** Saying "saga" should immediately make you (and your interviewer) think "compensations, no isolation, intermediate states visible". A pattern you can't name the downside of is a pattern you don't really know yet.

The catalogues this track draws on: Michael Nygard's *Release It!* (stability patterns), Gregor Hohpe and Bobby Woolf's *Enterprise Integration Patterns* (messaging), Chris Richardson's *Microservices Patterns* (data and decomposition), and Martin Fowler's writing on evolution and migration.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Pattern** | A named solution to a recurring problem in a given context, with known consequences | Not a library or a framework. Resilience4j *implements* the circuit breaker pattern. |
| **Anti-pattern** | A common response to a problem that looks reasonable but causes more trouble than it solves | Not just "bad code". It's tempting, which is why it has a name. |
| **Architectural style** | A whole-system shape: monolith, microservices, event-driven, layered | Bigger than a pattern; a style is built *out of* many patterns |
| **Tactic** | A single small technique: a timeout, a jittered retry, a version column | Patterns combine tactics (a circuit breaker needs timeouts to see failures) |

## Explain it like I'm five

Everyday pictures you can use to open an answer, then the one-line bridge to the technical version.

| Pattern | The everyday picture | Bridge to say in the interview |
|---|---|---|
| **A pattern** | A recipe everyone in the family already knows by name: say "Grandma's lasagne" and everyone knows the steps | "A pattern is a named, known solution, so 'circuit breaker' tells you the whole design in two words." |
| **An anti-pattern** | Putting out a kitchen fire with water from a cup because it's nearby: it feels helpful and makes it worse | "Dual writes feel natural but break on a crash, which is why the outbox exists." |
| **Combining patterns** | Seatbelt, airbag and brakes: each helps alone, together they make the car safe | "Timeout, retry, breaker and fallback are layers of one safety system." |

## The five families in this track

```
             request path ─────────────────────────────────────────────────────▶
  Client ──▶ Gateway / BFF ──▶ Service A ──▶ Service B ──▶ DB      Queue ──▶ Workers
             └── Service architecture ──┘  └─ Resilience ─┘      └ Messaging & scaling ┘
                                     └──── Data & consistency (across services) ────┘
                   Evolution & migration: changing all of the above while it runs
```

| Family | The question it answers | Page |
|---|---|---|
| **Resilience** | "What happens when a call fails or gets slow?" | [Resilience patterns](/fundamentals/resilience-patterns) |
| **Data & consistency** | "How do several services keep data correct without one shared transaction?" | [Data & consistency patterns](/fundamentals/data-consistency-patterns) |
| **Messaging & scaling** | "How do work and data flow through queues, shards and caches at volume?" | [Messaging & scaling patterns](/fundamentals/messaging-and-scaling-patterns) |
| **Service architecture** | "How are services fronted, found, wrapped and isolated?" | [Service architecture patterns](/fundamentals/service-architecture-patterns) |
| **Evolution & migration** | "How do I change the system, or replace part of it, without downtime?" | [Evolution & migration patterns](/fundamentals/evolution-and-migration-patterns) |

These are **architecture-level** patterns. For **code-level** design (SOLID, DRY/KISS/YAGNI, the Gang of Four's factory, observer, strategy and friends, plus DI, repository and DDD building blocks), see the Code Design track, starting with [SOLID principles](/fundamentals/solid-principles). Many of them are the same idea at a smaller scale: Observer becomes pub/sub, Command becomes a queued message, Proxy becomes a sidecar.

## Problem → pattern lookup

This is the table to rehearse. In an interview you'll hear the left column and should reach for the middle one.

| You hear… | Reach for | Cost you accept |
|---|---|---|
| "A dependency is slow and our threads pile up" | Timeouts + **circuit breaker** + **bulkhead** | Some requests fail fast instead of waiting |
| "Transient network errors" | **Retry with exponential backoff and jitter**, behind a retry budget | Extra load; only safe if the operation is idempotent |
| "A client retried and we charged twice" | **Idempotency key** | A key store with a TTL |
| "Traffic spikes beyond what we can serve" | **Load shedding**, **rate limiting**, **queue-based load leveling** | Some requests are rejected or delayed |
| "p99 latency is bad because one replica is slow" | **Hedged requests** | A few percent extra load |
| "Order, payment and inventory must all succeed or all undo" | **Saga** (orchestrated or choreographed) | No isolation; you write compensations |
| "Save to the DB and publish an event, reliably" | **Transactional outbox** (+ CDC relay) | An extra table and a relay process |
| "Consumers get the same message twice" | **Idempotent consumer / inbox** | A processed-IDs table |
| "Reads and writes have very different shapes" | **CQRS** with read models | Eventual consistency between the two sides |
| "We need a full audit history and replay" | **Event sourcing** | Event schema evolution, rebuild time, harder queries |
| "One producer, many independent reactions" | **Publish/subscribe** | Harder to see the whole flow |
| "Work arrives faster than we can process it" | **Competing consumers** on a queue | Ordering only within a partition |
| "Messages are too big for the broker" | **Claim check** | Two systems to keep in sync |
| "A message keeps crashing the consumer" | **Dead-letter queue** | Someone must watch and replay the DLQ |
| "Mobile and web need different response shapes" | **Backend for Frontend (BFF)** | One more service per client type |
| "Every service reimplements auth, TLS, retries" | **Gateway offloading**, **sidecar** / service mesh | An extra hop and more infrastructure |
| "Our new model is polluted by the legacy one" | **Anti-corruption layer** | A translation layer to maintain |
| "Replace the legacy system without a rewrite" | **Strangler fig** | Two systems run side by side for a while |
| "Change a DB schema with zero downtime" | **Expand–contract** | Several deploys instead of one |
| "One bad tenant or deploy takes everyone down" | **Cell-based architecture**, bulkheads | Duplicate infrastructure per cell |

## Anti-patterns these patterns replace

| Anti-pattern | What it looks like | Why it hurts | Replace with |
|---|---|---|---|
| **Dual write** | `db.save(order); kafka.send(event)` in the handler | A crash between the two leaves them disagreeing, forever | Transactional outbox or CDC |
| **Shared database** | Five services read and write the same tables | Any schema change needs five teams; no service owns its data | Database per service + events or APIs |
| **Distributed monolith** | Microservices that must be deployed together and call each other synchronously in long chains | All the cost of distribution, none of the independence | Clear boundaries, async where possible, or merge them back |
| **Retry storm** | Every layer retries 3× with no jitter | A small blip becomes 27× load on the struggling dependency | Retry at one layer, jitter, retry budget, circuit breaker |
| **Unbounded queue / pool** | "Just queue it" with no limit | Memory grows until the process dies; latency becomes minutes | Bounded queues + backpressure or shedding |
| **Chatty services** | One page load makes 40 sequential service calls | Latency adds up; availability multiplies down | Aggregation at a gateway/BFF, coarser APIs, read models |
| **Big-bang rewrite** | Freeze the old system, rebuild everything, switch over one weekend | Years without value; the switch-over is the riskiest day you'll ever have | Strangler fig |

## How patterns combine

Patterns are rarely used alone. Some combinations show up in nearly every serious design:

- **Timeout → retry → circuit breaker → fallback.** The timeout detects slowness; retries absorb blips; the breaker stops retries from hammering a dead dependency; the fallback decides what the user sees. Without the timeout, none of the others can work.
- **Outbox → broker → idempotent consumer.** The outbox guarantees the event is published at least once; the consumer's inbox makes "at least once" behave like "exactly once" for its side effects.
- **Saga = outbox + idempotent consumers + compensations.** Each saga step is a local transaction that publishes its next command through an outbox.
- **CQRS ← events ← outbox or event sourcing.** Read models are fed by events, which come either from an outbox or from the event store itself.
- **Strangler fig + anti-corruption layer + CDC.** Route traffic piece by piece to new services; keep the legacy model out with an ACL; keep the old and new data in sync with change data capture while both run.

## When *not* to use a pattern

Every pattern here adds moving parts. Before reaching for one, check that the problem actually exists:

- A single Postgres database with one service doesn't need sagas. It has transactions.
- A system with a few hundred requests per second rarely needs CQRS or event sourcing.
- An internal tool with three users doesn't need a circuit breaker; a timeout and an error message are enough.
- A team of five doesn't need a service mesh.

The strongest interview answers start simple and add a pattern **only when a stated requirement forces it**, saying which requirement that is.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Using more patterns makes a design better." | Each one costs complexity. Use the fewest that meet the requirements. |
| "Retries make a system more reliable." | Unbounded or unjittered retries are a leading cause of cascading failures. Retries need budgets and breakers. |
| "Event sourcing and CQRS go together." | They pair well, but either works without the other. Most CQRS systems don't use event sourcing. |
| "A saga is a distributed transaction." | It gives atomicity eventually through compensation, but **no isolation**: other requests can see intermediate states. |
| "Microservices require all of these patterns." | Many of them exist *because* of microservices. A modular monolith avoids the need for sagas, outboxes and service discovery entirely. |

## Interview questions

### Q: What's the difference between a pattern and a technology?
A pattern is a design idea with known trade-offs; a technology is one implementation of it. The circuit breaker pattern can live in a library (Resilience4j, Polly), in a sidecar proxy (Envoy outlier detection) or in your own code. Naming the pattern first keeps the design portable and shows you understand why the tool exists.

### Q: Name three resilience patterns and how they work together on one call.
A timeout bounds how long a call can hold a thread. Retries with jittered backoff absorb transient errors, but only up to a budget. A circuit breaker watches the failure rate and, once it's too high, fails calls immediately so the dependency can recover. A fallback then decides what the user gets instead.

### Q: Why, from first principles, can't you just write to the database and then publish to Kafka?
Because there's no transaction spanning both systems. If the process crashes after the database commit and before the publish, the event is lost; if you publish first and the commit fails, consumers act on something that never happened. The outbox fixes this by making the event a row in the same local transaction and publishing it afterwards.

### Q: When would you choose choreography over orchestration for a saga?
Choreography (services react to each other's events) suits short flows with few steps and loosely related teams. Once a flow has more than three or four steps, branching or timeouts, an orchestrator makes the state explicit and debuggable in one place. The trade-off is a central component versus a flow that exists only implicitly across services.

### Q: An interviewer asks you to "make it more resilient". Where do you start?
Find where the system waits on something it doesn't control: network calls, databases, third parties. Put timeouts on each, decide which calls are safe to retry, isolate them so one can't exhaust shared resources, and decide what degraded behaviour the user sees. Then add the observability that tells you which of those is firing.

### Q: Walk me through replacing a legacy monolith module with a new service.
Put a routing layer in front (gateway or proxy). Build the new service behind an anti-corruption layer so it doesn't inherit the old model. Sync data with CDC while both run, shift traffic route by route (often with a parallel run comparing results), and remove the old code once nothing calls it. That's the strangler fig.

### Q: What anti-pattern do you see most often in microservice designs?
The distributed monolith: services that share a database or call each other synchronously in long chains, so they have to deploy and fail together. It's usually fixed by owning data per service, moving non-critical calls to async events, and sometimes by merging services that were split too finely.

## Interview soundbites

- "Every pattern buys something with complexity. I'll add this one because requirement X forces it."
- "The timeout is the foundation. Retries, breakers and fallbacks all depend on noticing that a call has failed."
- "No dual writes: the event goes through an outbox in the same transaction."
- "A saga gives me eventual atomicity but no isolation, so I'll design visible pending states."
- "Strangle, don't rewrite: move one route at a time behind a proxy."

## Further reading

- Michael T. Nygard, *Release It!* (2nd ed.): stability patterns and anti-patterns.
- Gregor Hohpe & Bobby Woolf, *Enterprise Integration Patterns*: the messaging vocabulary.
- Chris Richardson, *Microservices Patterns*: sagas, outbox, CQRS, API composition.
- Microsoft Azure Architecture Center, "Cloud Design Patterns": a broad, vendor-neutral catalogue.
- Related: [Microservices vs monolith](/fundamentals/microservices-vs-monolith), [Reliability & observability](/fundamentals/reliability-and-observability), [Distributed transactions](/fundamentals/distributed-transactions).
