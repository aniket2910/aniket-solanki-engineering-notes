---
title: Scaling from Zero to Millions of Users
summary: The classic evolution from one server to multi-region, told stage by stage — the symptom that forces each change, the change itself, the new problem it introduces, and the deep topic to read next.
category: Interview Method
order: 3
---

## Why this story matters

Almost every design question is secretly this question: *"Your product works on one machine. Now make it survive 100× the users."* Interviewers want to hear that you add complexity **only when a specific limit is hit**, that you can name that limit, and that you know what each fix costs.

Every stage below follows the same shape, because that shape is what you say aloud in an interview:

| Part | Question it answers |
|---|---|
| **Symptom** | What metric or incident tells you the current design is breaking? |
| **Change** | What do you add or split? |
| **New problem** | What does the change cost, and what does it make harder? |
| **Deep topic** | Where to read the mechanism |

Use this page as the spine of your answer, then bend it to the problem in front of you. The [building blocks map](/fundamentals/interview-framework) lists the same components in request order; this page tells you *when* each one earns its place.

## Precise definitions

| Term | Meaning | What it is *not* |
|---|---|---|
| **Vertical scaling** | A bigger machine: more CPU, RAM, faster disks | Not unlimited; there's a largest instance, and it's still one machine |
| **Horizontal scaling** | More machines sharing the work | Not free; it needs stateless services or partitioned data |
| **Stateless service** | Any instance can serve any request because no user state lives in its memory | Not "has no data"; the state lives in a shared store |
| **Replica** | A copy of the database that follows the primary's log | Not a backup; a bad write replicates too |
| **Shard / partition** | A subset of the rows, owned by one database, chosen by a shard key | Not a replica; each shard holds different data |
| **Single point of failure (SPOF)** | A component whose loss takes the whole system down | Not only hardware; a cron box or a single leader counts |

## Stage 0: one server

```
 users ─▶ DNS ─▶ [ web app + database + files ]   one machine
```

- **Symptom that ends it:** CPU or memory pegged at peak; the database and app fight for RAM; the box reboots and the whole product is down.
- **Change:** none yet. This is the right design for a prototype.
- **New problem:** no redundancy at all.
- **Deep topic:** [DNS](/fundamentals/dns) for how users reach it.

## Stage 1: separate the database

```
 users ─▶ [ web app ] ──0.5 ms──▶ [ database ]
```

- **Symptom:** the database's page cache gets evicted by app memory; slow queries appear during traffic spikes; you can't size one machine for both workloads.
- **Change:** move the database to its own server (or a managed service such as RDS), so each tier is sized and scaled independently.
- **New problem:** a network hop (~0.5 ms) per query, so chatty N+1 query patterns now hurt.
- **Deep topic:** [choosing a database](/fundamentals/choosing-a-database), [query optimisation](/fundamentals/query-optimization).

## Stage 2: vertical vs horizontal

| | Vertical (scale up) | Horizontal (scale out) |
|---|---|---|
| What | Bigger machine | More machines |
| Pros | No code changes; strong consistency stays easy | No hard ceiling; survives a machine loss; commodity hardware |
| Cons | Hard ceiling; expensive at the top; still a SPOF | Needs stateless services and a load balancer; data must be partitioned |
| Use for | Databases, for longer than most people expect | Web/app tiers, from early on |

> **Say:** *"I'll scale the web tier horizontally from the start and keep the database vertical until write volume forces partitioning. A large relational instance goes surprisingly far."*

## Stage 3: load balancer and a stateless app tier

```
                 ┌─▶ [ app 1 ] ─┐
 users ─▶ [ LB ] ┼─▶ [ app 2 ] ─┼─▶ [ database ]
                 └─▶ [ app 3 ] ─┘      sessions ─▶ [ Redis ]
```

- **Symptom:** one app server can't take peak QPS, and every deploy or crash is an outage.
- **Change:** put a load balancer in front of several identical app instances across availability zones, with health checks. Move session state out of app memory into a shared store or signed tokens, so the tier is **stateless**.
- **New problem:** anything that was in local memory (sessions, in-process caches, uploaded files, scheduled jobs) now behaves differently per instance. Sticky sessions are a tempting shortcut that makes load uneven and loses sessions on failure.
- **Deep topic:** [scaling & load balancing](/fundamentals/scaling-and-load-balancing), [proxies, gateways & ingress](/fundamentals/proxies-gateways-and-ingress), [OAuth, OIDC & JWT](/fundamentals/oauth-oidc-jwt) for stateless identity, and [Kubernetes](/fundamentals/kubernetes-essentials) or [serverless](/fundamentals/serverless) as the platform that runs the instances.

