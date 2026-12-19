---
title: Resilience Patterns
summary: How cascading failures actually happen (with the queueing maths), then timeouts and deadline propagation, retries with backoff, jitter and budgets, circuit breakers, bulkheads, fallbacks, load shedding and backpressure, idempotency keys, hedged requests and health checks, and how they stack on one call.
category: Design Patterns
order: 101
---

## The problem: one slow dependency takes everything down

Most outages in distributed systems aren't caused by something crashing. They're caused by something getting **slow**.

Picture an API with 200 worker threads, serving 50 requests per second. Each request calls a recommendations service that normally answers in 20 ms. By Little's law (concurrency = arrival rate × time in system), that uses about **50 × 0.02 = 1 thread** on average. Plenty of headroom.

Now recommendations gets slow and every call hangs until a 30-second default timeout:

```
concurrency needed = 50 req/s × 30 s = 1,500 threads
available          = 200 threads
time to exhaust    = 200 / 50 = 4 seconds
```

Within four seconds every thread is stuck waiting on recommendations. Requests that don't even *need* recommendations (login, checkout) now queue behind them and time out. Your service looks dead to *its* callers, whose threads pile up waiting on you, and the failure climbs up the call graph. That's a **cascading failure**, and a slow dependency causes it more reliably than a dead one (a dead one at least fails fast).

Michael Nygard's *Release It!* (2007) named most of the defences below after studying exactly these outages. The shared idea: **assume every call across a network will fail or hang, and decide in advance how much damage it's allowed to do.**

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Timeout** | The longest a caller will wait for one attempt before giving up | Not a fix for slowness; it caps the damage |
| **Deadline** | An absolute point in time by which the *whole* request must finish, passed down to every callee | Not per-hop; each hop gets what's *left* of the deadline |
| **Retry** | Repeating a failed attempt, hoping the failure was transient | Not safe for every operation; only idempotent ones, or ones made idempotent |
| **Circuit breaker** | A state machine that stops calling a dependency after it fails too often, then probes for recovery | Not a retry mechanism; it *prevents* calls |
| **Bulkhead** | A dedicated, bounded slice of resources (threads, connections, queue slots) per dependency or tenant | Not rate limiting; it limits *concurrency*, not rate |
| **Fallback** | The response you give when the real one isn't available | Not error handling in general; it's a deliberate degraded result |
| **Load shedding** | Rejecting some requests on purpose when overloaded, so the rest succeed | Not a failure; it's choosing which work to drop |
| **Backpressure** | A signal from a slow consumer telling producers to slow down | Not shedding; nothing is dropped, the producer waits |
| **Idempotency** | Doing an operation twice has the same effect as doing it once | Not "no side effects"; a PUT has effects, just repeatable ones |

## Explain it like I'm five

Everyday pictures you can use to open an answer, then the one-line bridge to the technical version.

| Pattern | The everyday picture | Bridge to say in the interview |
|---|---|---|
| **Timeout** | Waiting for a friend at the cinema: if they're not there in 10 minutes, you go in without them | "Every call has a maximum wait so a slow dependency can't hold my threads forever." |
| **Retry with backoff and jitter** | A busy phone line: you call back in 1 minute, then 2, then 4, and not at exactly the same second as everyone else | "Retries are spaced out and randomised so we don't hit a recovering service all at once." |
| **Circuit breaker** | The fuse box at home: a short circuit trips the switch so the house doesn't catch fire; later you flip it back on to test | "After too many failures we stop calling, fail fast, and send a trial call later to see if it recovered." |
| **Bulkhead** | A ship's watertight compartments: one hole floods one room, not the whole ship | "Each dependency gets its own small pool, so one slow service can't drown the rest." |
| **Fallback** | The ice-cream van is out of chocolate, so you get vanilla instead of nothing | "If recommendations are down, we show popular items instead of an error." |
| **Load shedding** | A full lift says "next one, please" instead of everyone squeezing in and nobody moving | "Under overload we reject some requests quickly so the rest finish properly." |
| **Backpressure** | A water hose with a tap: the person filling the bucket turns the tap down when it's nearly full | "Bounded queues make producers slow down instead of overflowing memory." |
| **Idempotency key** | A raffle ticket number: showing the same ticket twice doesn't win you two prizes | "The client sends one key per payment, so a retry returns the first result instead of charging twice." |
| **Hedged request** | Asking two shop assistants the same question and listening to whoever answers first | "If a read is slower than p95, we send a backup to another replica and take the first answer." |
| **Liveness vs readiness** | Liveness: is the shopkeeper awake? Readiness: is the shop open for customers yet? | "Liveness restarts a stuck process; readiness just keeps traffic away until it's ready." |

