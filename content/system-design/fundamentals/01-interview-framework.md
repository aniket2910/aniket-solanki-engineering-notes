---
title: The System Design Interview Framework
summary: The definitive method for a 45- or 60-minute round — what interviewers actually score, a time-boxed plan, requirements → API → data model → high-level design → deep dives → failure modes → wrap-up, and a map of every building block to its deep topic.
category: Interview Method
order: 1
---

## Why interviews are run this way

A system design round is **open-ended on purpose**. Real design work starts from a vague goal ("let riders book a cab"), not a specification, so the interview hands you a vague goal and watches what you do with it. There is no single right answer to reproduce. The interviewer is collecting evidence about how you would behave in a design review at work.

That evidence is written up against a small set of signals. Knowing them tells you where to spend your 45 minutes.

| Signal the interviewer scores | What "good" looks like | What loses it |
|---|---|---|
| **Problem scoping** | Asks questions that change the design, writes down functional and non-functional requirements, states what is out of scope | Starts drawing in minute one; designs features nobody asked for |
| **High-level design** | A simple design that satisfies *every* functional requirement, with one request walked end to end | Boxes with no data flow; a design that cannot actually serve the main use case |
| **Trade-offs** | Every major choice has a reason, a cost and a condition under which it would change | "Use Kafka because it scales"; listing options without committing |
| **Depth on demand** | Can go two or three levels down on the hard part (data layout, concurrency, failure) when asked | Shallow on everything; collapses at the first "how exactly?" |
| **Operational maturity** | Talks about failure, observability, deploys, migrations and cost without being prompted | Treats the happy path as the design |
| **Communication** | Thinks aloud, checks in, takes hints, keeps the board readable | Monologues, or goes silent for five minutes |

Levels differ mainly in the last three rows. A mid-level candidate is expected to produce a working design with sensible components. A senior candidate is expected to *drive* the session, find the hard part themselves, and reason about failure and operations. See [standing out](/fundamentals/standing-out) for what moves a debrief from "hire" to "strong hire".

A fixed method matters because it frees your attention for the actual problem. You never have to wonder "what next?", and you never forget a phase that is scored.

## Precise definitions

| Term | Meaning | What it is *not* |
|---|---|---|
| **Functional requirement** | Something a user or caller can *do*: "post a photo", "see nearby drivers" | Not a technology ("use WebSockets") and not a quality ("fast") |
| **Non-functional requirement** | A *quality* the system must have, ideally with a number: p99 < 200 ms, 99.95% availability, no lost payments | Not a wish list. "Highly scalable" without a number is not a requirement. |
| **Out of scope** | Things you explicitly decide not to design, said aloud | Not things you forgot. Saying it is what shows prioritisation. |
| **Core entity** | A noun the system stores and reasons about: User, Trip, Message | Not a table design yet; that comes with access patterns |
| **High-level design** | The minimum set of components and data flows that serves every functional requirement | Not the final, scaled architecture |
| **Deep dive** | Two or three levels of detail on the component that is hardest *for this problem* | Not a tour of every box |

## The method at a glance

```
 Requirements ─▶ Estimate ─▶ API ─▶ Data model ─▶ High-level design
   (what, how       (only what     (contract)   (entities +      (simplest design that
    well, not)      decides)                     access paths)    serves every FR)
                                                                        │
     Wrap-up ◀── Bottlenecks & failure modes ◀── Deep dives ◀───────────┘
  (summary, gaps,   (what breaks at peak, when a    (the hard part,
   next steps)       dependency dies, how we'd know)  options → choice)
```

## Time-boxed plans

The **Practice** tab's timer follows the 45-minute plan.