```widget
load-balancer
```

| Stateful server | Stateless server |
|---|---|
| Same user must hit the same server | Any server can handle any request |
| Hard to autoscale or replace | Autoscale freely; kill and replace at will |
| Server loss = lost sessions | Server loss = nothing lost |

## Stage 4: read replicas

```
 app ──writes──▶ [ primary ] ──WAL stream──▶ [ replica ] [ replica ]
 app ──reads───────────────────────────────▶ (any replica)
```

- **Symptom:** the primary's CPU is high and most of the load is reads; reporting queries slow down user traffic.
- **Change:** add replicas that follow the primary's log and serve reads. One replica in another AZ doubles as a failover target.
- **New problem:** **replication lag**. A user updates their profile and the next read, from a replica, shows the old value. Fix it with read-your-writes routing where it matters. Also: asynchronous replicas can lose the last writes on failover.
- **Deep topic:** [replication](/fundamentals/replication), [CAP & consistency](/fundamentals/cap-pacelc-consistency).

## Stage 5: cache

```
 app ─▶ [ Redis ] ──miss──▶ [ database ]
```

- **Symptom:** the same hot rows are read thousands of times a second; p99 latency is dominated by database reads; adding replicas is getting expensive.
- **Change:** a cache-aside layer in Redis or Memcached for hot, read-heavy data that tolerates brief staleness.
- **New problem:** invalidation (stale data after writes), stampedes when a hot key expires, and a cold cache after a restart that can overload the database. Values that must always be exact (balances, stock at checkout) need a strategy, not a TTL.
- **Deep topic:** [caching](/fundamentals/caching), [Redis](/fundamentals/redis).

## Stage 6: CDN and object storage

```
 users ─▶ [ CDN edge ] ──miss──▶ [ object storage / origin ]
```

- **Symptom:** images, video and JS bundles dominate bandwidth; users far from your region see slow page loads; app servers spend time streaming files.
- **Change:** files go to object storage (S3); clients upload directly with pre-signed URLs; a CDN serves them from edges near users.
- **New problem:** cache invalidation at the edge (solved by versioned file names), per-GB egress cost, and access control for private content (signed URLs).
- **Deep topic:** [CDN & object storage](/fundamentals/cdn-and-object-storage), [web clients](/fundamentals/web-clients).

## Stage 7: asynchronous work with queues

```
 app ─▶ [ queue / Kafka topic ] ─▶ [ workers ] ─▶ email, thumbnails, search index
```

- **Symptom:** requests are slow because they do work the user doesn't wait for (emails, image processing, notifications); traffic spikes overwhelm a downstream dependency; several teams want to react to the same event.
- **Change:** the request path writes the essential state and publishes a message; workers do the rest asynchronously and scale independently.
- **New problem:** eventual consistency for the user, at-least-once delivery (consumers must be idempotent), poison messages and dead-letter queues, and the "write to DB and publish" dual-write problem (solved with an outbox or CDC).
- **Deep topic:** [message queues & Kafka](/fundamentals/message-queues-and-kafka), [event-driven architecture](/fundamentals/event-driven-architecture), [change data capture](/fundamentals/change-data-capture), [push notifications](/fundamentals/push-notifications).

## Stage 8: observability and automation

- **Symptom:** you have dozens of instances; an incident means SSH-ing into boxes and grepping logs; deploys are manual and scary.
- **Change:** structured, centralised logs with a request ID; metrics per service (latency, traffic, errors, saturation) and per business flow; distributed tracing; CI/CD with canaries and automatic rollback; infrastructure as code.
- **New problem:** cost and noise. Alert on user-facing SLOs, not on every CPU spike.
- **Deep topic:** [reliability & observability](/fundamentals/reliability-and-observability), [from commit to production](/fundamentals/from-commit-to-production), [CI/CD](/fundamentals/ci-cd-gitlab), [Terraform](/fundamentals/terraform-and-iac).

