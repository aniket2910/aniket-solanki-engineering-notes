---
title: Monolith vs Microservices
summary: Why microservices appeared (team scaling, not tech fashion), Conway's law, how to draw boundaries, database-per-service and how data moves between services, service discovery, sync vs async, the strangler-fig migration, micro-frontends, and the distributed monolith trap.
category: Compute & Services
order: 40
---

## The problem microservices were invented for

In the early 2000s Amazon's retail site was one large codebase (internally "Obidos") with one shared database. As the company grew to hundreds of engineers:

- **Every change waited for everyone.** One deploy train meant a bug in one team's code blocked every team's release.
- **One database coupled everything.** Any team could join any table, so no schema could change safely.
- **Scaling was all-or-nothing.** The search feature needing 10× capacity meant scaling the whole app.

Around 2002 Amazon's leadership mandated that **teams expose their data and functionality only through service interfaces**: no direct database access between teams, and every interface designed as if it would be public. Netflix made a similar move in 2008–2012, after a database corruption took its monolithic DVD system down for days, when it rebuilt on AWS as hundreds of small services.

The lesson people often miss: **microservices are primarily a way to let many teams ship independently.** The technical benefits (independent scaling, fault isolation) are real, but secondary.

### Conway's law

> Organisations design systems that mirror their communication structure.

If three teams build a compiler, you get a three-pass compiler. So **service boundaries should match team boundaries.** One team owning five tiny services adds overhead with no gain. Five teams sharing one service recreates the monolith's coordination problem.

## The comparison

| | Modular monolith | Microservices |
|---|---|---|
| Deploy | One unit | Independent per service |
| Scaling | Scale everything together | Scale hot services independently |
| Data | One DB, ACID transactions across modules | DB per service, **eventual consistency** between them |
| Calls between parts | In-process function calls (nanoseconds, never "fail") | Network calls (milliseconds, can time out, fail, or partially succeed) |
| Debugging | One stack trace | Distributed tracing across services |
| Team fit | 1–3 teams | Many autonomous teams |
| Failure isolation | One memory leak can take down everything | Blast radius limited, *if* designed for it |
| Ops overhead | Low | High: CI/CD per service, discovery, observability, on-call per service |

```widget
architecture
```

> **The default path:** start with a **modular monolith** (clear module boundaries, each module owning its own tables or schema, no cross-module table joins). Extract a service when there's a **concrete reason**. Well-drawn modules make extraction straightforward later.

## Good reasons to extract a service

| Reason | Example |
|---|---|
| **Team autonomy** | A team keeps getting blocked by others' releases |
| **Different scaling profile** | Location ingestion at 250k writes/s vs rider profiles at 100 reads/s |
| **Different reliability or compliance needs** | Payments isolated for PCI scope, audit and stricter change control |
| **Different technology** | An ML model in Python on GPUs next to a Node API |
| **Fault isolation** | A risky image-processing job shouldn't crash checkout |

Bad reasons: "it's modern", "the codebase is messy" (a messy monolith becomes a messy distributed system), "for resume value".

## Drawing boundaries