| Phase | 45-minute round | 60-minute round | Output on the board |
|---|---|---|---|
| Requirements | 5 min | 6–8 min | FR list (3–5), NFR list with numbers, out-of-scope list |
| Estimation | 3 min | 4–5 min | QPS (avg, peak), storage per year, one or two numbers that drive decisions |
| API | 3 min | 4–5 min | 3–6 endpoints or events with key parameters |
| Data model | 3 min | 4–5 min | Core entities, keys, the main access patterns |
| High-level design | 10 min | 12–15 min | Boxes and arrows; one request walked end to end |
| Deep dives | 13 min | 18–20 min | 1–2 hard components (2–3 in 60 min) in detail |
| Bottlenecks & wrap-up | 5 min | 5–7 min | Failure walk-through, weaknesses, what's next |
| Buffer / their questions | 3 min | 3–5 min | — |

Two rules make the plan work. First, **watch the clock at the end of high-level design**: if you are past minute 25 of 45, compress and move to deep dives, because that is where most of the score is. Second, **the interviewer can override the plan**. If they want to skip estimation or go straight to one component, follow them; the plan is for when nobody is steering.

## Step 1: requirements

Ask until you can write three short lists.

**Functional requirements**: what the user can do. Keep it to the 3–5 that matter most and confirm them.

> "Riders can request a ride, see nearby drivers, get matched, track the driver live, and pay at the end. I'll treat ratings and scheduled rides as out of scope unless you want them."

**Non-functional requirements**: the qualities, always with a number or a clear priority.

- **Scale**: DAU, peak vs average, read/write ratio, data growth.
- **Latency**: p99 for the critical path (match within 5 s, feed in 200 ms).
- **Consistency vs availability**: what must never be wrong (payments, seat booking) vs what may be stale (like counts, ETAs). See [CAP & consistency](/fundamentals/cap-pacelc-consistency).
- **Durability**: can we ever lose this data?
- **Geography**: one region or global? Data residency?
- **Security and privacy**: who may see what, PII, abuse.

### The clarifying-question checklist

Ask only what changes the design, and say *why* you are asking. The full list, with lines to say, is in the [interview playbook](/playbook).

| Question | What the answer changes |
|---|---|
| Mobile app, web app, or both? | Retries and idempotency, [push notifications](/fundamentals/push-notifications), API versioning for old app builds ([mobile clients](/fundamentals/mobile-clients)) |
| What are the 3–5 most important features? | Scope: what you design end to end |
| How many users (DAU, peak concurrent)? | QPS, connection counts, whether one database is enough |
| Read/write ratio, traffic peaks? | Caching and replicas vs partitioning and queues |
| Do we store media? How large? | [Object storage and CDN](/fundamentals/cdn-and-object-storage), transcoding, bandwidth cost |
| Latency target for the main action? | What must be in memory, how many hops are allowed |
| Does anything need to be real time? | Polling vs SSE vs WebSockets ([real-time communication](/fundamentals/real-time-communication)) |
| What must never be wrong? | Where you pay for [transactions](/fundamentals/transactions-and-acid) and strong consistency |
| Do we need search, ranking or "nearby"? | [Search](/fundamentals/search-and-inverted-indexes) or [geospatial](/fundamentals/geospatial-indexing) indexes |
| Single region or global? Data residency? | Multi-region [replication](/fundamentals/replication) and compliance |
| How long do we keep data? | Storage tiers, archival, deletion jobs |

## Step 2: estimate only what decides something

Use [back-of-envelope estimation](/fundamentals/back-of-envelope-estimation) to answer questions like "one database or many?" and "does this fit in memory?". Say the conclusion, not just the number: "250k location writes/s is too many for one Postgres primary, so current locations live in an in-memory geo index."

## Step 3: API

Write 3–6 endpoints or events. This forces you to decide what the client sends, what comes back, and which calls are synchronous.

```
POST /v1/rides            { pickup, dropoff, idempotencyKey } → { rideId, status }
GET  /v1/rides/{id}       → { status, driver, eta }
WS   /v1/rides/{id}/live  ← driver location events
```