In an interview, this stage is often skipped. Mentioning it unprompted is a senior signal ([standing out](/fundamentals/standing-out)).

## Stage 9: shard and specialise the data tier

```
            ┌─▶ [ shard A: users 0–33% ]
 app ─▶ router ─▶ [ shard B: users 33–66% ]      search ─▶ [ Elasticsearch ]
            └─▶ [ shard C: users 66–100% ]       geo    ─▶ [ Redis GEO ]
```

- **Symptom:** **writes** exceed what the largest primary can take, or the data no longer fits comfortably on one machine; vacuum, backups and index builds take hours. Separately, some queries (full-text search, "near me", analytics) are a poor fit for the main database no matter its size.
- **Change:** partition rows across many databases by a shard key, or move to a store that partitions natively. Move specialised access patterns to specialised stores fed from the source of truth.
- **New problem:**

| Problem sharding creates | Mitigation |
|---|---|
| Resharding when shards fill up unevenly | Consistent hashing, or many logical shards on fewer machines |
| Hot keys (a celebrity, a viral post) | Split the key, cache it, give it dedicated capacity |
| Cross-shard joins | Denormalise; run analytical joins in a warehouse |
| Cross-shard transactions | Choose a shard key that keeps transacted data together; sagas otherwise |
| Several stores out of sync | One source of truth; others fed by CDC or events |

- **Deep topic:** [database scaling](/fundamentals/database-scaling), [consistent hashing](/fundamentals/consistent-hashing), [NoSQL deep dive](/fundamentals/nosql-deep-dive), [search & inverted indexes](/fundamentals/search-and-inverted-indexes), [geospatial indexing](/fundamentals/geospatial-indexing), [unique ID generation](/fundamentals/unique-id-generation), [distributed transactions](/fundamentals/distributed-transactions).

## Stage 10: split into services

- **Symptom:** teams block each other on one deployable; one component needs different scaling or reliability (payments vs recommendations); a bug in one feature takes down unrelated ones.
- **Change:** split along business boundaries into separately deployed services, each owning its data, behind an API gateway.
- **New problem:** network calls instead of function calls (timeouts, retries, partial failure), distributed transactions, harder debugging, and much more operational surface.
- **Deep topic:** [microservices vs monolith](/fundamentals/microservices-vs-monolith), [API design](/fundamentals/api-design), [proxies, gateways & ingress](/fundamentals/proxies-gateways-and-ingress).

This stage is placed late deliberately. Splitting services is an organisational scaling tool more than a traffic scaling one.

## Stage 11: multiple regions

```
          GeoDNS
         ┌──┴───┐
   [ region A ]  [ region B ]      each: LB → app → cache → DB
         └─ async replication ─┘
```

- **Symptom:** a whole-region outage would be unacceptable to the business; global users see 150 ms+ round trips; data residency laws require data to stay in a country.
- **Change:** run the stack in two or more regions with DNS-based routing. Either **active–passive** (one region serves, the other is a warm standby) or **active–active** (both serve; users or data partitioned by region, often as "cells").
- **New problem:** cross-region replication lag and write conflicts, consistency choices per data type, doubled infrastructure cost, keeping config and deploys in sync, and failover that has to be rehearsed to work.
- **Deep topic:** [replication](/fundamentals/replication), [CAP & PACELC](/fundamentals/cap-pacelc-consistency), [consensus & leader election](/fundamentals/consensus-and-leader-election), [time, clocks & ordering](/fundamentals/time-clocks-and-ordering), [AWS core services](/fundamentals/aws-core-services).

## The whole journey on one page

| Stage | Symptom | Change | New problem |
|---|---|---|---|
| 0 | It's a prototype | One box | Total SPOF |
| 1 | App and DB fight for resources | Separate DB | Network hop per query |
| 3 | One app server can't take peak | LB + stateless app tier | Local state must move out |
| 4 | DB load is mostly reads | Read replicas | Replication lag |
| 5 | Same hot rows read constantly | Cache | Invalidation, stampedes |
| 6 | Files dominate bandwidth | Object storage + CDN | Edge invalidation, egress cost |
| 7 | Slow side-work in requests; spikes | Queues and workers | Eventual consistency, idempotency |
| 8 | Can't see or deploy safely | Observability, CI/CD, IaC | Cost and alert noise |
| 9 | Writes or data exceed one primary | Shard; specialised stores | Hot keys, cross-shard queries |
| 10 | Teams and components block each other | Services | Distributed failure modes |
| 11 | Region outage or global latency | Multi-region | Conflicts, cost, failover drills |