Use **business capabilities / bounded contexts** from Domain-Driven Design: Rider, Driver, Trip, Matching, Pricing, Payments, Notifications. Each owns its data and its language ("Trip" can mean something slightly different to Pricing than to Payments, and that's fine).

Signs of a bad boundary:

- Two services **always deploy together**.
- One user request needs a **chain of synchronous calls** across 5 services.
- Services **share database tables**.
- A small feature needs changes in 4 services owned by 3 teams.

## Database per service: why, and how data moves

**Why:** if two services share a table, neither can change its schema without coordinating with the other, and that brings back the coupling microservices were meant to remove. So each service **owns its data**, and others access it only through its API or its events.

That creates a new problem: **how does service B get data that A owns?**

| Pattern | How | Trade-off |
|---|---|---|
| **API call (query on demand)** | B calls `GET /users/42` on A | Always fresh, but B depends on A being up and fast |
| **Events + local read model** | A publishes `UserUpdated`; B keeps its own copy of the fields it needs | B works even if A is down, and reads are fast. But the copy is **eventually consistent**, and you need the outbox pattern to publish reliably. |
| **API composition** | A gateway or BFF calls several services and joins the results | Simple for read screens, but its latency is that of the slowest call |
| **CQRS read model** | A dedicated query service builds a denormalised view from many services' events | Great for search and dashboards. More infrastructure. |

**Publishing events reliably (the outbox):** write the business change and an `outbox` row in **one local transaction**. A relay (or CDC tool such as Debezium) publishes outbox rows to Kafka. Without this, "commit to DB, then publish" can lose events when a crash happens between the two. See [message queues & Kafka](/fundamentals/message-queues-and-kafka).

**Transactions across services:** there's no cross-service ACID transaction. Use a **saga**: each step commits locally and publishes an event, and a failure triggers **compensating actions** (refund the payment, release the seat). Orchestrated sagas, where a coordinator such as Temporal drives the steps, are easier to follow and monitor than choreography, where each service reacts to events.

## Service discovery: how services find each other

In a monolith, calling the user module is a function call. With services, the caller needs a **network address**, and instances come and go every deploy and every autoscale.

| Approach | How it works | Examples |
|---|---|---|
| **Server-side discovery** | Caller hits a stable name or virtual IP; a load balancer or proxy picks a healthy instance | Kubernetes Service + CoreDNS (`users.default.svc.cluster.local`), AWS internal ALB |
| **Client-side discovery** | Caller asks a registry for the instance list and load-balances itself | Consul, Eureka, gRPC client-side load balancing |
| **Service mesh** | A sidecar proxy handles discovery, balancing, retries and mTLS for the app | Istio, Linkerd ([gateways & mesh](/fundamentals/proxies-gateways-and-ingress)) |

All of them need a **registry of healthy instances**, kept current by health checks. In Kubernetes, the endpoints list of **ready** pods behind each Service is that registry, so most teams on Kubernetes never run a separate one.

## Sync vs async communication

| Use **sync** (REST/gRPC) when | Use **async** (events/queues) when |
|---|---|
| The caller needs the answer to continue (price quote, auth check) | The caller doesn't need to wait (send receipt, update analytics) |
| Low fan-out | Many consumers care about the same fact |
| This step needs strong consistency | Eventual consistency is acceptable |

**Availability multiplies along sync chains.** If a request synchronously calls 5 services that are each 99.9% available, the chain is at best 0.999⁵ ≈ **99.5%**, about 3.6 hours of failures a month instead of 43 minutes. Every sync hop needs a **timeout, retries with backoff (idempotent calls only), a circuit breaker and a bulkhead**. Prefer async for anything off the critical path.

### Resilience patterns in one line each

- **Timeout:** never wait forever. Budget per hop, shrinking inward.
- **Retry with exponential backoff + jitter:** only for idempotent operations, and at one layer only.
- **Circuit breaker:** after N failures, stop calling for a while. Fail fast, then probe to recover.
- **Bulkhead:** separate connection and thread pools per dependency so one slow dependency can't starve the others.
- **Fallback:** return a cached or default response when a dependency is down.

## Migrating: the strangler fig

Rewriting a monolith from scratch ("big bang") usually fails, because the old system keeps changing while you rebuild it. Instead:

1. Put a routing layer (gateway or proxy) in front of the monolith.
2. Build one capability as a new service. Route just its paths there.
3. Move its data ownership (dual-write or sync via CDC during the transition, then cut over).
4. Repeat. The monolith shrinks until it's gone, like a strangler fig growing around a tree.

## Micro-frontends: the same idea for the UI

Many teams sharing one big frontend codebase have the same coordination problem. Options:

| Approach | How | Pros | Cons |
|---|---|---|---|
| **Route-based composition** | Each team's app owns a path; an Ingress or proxy routes `/billing/*` to the billing team's app | Total isolation, independent deploys, simple | Full page reloads across team boundaries; shared look-and-feel needs a design system |
| **Runtime composition** (Module Federation, import maps) | A shell app loads other teams' bundles at runtime | Smooth navigation, shared dependencies | Version coupling, shared runtime state, harder debugging |
| **Build-time packages** | Teams publish npm packages the shell builds in | Simple tooling | Deploys are coupled again |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Microservices are more scalable." | A well-built monolith scales horizontally too. Microservices let *parts* scale differently and let *teams* scale. |
| "Smaller is better." | Nano-services multiply network calls and ops cost. Size services to a team and a business capability. |
| "Split the code, keep the shared database." | That's a distributed monolith: the coupling stays, and now you also have network failures. |
| "Microservices improve reliability." | Only with timeouts, breakers and async boundaries. Otherwise every dependency is a new way to fail. |
| "We need Kubernetes and a service mesh first." | Start with a few services and good CI/CD. Add a platform as the number of services grows. |

## Interview questions

### Q: When would you start with a monolith?
Almost always for a new product or a small team: one deploy, in-process calls, one database with real transactions, and fast iteration while the domain is still being discovered. Keep it modular, with module-owned tables, so you can extract services later where team ownership or scaling demands it.

### Q: Why did companies like Amazon move to microservices?
To let many teams ship independently. A single codebase and shared database meant every release and schema change needed coordination across hundreds of engineers. Service interfaces with no shared databases let each team own, deploy and scale its part. The technical benefits came along with that.

### Q: What is a distributed monolith?
Services that must be deployed together, share a database, or call each other synchronously for every request. You pay all the costs of distribution (network failures, tracing, ops) without getting independence.

### Q: How do services share data without sharing a database?
APIs for queries that need fresh data, and events for propagating changes into each consumer's own read model. Events are published through an outbox so the database change and the event can't diverge.

### Q: How do you handle a transaction that spans three services?
A saga: each service commits locally and emits an event, and a failure triggers compensating actions in reverse. I'd use an orchestrator like Temporal so the workflow is visible and retryable, and make every step idempotent.

### Q: How does service A find service B?
In Kubernetes, B has a Service with a stable DNS name and virtual IP, and CoreDNS plus kube-proxy route to B's ready pods. Outside Kubernetes, a registry like Consul tracks healthy instances, used either by a load balancer (server-side) or by the client library (client-side).

### Q: How would you migrate a monolith to microservices?
Strangler fig: put a gateway in front, extract one well-bounded capability at a time, route its paths to the new service, move its data ownership with CDC during the transition, and repeat. Never a big-bang rewrite.

### Q: Five services are each 99.9% available and called in a chain. What's the overall availability?
About 99.5%, because availabilities multiply: 0.999⁵. That's why I keep synchronous chains short and move everything off the critical path to async events.

## Interview soundbites

- "Microservices are an organisational tool first: they let teams deploy independently. I'd start modular and extract on evidence."
- "Each service owns its data; others get it through APIs or events published via an outbox."
- "Five 99.9% services in a sync chain give you 99.5%, so anything not on the critical path is an event."
- "No shared tables. A shared database is a distributed monolith with extra latency."
- "Migration is strangler fig, one capability at a time, behind a gateway."

## Further reading

- Sam Newman, *Building Microservices* (2nd ed.) and *Monolith to Microservices*.
- Martin Fowler, *MonolithFirst* and *StranglerFigApplication* (articles).
- Melvin Conway, *How Do Committees Invent?* (1968): Conway's law.
- Related: [Proxy, LB, gateway & mesh](/fundamentals/proxies-gateways-and-ingress), [Message queues & Kafka](/fundamentals/message-queues-and-kafka), [Kubernetes](/fundamentals/kubernetes-essentials), [Service architecture patterns](/fundamentals/service-architecture-patterns).