Mention pagination, idempotency keys on anything that changes money or state, and how the client learns about changes. See [API design](/fundamentals/api-design) and [REST & HTTP](/fundamentals/rest-and-http).

## Step 4: data model

List the core entities, their keys, and **the access patterns** ("get a user's last 20 trips", "find drivers within 2 km"). The access patterns, not the entities, decide the store and the partition key.

- Relational fits when you need joins, constraints and multi-row transactions ([ER model](/fundamentals/er-model-and-relational-schema), [normalisation](/fundamentals/normalization)).
- Key-value or wide-column fits when every query is "by key" at very high volume ([NoSQL deep dive](/fundamentals/nosql-deep-dive)).
- [Choosing a database](/fundamentals/choosing-a-database) has the full decision table.

## Step 5: high-level design

Draw the simplest architecture that satisfies every functional requirement, then **walk one request end to end**, naming each hop. For every box, be ready to say why it is there and what you would use, with one alternative.

```
Client ─▶ DNS ─▶ CDN ─▶ Load balancer ─▶ API gateway ─▶ services ─▶ cache ─▶ database
                                                            └──▶ queue ─▶ workers ─▶ search / object storage
```

Not every design needs every box. Start with the fewest that work, and add a box only when a requirement or a number asks for it.

## The building blocks map

This is the map into the rest of the playbook. Components are listed in the order a request meets them. For each, the question in the middle column tells you whether this design needs it.

| Building block | Do I need it? Ask… | Deep topic |
|---|---|---|
| Web client | Is there a browser UI? How does it render, cache and fetch? | [Web clients](/fundamentals/web-clients) |
| Mobile client | Are there app builds I can't force-upgrade, flaky networks, offline use? | [Mobile clients](/fundamentals/mobile-clients), [push notifications](/fundamentals/push-notifications) |
| Network basics | Which protocol and layer does this hop use? | [Networking & OSI](/fundamentals/networking-osi), [TLS & HTTPS](/fundamentals/tls-and-https) |
| DNS | How do users find us, and how do we fail over between regions? | [DNS](/fundamentals/dns) |
| CDN | Is there static or cacheable content, or users far from our region? | [CDN & object storage](/fundamentals/cdn-and-object-storage) |
| Load balancer | Is there more than one instance of anything? | [Scaling & load balancing](/fundamentals/scaling-and-load-balancing) |
| API gateway / ingress | Many services behind one API, auth, per-client quotas? | [Proxies, gateways & ingress](/fundamentals/proxies-gateways-and-ingress), [rate limiting](/fundamentals/rate-limiting), [OAuth, OIDC & JWT](/fundamentals/oauth-oidc-jwt) |
| Real-time channel | Must the server push updates within seconds? | [Real-time communication](/fundamentals/real-time-communication) |
| Services | One deployable or many? Do parts scale or fail differently? | [Microservices vs monolith](/fundamentals/microservices-vs-monolith), [API design](/fundamentals/api-design) |
| Compute platform | Containers, Kubernetes or functions? | [Docker](/fundamentals/docker-and-containers), [Kubernetes](/fundamentals/kubernetes-essentials), [serverless](/fundamentals/serverless) |
| Cache | Are reads hot, repeated and tolerant of brief staleness? | [Caching](/fundamentals/caching), [Redis](/fundamentals/redis) |
| SQL database | Do I need joins, constraints, multi-row transactions? | [Choosing a database](/fundamentals/choosing-a-database), [transactions](/fundamentals/transactions-and-acid), [concurrency control](/fundamentals/concurrency-control), [query optimisation](/fundamentals/query-optimization) |
| NoSQL database | Is every query by key, at a write rate one primary can't take? | [NoSQL deep dive](/fundamentals/nosql-deep-dive), [storage engines](/fundamentals/storage-engines) |
| Scaling the data tier | Has one primary run out of reads, writes or disk? | [Database scaling](/fundamentals/database-scaling), [replication](/fundamentals/replication), [consistent hashing](/fundamentals/consistent-hashing) |
| IDs | Do many writers need unique, maybe sortable IDs? | [Unique ID generation](/fundamentals/unique-id-generation) |
| Queue / stream | Is there slow work, a spike to absorb, or many consumers of one event? | [Message queues & Kafka](/fundamentals/message-queues-and-kafka), [event-driven architecture](/fundamentals/event-driven-architecture) |
| Workers / pipelines | Is there background, batch or continuous processing? | [Batch & stream processing](/fundamentals/batch-and-stream-processing), [change data capture](/fundamentals/change-data-capture) |
| Search | Full-text, fuzzy or faceted queries? | [Search & inverted indexes](/fundamentals/search-and-inverted-indexes) |
| Geo index | "Near me" queries? | [Geospatial indexing](/fundamentals/geospatial-indexing) |
| Object storage | Files, images, video, backups, exports? | [CDN & object storage](/fundamentals/cdn-and-object-storage) |
| Coordination | Leader election, locks, exactly one owner of something? | [Consensus & leader election](/fundamentals/consensus-and-leader-election), [time, clocks & ordering](/fundamentals/time-clocks-and-ordering) |
| Cross-service writes | Must several services change together or not at all? | [Distributed transactions](/fundamentals/distributed-transactions), [CAP & consistency](/fundamentals/cap-pacelc-consistency) |
| Observability | How will we know it's broken, and where? | [Reliability & observability](/fundamentals/reliability-and-observability) |
| Delivery & infra | How does code reach production safely? | [From commit to production](/fundamentals/from-commit-to-production), [CI/CD](/fundamentals/ci-cd-gitlab), [Terraform](/fundamentals/terraform-and-iac), [AWS core services](/fundamentals/aws-core-services) |