## Where they sit on one call

```
Caller                                                               Dependency
  │ deadline: 800 ms left                                               │
  ├─ bulkhead: take 1 of 20 slots for "payments" ──(full? reject now)   │
  ├─ circuit breaker: open? ──(yes: fallback now, no network call)      │
  ├─ attempt 1 ── timeout 300 ms ───────────────────────────────────────▶│ slow
  │   ✗ timeout → retryable?  yes → budget left? yes                     │
  ├─ wait: backoff 100 ms × random jitter                                │
  ├─ attempt 2 ── timeout min(300 ms, deadline left) ───────────────────▶│ ok
  ◀──────────────────────────────────────────────────────────────────────┘
  └─ record result in breaker's sliding window; release bulkhead slot
```

In practice the outer layers (breaker, retries, timeouts) often live in a client library (Resilience4j, Polly, gRPC's built-in retry policy) or in a sidecar proxy (Envoy, Istio), so application code stays clean. See [proxies, gateways and service mesh](/fundamentals/proxies-gateways-and-ingress).

## Timeouts and deadline propagation

**Every network call gets a timeout.** Many HTTP clients and database drivers default to *infinite* or to very long values. That default is the root cause of the four-second collapse above.

How to choose one:

- Base it on the dependency's real latency: a little above its **p99.9**, not its average. If it normally answers in 50 ms at p99.9, 200 ms is generous; 30 seconds is meaningless.
- Separate **connect timeout** (short, ~100s of ms: is anyone there?) from **request timeout** (how long to wait for the answer).

**Deadlines** fix the problem of stacked timeouts. If the API gives the user 1 s and calls A (timeout 1 s), which calls B (timeout 1 s), B may still be working long after the user gave up. With deadline propagation (built into gRPC, and done by hand with a header elsewhere), the API says "you have until 12:00:00.800"; A passes that on, and B can stop the moment it's already too late. No wasted work on requests nobody is waiting for.

## Retries: backoff, jitter and budgets

Retries are the most useful and most dangerous pattern here.

**Retry only what is retryable:**

| Retry | Don't retry |
|---|---|
| Connection refused or reset, timeouts | 400 Bad Request, 401, 403, 404, 422 (the request is wrong; it'll stay wrong) |
| 503 Service Unavailable, 502/504 from a proxy | 500 caused by a bug (often fails identically) |
| 429 Too Many Requests, **after** the `Retry-After` delay | Non-idempotent writes **without** an idempotency key |

**Exponential backoff** spaces attempts out: wait `base × 2^attempt` (100 ms, 200 ms, 400 ms…) up to a cap, so a struggling dependency gets breathing room.

**Jitter** randomises that wait. Without it, a thousand clients that failed at the same instant all retry at exactly 100 ms, then all at 200 ms: synchronised waves that knock the dependency over again each time. "Full jitter" (wait a random amount between 0 and the backoff value) spreads them out evenly. Marc Brooker's AWS write-up on backoff and jitter showed this sharply reduces both total work and completion time.

**Retry amplification** is why retries need limits. If three layers each make up to 3 attempts:

```
user ─▶ API (3 tries) ─▶ service A (3 tries) ─▶ service B (3 tries) ─▶ DB
worst case calls reaching the DB = 3 × 3 × 3 = 27 per user request
```

Exactly when the database is struggling, it receives 27× the load. Fixes:

- **Retry at one layer only**, usually the one closest to the user or the client library at the edge of the failing hop.
- **Retry budget:** allow retries only while they're a small share of traffic (e.g. retries ≤ 10% of requests over the last minute). During a real outage the budget runs out and retries stop automatically. gRPC and Finagle support this.
- **Circuit breaker** around the call, so an obviously dead dependency gets no retries at all.

## Circuit breaker

An electrical breaker cuts the circuit when current is dangerous, so the house doesn't burn down. The software version cuts calls to a dependency that is clearly failing, so the caller stops wasting threads on it and the dependency gets space to recover.

```
             failure rate ≥ threshold
             (e.g. ≥ 50% of last 100 calls, min 20 calls)
   ┌────────┐ ─────────────────────────────▶ ┌────────┐
   │ CLOSED │                                │  OPEN  │  every call fails immediately
   │ calls  │ ◀───── trial calls succeed ─┐  │        │  (fallback, no network call)
   │ pass   │                             │  └────────┘
   └────────┘                             │       │ after a wait (e.g. 30 s)
        ▲                                 │       ▼
        │                              ┌────────────┐
        └──────────────────────────────│ HALF-OPEN  │  let a few trial calls through
             trial calls fail ──▶ OPEN └────────────┘
```

Details that matter in practice:

- **Count the right failures.** Timeouts and 5xx count; 4xx (the caller's fault) usually shouldn't, or one buggy client trips the breaker for everyone.
- **Use a rate over a sliding window with a minimum number of calls,** not "5 failures in a row". Otherwise 2 failures out of 3 calls at 3 a.m. opens the circuit.
- **Slow calls can count as failures.** Resilience4j can open the breaker when, say, 80% of calls exceed 1 s, which catches the "slow, not dead" case.
- **One breaker per dependency (sometimes per endpoint or per host),** not one global breaker.
- **Make breaker state visible** on dashboards and alerts. An open breaker is an incident signal in its own right.

**Mesh version:** Envoy's *outlier detection* ejects an individual unhealthy host from the load-balancing pool after consecutive errors and brings it back later. It's the same idea applied per instance rather than per dependency.

## Bulkheads

Ships are divided into watertight compartments so a hole floods one compartment, not the whole hull. In software: **give each dependency (or tenant) its own bounded pool of resources**, so one going bad can only exhaust its own pool.

Back to the opening example: give recommendations its own pool of 20 concurrent calls. When it hangs, those 20 slots fill, further recommendation calls are rejected instantly (fallback: no recommendations), and the other 180 threads keep serving login and checkout.

| Bulkhead kind | Example |
|---|---|
| Thread pool or semaphore per dependency | Max 20 concurrent calls to recommendations |
| Connection pool per dependency | A separate DB pool for reporting queries so they can't starve the transactional ones |
| Separate queues or consumer groups | High-priority notifications don't wait behind a marketing blast |
| Separate deployments per tenant or tier | Enterprise customers on their own pods; at the extreme, a whole **cell** per group of tenants ([service architecture patterns](/fundamentals/service-architecture-patterns)) |

## Fallbacks and graceful degradation

When a call fails or the breaker is open, decide what the user sees *before* the incident:

| Fallback | Example | Watch out |
|---|---|---|
| **Cached / stale value** | Last known exchange rate, product page from cache | Label it if staleness matters |
| **Default value** | Popular items instead of personalised recommendations | Must be clearly safe |
| **Degraded feature** | Hide the reviews widget; show "search temporarily limited" | Product must agree it's acceptable |
| **Queue for later** | Accept the order, send the confirmation email when the email service recovers | Needs a durable queue |
| **Fail fast with a clear error** | Payment provider down: "try again in a minute" | Sometimes the only honest answer |

Never fall back silently on **correctness-critical** paths. "The fraud check timed out, so we approved the payment" is a fallback that becomes a loss.

## Load shedding and backpressure

When demand exceeds capacity, something has to give. The choice is between **degrading everyone** (every request slow, most timing out, little useful work done) and **serving some fully and rejecting the rest quickly**. The second is almost always better.

**Load shedding** rejects early and cheaply:

- Reject when the in-flight count or queue wait time crosses a limit, returning **503 with `Retry-After`** (or 429 for a per-client limit).
- Shed by **priority**: drop analytics and prefetch traffic before checkout; drop retries before first attempts.
- Reject at the **front of the stack**: a gateway rejecting in 1 ms costs far less than a request that does 300 ms of work and then times out.
- Under heavy overload some systems switch their queue to **LIFO**: the newest requests still have a user waiting, while the oldest have probably been abandoned already.

**Backpressure** slows producers down instead of dropping their work. It requires **bounded** buffers: when a bounded queue is full, the producer blocks, slows down or gets an error it must handle. TCP flow control, Kafka consumers pulling at their own pace, and reactive streams all work this way. An unbounded queue is the absence of backpressure: memory grows until the process dies, and every item waits minutes. See [message queues](/fundamentals/message-queues-and-kafka).

Rate limiting is the per-client cousin of shedding: it protects you from one caller, while shedding protects you from total load. See [rate limiting](/fundamentals/rate-limiting).

## Idempotency keys

Retries, at-least-once queues and impatient users clicking twice all lead to the same request arriving more than once. For reads that's harmless. For "charge £50" it's a refund ticket.

**Mechanism** (popularised by Stripe's API):

```
1. Client generates a unique key per logical operation:  Idempotency-Key: 7f3c…
2. Server: INSERT key with status "in progress"   (unique constraint on the key)
     ├─ insert fails, stored result exists  → return the stored response, do nothing
     ├─ insert fails, still in progress     → 409, "try again shortly"
     └─ insert succeeds                     → do the work
3. Store the response against the key (with a TTL, e.g. 24 h), in the same transaction
   as the business effect where possible
```

- The key identifies the **operation**, not the HTTP attempt: the client must reuse it on every retry.
- If the same key arrives with a **different payload**, reject it; it's a client bug.
- Inside a system, consumers do the same with message IDs: the **idempotent consumer / inbox** pattern in [data & consistency patterns](/fundamentals/data-consistency-patterns).

## Hedged requests

Tail latency (the p99) often comes from one slow replica: a GC pause, a noisy neighbour, a cold cache. Jeff Dean and Luiz Barroso's *The Tail at Scale* (2013) describes **hedging**: send the request to one replica; if no answer arrives within, say, the p95 latency, send a second copy to another replica and use whichever answers first, cancelling the other.

Because it only fires for the slowest ~5% of requests, it adds roughly 5% load but can cut p99 dramatically. Use it **only for idempotent reads**, and cap it so hedges can't snowball during an overload.

## Health checks, heartbeats and leases

| Check | Question it answers | Typical action | Classic mistake |
|---|---|---|---|
| **Liveness** | Is this process stuck beyond saving? | Restart it | Checking the database in liveness: a DB blip restarts every pod at once |
| **Readiness** | Should this instance receive traffic right now? | Remove from the load balancer until ready | Never failing readiness while warming caches or draining |
| **Deep / dependency check** | Are my dependencies reachable? | Dashboard, alerting | Wiring it into liveness or readiness and turning one dependency's outage into a full fleet outage |

**Heartbeats** let a coordinator notice a dead worker; **leases** (a lock that expires unless renewed) let work be reassigned safely when a worker vanishes. See [Kubernetes](/fundamentals/kubernetes-essentials) and [consensus & leader election](/fundamentals/consensus-and-leader-election).

## When you reach for what

| Situation | Pattern(s) |
|---|---|
| Any network call | Timeout (always), deadline propagation in deep call chains |
| Transient errors on idempotent calls | Retry with backoff + jitter, at one layer, under a budget |
| Dependency down for minutes | Circuit breaker + fallback |
| One dependency must not starve others | Bulkhead |
| Demand above capacity | Load shedding at the edge; backpressure inside pipelines |
| Writes that might be repeated | Idempotency key / idempotent consumer |
| p99 dominated by occasional slow replicas | Hedged requests (reads only) |

## Failure modes in production

| Failure | What happened | Fix |
|---|---|---|
| Thread pool exhaustion | No timeout (or a 30 s one) on a slow dependency | Timeouts from real latency; bulkheads |
| Retry storm | Retries at every layer, no jitter | One retry layer, jitter, budgets, breakers |
| Breaker flapping | Window too small; opens and closes every few seconds | Minimum call count, longer windows, gradual half-open |
| Breaker hides a real outage | Fallback looks normal, nobody notices for hours | Alert on breaker state and fallback rate |
| Liveness restart loop | Liveness depends on the database | Liveness checks only the process itself |
| Double charge | Retry after a timeout on a non-idempotent write | Idempotency keys |
| Synchronised retries after an outage | All clients come back at once (thundering herd) | Jitter; gradual ramp in half-open |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Retries always improve reliability." | Unbudgeted retries multiply load on the dependency that is already failing. |
| "A circuit breaker makes the call succeed." | It makes the call *fail fast*. The fallback decides what the user gets. |
| "Longer timeouts are safer." | Long timeouts tie up threads and turn a slow dependency into your outage. |
| "Bulkheads and rate limits are the same." | Rate limits cap requests per time window; bulkheads cap concurrent use of a resource. |
| "Rejecting requests is a failure; queueing them is safe." | An unbounded queue fails later and worse. Fast rejection keeps the rest healthy. |
| "Idempotency is the server's job only." | The client must send the same key on every retry, or the server can't tell retries apart. |

## Where it's used

- **Payments:** idempotency keys on every charge, tight timeouts and circuit breakers around card networks, no silent fallbacks.
- **Product pages:** bulkheaded calls to reviews, recommendations and inventory, each with a fallback so the page still renders.
- **Service meshes:** Envoy/Istio provide timeouts, retries with budgets and outlier ejection without code changes.
- **Search and storage backends:** hedged requests to cut tail latency across replicas.
- **Public APIs:** rate limits per key plus global load shedding with `Retry-After`.

## Interview questions

### Q: Walk me through how one slow dependency can take down a whole service.
Each call to the slow dependency holds a thread or connection for as long as it waits. By Little's law, concurrency equals rate times latency, so 50 req/s at 30 s needs 1,500 threads; a 200-thread pool is gone in seconds. Then unrelated requests queue behind them and the service appears dead to its own callers, so the failure climbs the call graph. Timeouts and bulkheads cap how much of the pool one dependency can hold.

### Q: Explain the circuit breaker states.
Closed: calls pass and results are recorded in a sliding window. When the failure (or slow-call) rate crosses a threshold with enough calls in the window, it opens and every call fails immediately, usually to a fallback. After a wait it goes half-open and lets a few trial calls through; success closes it, failure opens it again.

### Q: Why add jitter to retries?
Clients that failed at the same moment retry at the same moment, producing synchronised waves that hit the dependency just as it's recovering. Randomising each wait spreads retries out evenly, which lowers peak load and usually finishes the work sooner overall.

### Q: Why, from first principles, can retries make an outage worse?
A retry is extra load sent precisely when the dependency is least able to handle it. Across several layers, retries multiply: 3 attempts at each of 3 layers is 27 calls for one user request. Retry budgets, a single retry layer and circuit breakers keep that multiplication bounded.

### Q: How do you make "create payment" safe to retry?
The client sends an idempotency key that identifies the logical payment and reuses it on retries. The server records the key with a unique constraint before doing the work and stores the result against it, so a repeat returns the stored result instead of charging again. A different payload with the same key is rejected.

### Q: Load shedding or backpressure: which and when?
Backpressure when the producer can wait without harm, as in internal pipelines and stream processors, so no work is lost. Load shedding at the edge for user requests, where waiting just means timing out later; reject quickly with 503 or 429 and `Retry-After`, lowest priority first.

### Q: What should a liveness probe check?
Only whether the process itself is healthy, such as whether the event loop or main thread responds. Never external dependencies: if the database blips and liveness depends on it, Kubernetes restarts every pod at once and turns a short blip into a full outage. Dependency health belongs in dashboards, and sometimes in readiness.

### Q: What are hedged requests and when are they unsafe?
Send a read to one replica, and if it hasn't answered by roughly the p95 latency, send a copy to another and take whichever wins. That trims tail latency for about 5% extra load. It's unsafe for non-idempotent writes and needs a cap so it doesn't add load during an overload.

## Interview soundbites

- "Slow is worse than dead. Every network call gets a timeout based on the dependency's p99.9."
- "I retry once, at one layer, with jitter, under a budget, and behind a circuit breaker."
- "Bulkhead the non-essential dependencies so recommendations can never take down checkout."
- "Under overload I'd rather serve 80% fully and reject 20% fast than serve 100% slowly."
- "Any write that can be retried carries an idempotency key."

## Further reading

- Michael T. Nygard, *Release It!* (2nd ed.): stability patterns and anti-patterns.
- Jeffrey Dean & Luiz André Barroso, *The Tail at Scale* (CACM, 2013).
- Marc Brooker, "Exponential Backoff and Jitter" (AWS Architecture Blog).
- Google, *Site Reliability Engineering*, chapters on handling overload and addressing cascading failures.
- Related: [Reliability & observability](/fundamentals/reliability-and-observability), [Rate limiting](/fundamentals/rate-limiting), [Design patterns map](/fundamentals/design-patterns-map).