The order isn't fixed. A video product needs Stage 6 on day one; an internal tool may never pass Stage 4. **The symptom decides the order, not the list.**

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Start with microservices and Kubernetes so you won't have to migrate later." | You pay the operational cost every day before you get any benefit. Most products should start as a modular monolith. |
| "Read replicas scale writes." | Every replica replays every write. Only partitioning spreads writes. |
| "Sharding is the first thing to do for scale." | It's the most expensive step. Indexes, a bigger instance, caching and replicas come first. |
| "A cache is a performance tweak." | A cache changes correctness (staleness) and availability (what happens when it's cold or down). Design for both. |
| "Multi-region means active–active." | Active–passive is simpler and enough for most availability goals. Active–active is for latency or very strict uptime, and it brings conflicts. |
| "Each stage is done once." | Systems revisit stages: a new feature can bring back a hot table that needs its own cache or partitioning. |

## Interview questions

### Q: Your single Postgres primary is at 80% CPU. What do you do, in order?
First find out *why*: slow queries and missing indexes are the most common cause. Then a bigger instance (cheap and fast), then a cache for hot reads, then read replicas for read traffic. Only if **writes** are the bottleneck do I partition or shard, because it's the most expensive step.

### Q: Why can't you just add web servers without changing anything else?
Because if servers hold session state in memory, a user's next request may land on a server that doesn't know them. You either need sticky sessions (uneven load, lost sessions on failure) or, better, a stateless tier with state in a shared store or signed tokens.

### Q: What's the catch with read replicas?
Replication lag. A user who just updated their profile may read the old value from a replica. Mitigate with read-your-writes routing, monotonic reads by sticking a user to one replica, or reading critical data from the primary.

### Q: Why, from first principles, do replicas scale reads but not writes?
A replica must apply every write the primary accepts to stay a copy, so adding replicas adds total write work instead of dividing it. Reads, though, can be answered by any copy, so they spread. To divide writes, each machine has to own a different subset of the data, which is partitioning.

### Q: Walk me through what happens when you add a queue between the API and email sending.
The API now writes the order and publishes an "order placed" message, then returns immediately. A worker consumes it and sends the email, retrying on failure. The user gets a faster response, a spike in orders builds up a backlog instead of overwhelming the email provider, but the email arrives a little later and the worker must be idempotent because it may see the message twice.

### Q: Active–active multi-region sounds best. Why not always do it?
Because two regions accepting writes to the same data must resolve conflicts, and coordinating them synchronously adds a cross-region round trip (~100 ms) to every write. Most systems partition users by region so each region owns its users' data, or run active–passive.

### Q: What is the celebrity problem and how do you handle it?
Sharding by user puts a celebrity's data on one shard, which then receives a huge share of traffic. Options: dedicated capacity or extra replicas for hot keys, splitting the key, caching hot objects at several layers, and treating celebrities differently in the product (pull instead of push for their followers' feeds).

### Q: When would you split a monolith into services?
When teams block each other on releases, or components have genuinely different scaling, reliability or security needs. Not for traffic alone: a stateless monolith scales horizontally just fine. The cost is network calls instead of function calls and much more to operate.

## Interview soundbites

- "I'll add each layer only when a number tells me the previous one breaks."
- "The web tier is stateless, so scaling it is just adding instances behind the load balancer."
- "Replicas scale reads; only partitioning scales writes, and it's my last resort."
- "Every cache I add is a staleness decision, so I'll say what can be stale and for how long."
- "Every box on this diagram has a twin in another availability zone."

## Further reading

- Alex Xu, *System Design Interview – An Insider's Guide*, Vol. 1: the "scale from zero to millions" chapter.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 5 (Replication) and ch. 6 (Partitioning).
- Michael Nygard, *Release It!*: what breaks in production as systems grow, and stability patterns.
- Previous: [back-of-envelope estimation](/fundamentals/back-of-envelope-estimation). Next: [standing out](/fundamentals/standing-out).
- Related: [Scaling thresholds & decisions](/fundamentals/scaling-thresholds-and-decisions).