[Scaling from zero to millions](/fundamentals/scaling-zero-to-millions) tells the same list as a story: which symptom makes you add each block.

## Step 6: drive the deep dive

The deep dive is where most of the score is decided. Drive it rather than waiting to be asked.

1. **Name the hard part early.** "The interesting problem here is matching a driver to exactly one rider under concurrency." If you're unsure, offer two and ask: "Shall I go deeper on matching or on payments?"
2. **State the naive approach and why it breaks**, using your numbers. "One `UPDATE drivers SET busy` per match works until two matchers pick the same driver in the same millisecond."
3. **Lay out two or three options** with a sentence each on their cost.
4. **Commit** to one, with the trade-off sentence below.
5. **Go one level deeper than comfortable**: data layout, the exact query, the lock, what happens on retry, what happens if this node dies mid-operation.
6. **Close the loop**: show how the choice changes the diagram, then move on.

Typical hard parts by pattern:

| Pattern | Hard part | Go to |
|---|---|---|
| Feeds | Fan-out on write vs read, celebrities | [Caching](/fundamentals/caching), [message queues](/fundamentals/message-queues-and-kafka) |
| Booking / inventory | No double-booking under contention | [Concurrency control](/fundamentals/concurrency-control), [transactions](/fundamentals/transactions-and-acid) |
| Chat | Ordering, delivery to offline users, presence | [Real-time communication](/fundamentals/real-time-communication), [time, clocks & ordering](/fundamentals/time-clocks-and-ordering) |
| Ride hailing / maps | Nearby search at high write rates | [Geospatial indexing](/fundamentals/geospatial-indexing), [Redis](/fundamentals/redis) |
| Payments / orders | Exactly-once effects across services | [Distributed transactions](/fundamentals/distributed-transactions), [event-driven architecture](/fundamentals/event-driven-architecture) |
| URL shortener / IDs | Unique short IDs at scale, read-heavy caching | [Unique ID generation](/fundamentals/unique-id-generation) |
| Anything big | Partitioning and hot keys | [Database scaling](/fundamentals/database-scaling), [consistent hashing](/fundamentals/consistent-hashing) |

## Step 7: bottlenecks and failure modes

Walk the diagram box by box and ask three questions of each:

- **What breaks first at peak?** The database primary, a hot partition, a fan-out job, a third-party API.
- **What happens when it dies?** Is there a replica, a fallback, a degraded mode? Is it a single point of failure?
- **How would we know?** Which metric or alert fires, and which user-facing SLO is at risk?

Then name the cross-cutting protections: timeouts and retries with backoff on every network call, idempotency on retries, [rate limiting](/fundamentals/rate-limiting) at the edge, back-pressure through queues, and [observability](/fundamentals/reliability-and-observability) with a request ID through every hop.

## Step 8: wrap-up

In the last few minutes: summarise the design in two sentences, name the two weakest points with a direction for each, and say what you'd build next with more time. Leave room for the interviewer's questions.

## How to talk about trade-offs

Use this sentence shape for every major choice:

> "I'll use **X** because **requirement R** needs **property P**. The cost is **C**, which is acceptable because **reason**. If **condition changes**, I'd switch to **Y**."

> "I'll store trips in PostgreSQL because trip state changes and payments need ACID transactions. The cost is harder write scaling, acceptable because trip writes are about 1k/s. If we grow 50×, I'd shard by city."

## Handling "I don't know"

You will hit something you don't know. How you handle it is itself scored.

| Situation | What to do |
|---|---|
| You don't know a specific product's internals | Say so, then reason from first principles: "I haven't run Cassandra, but an LSM-based store would make writes cheap and reads need compaction, so…" |
| You don't know a number | Estimate it out loud with stated assumptions; round and move on |
| You're stuck on the deep dive | Restate the constraint, try the naive solution, find where it breaks, and ask a narrowing question |
| The interviewer hints | Take it. Following a hint with your own reasoning is a positive signal, not a failure |

Never bluff a specific fact you can't defend. "I'm not certain; my guess is Y because Z" reads as senior. A confident wrong detail, exposed by one follow-up, damages everything around it.

## Using the canvas

The board is part of your communication. On the canvas in this app (or any whiteboard):

- **Keep requirements and numbers visible** in a `note` in one corner, so you can point at them when justifying choices.
- **Lay components out left to right in request order**: clients on the left, data stores on the right, async paths below.
- **Label arrows** with what flows and how (sync HTTP, WebSocket, event on a topic).
- **Draw the simple version first** and change it in place when a number breaks it, so the interviewer sees *why* each box arrived.
- **Point while you talk.** "The request comes in here, misses the cache here, reads the primary here."

## Bridging theory to your own experience

Interviewers trust a design more when they can see you have operated something like it. You don't need to have built Twitter; you need to connect a pattern to something real.

The move is short: **pattern → where you saw it → what it taught you about the trade-off**.

> "For the outbox here: in a system I worked on, we published events straight after the database commit, and a crash between the two lost events. We moved to an outbox table read by a relay, which cost us a few hundred milliseconds of delay but made events reliable."

Good material from everyday web work:

- A cache that caused a stale-data bug, and how invalidation was fixed.
- A Kafka consumer that needed to be idempotent because of redelivery.
- A slow Postgres query fixed with an index or a rewrite.
- A deploy or migration that had to be backward compatible.
- An autoscaling or pod resource issue on Kubernetes.

Keep it to two or three sentences, keep it relevant to the current box, and be honest about your part ("my team did X; I owned Y"). One or two of these in a round is plenty.

## Red flags and green flags

| Red flag | Green flag |
|---|---|
| Kafka, microservices or Kubernetes in minute two with no requirement driving it | Restates requirements and confirms them before drawing |
| No numbers, or ten minutes of arithmetic that decides nothing | Names the hard part early: "the interesting problem here is…" |
| "Use NoSQL because it scales", without saying which kind or which access pattern | Offers options with costs, then commits |
| Ignores failure: what if the cache, a service or a region dies? | Talks about idempotency, retries and timeouts for every call that matters |
| Doesn't answer the question asked when redirected | Mentions observability, rollout and migration without being asked |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "There's a correct architecture and I'm graded on matching it." | You're graded on reasoning. Two different designs can both score highly if each choice is justified. |
| "Reaching for Kafka and microservices early shows seniority." | It shows the opposite. Seniors add complexity when a requirement forces it, and can say which one. |
| "More boxes means a better design." | Every box is a thing to run, secure and debug. The best design is the simplest one that meets the requirements. |
| "I should cover every component in depth." | Breadth first at a shallow level, then depth on one or two hard parts. Shallow everywhere scores poorly. |
| "Estimation needs to be precise." | Within an order of magnitude is enough. It only exists to make a decision. |
| "Saying 'I don't know' fails the round." | Reasoning aloud from what you do know is a strong signal. Bluffing is what fails. |
| "The interviewer's hint means I've failed." | Hints are part of the format. Taking one well is collaboration, which is scored. |

## Interview questions

### Q: The interviewer says "design Twitter". What do you do in the first two minutes?
Ask about scope and scale before drawing: which features (post, follow, home timeline, search?), how many users and how read-heavy, text or media, and latency expectations for the timeline. Then restate three to five functional requirements and the non-functional ones with numbers, name what's out of scope, and confirm.

### Q: Why do interviewers want requirements before design, from first principles?
Because every component is a trade-off, and a trade-off can only be judged against a requirement. Without "p99 under 200 ms" or "never double-charge", there is no way to say whether a cache or a transaction is worth its cost. Requirements are the scoring function for your own design.

### Q: How do you decide what to deep-dive into?
The part that is genuinely hard for this system and that the numbers point at: fan-out for feeds, matching for ride-hailing, ordering for chat, contention for booking. Name it early, check the interviewer agrees, then go from naive approach to options to a committed choice.

### Q: Walk me through what happens to a request in your high-level design.
Name each hop in order: DNS resolves to the CDN or load balancer, the gateway authenticates and rate-limits, a stateless service handles it, reads hit the cache then the database on a miss, and side effects go onto a queue for workers. At each hop say what could fail and what protects it. This is the single best way to show the design actually works.

### Q: You're running out of time. What do you cut?
Breadth, not correctness. Keep the core flow working end to end, list what you'd add (analytics, admin, fraud) in one sentence, and use the last minutes for bottlenecks and trade-offs, which are scored heavily.

### Q: What if the interviewer challenges your choice?
Treat it as a hint, not an attack. Restate their concern, compare honestly, and either defend with a requirement ("we need transactions here") or adapt. Changing your mind for a stated reason is a positive signal.

### Q: How is a 60-minute round different from a 45-minute one?
The phases are the same; the extra time goes almost entirely into depth. Expect two or three deep dives instead of one or two, and more probing on failure, data migration and operations. Don't spend the extra time drawing more boxes.

## Interview soundbites

- "Before drawing anything, let me pin down scope and scale."
- "This number tells me a single primary won't take the writes, so…"
- "The interesting problem here is X. Shall I go deep there?"
- "I'm starting with the simplest thing that works and I'll change only what the numbers break."
- "I'm not certain how that product does it internally; from first principles I'd expect…"

## Further reading

- Alex Xu, *System Design Interview – An Insider's Guide*, Vol. 1: the framework chapter.
- Martin Kleppmann, *Designing Data-Intensive Applications*: the reasoning behind most deep dives.
- Next: [back-of-envelope estimation](/fundamentals/back-of-envelope-estimation), [scaling from zero to millions](/fundamentals/scaling-zero-to-millions), [standing out](/fundamentals/standing-out).
- Related: [Scaling thresholds & decisions](/fundamentals/scaling-thresholds-and-decisions), [Security in system design](/fundamentals/security-in-system-design).
