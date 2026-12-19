---
title: Reliability, Failure Handling & Observability
summary: Availability maths, SLIs/SLOs and error budgets, metrics/logs/traces and how Prometheus and APM agents actually collect them, alerting on symptoms, on-call and incident response, resilience patterns, and disaster recovery (RPO/RTO).
category: Running It
order: 90
---

## The problem: at scale, something is always broken

On one server, failure is an event. You notice it, you SSH in, you read the log, you restart the process. At scale that model collapses:

- **Failure becomes continuous.** If one disk fails roughly every few years, a fleet of thousands sees failures every week. Add pods being rescheduled, nodes being drained, deploys several times a day, and dependencies with their own bad days, and "everything healthy" stops being a normal state.
- **You can't look at it directly.** A request touches a load balancer, a gateway, six services, a cache, a database and a queue. Its 2-second latency could come from any of them. You can't SSH into 500 pods, and the pod that misbehaved has probably been replaced already.
- **Users notice before you do.** Without instrumentation, the first alert is a support ticket or a social media post.

So reliability splits into two disciplines that only work together:

1. **Design for failure**: assume every component and every network call will fail, and decide in advance what happens when it does (redundancy, timeouts, retries, degradation, recovery).
2. **Observability**: make the system explain itself from the outside, so you can answer questions you didn't know you'd need to ask, without shipping new code to ask them.

Google's Site Reliability Engineering book (2016) turned much of this into a shared vocabulary: SLOs, error budgets, the four golden signals, blameless postmortems. Most of the terms below come from there.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Availability** | The fraction of time (or of requests) for which the system does its job correctly, as users experience it | Not "the process is running". A server returning 500s is up but not available. |
| **Reliability** | The probability the system performs correctly over a period, including correct results, not just responses | Not a synonym for uptime; a fast wrong answer is a reliability failure |
| **SLI** (indicator) | A measured ratio of good events to total events, e.g. "requests answered with non-5xx in < 300 ms ÷ all requests" | Not a raw metric like CPU %. An SLI is something a user would care about. |
| **SLO** (objective) | An internal target for an SLI over a window: "99.9% of checkout requests succeed over 30 days" | Not 100%. A 100% target is impossible and freezes all change. |
| **SLA** (agreement) | A contract with customers: a promise plus a penalty (credits, refunds) if missed | Not the same as the SLO. The SLA is looser so you breach the SLO first and have time to react. |
| **Error budget** | 1 − SLO: the amount of unreliability you're *allowed* over the window | Not a target to hit. It's permission to take risk (deploys, experiments). |
| **Monitoring** | Watching known indicators and alerting when they cross thresholds | Answers questions you predicted in advance |
| **Observability** | How well you can infer internal state from external outputs (metrics, logs, traces) | Not a tool you buy. It's a property of how the system is instrumented. |
| **MTTD / MTTR** | Mean time to detect / to recover (restore service) | MTTR is about restoring service, not fixing the root cause |

## Availability maths

### Nines to downtime

Using a 30-day month (43,200 minutes) and a 365-day year:

| Availability | Downtime per month | Downtime per year | Realistic for |
|---|---|---|---|
| 99% ("two nines") | 7.2 hours | 3.65 days | Internal tools, batch systems |
| 99.5% | 3.6 hours | 1.83 days | Non-critical services |
| 99.9% ("three nines") | 43.2 minutes | 8.76 hours | Most product APIs |
| 99.95% | 21.6 minutes | 4.38 hours | Important customer-facing services |
| 99.99% ("four nines") | 4.3 minutes | 52.6 minutes | Payments, auth, core platform |
| 99.999% ("five nines") | 26 seconds | 5.3 minutes | Telecom, some infrastructure; needs automated failover everywhere |

The useful intuition: **every extra nine is ten times less downtime, and usually much more than ten times the cost.** At four nines a single 5-minute manual rollback uses the whole month. That's why higher nines require automation, not heroics.

### Serial vs parallel availability

**Serial (dependencies in a chain):** a request succeeds only if *every* component works, so availabilities multiply.

```
Client → LB (99.99%) → API (99.9%) → DB (99.95%)
Overall ≈ 0.9999 × 0.999 × 0.9995 ≈ 0.9984  →  99.84%
```

The chain is less available than its weakest link. Ten services at 99.9% in series give about 99.0%. This is why deep synchronous call chains are dangerous, and why a service cannot honestly promise more nines than its hard dependencies.

**Parallel (redundant copies, any one is enough):** the system fails only if *all* copies fail at once.

```
Two independent instances, each 99%:
P(both down) = 0.01 × 0.01 = 0.0001  →  availability 99.99%
```

The catch is the word **independent**. Two instances in the same AZ, on the same deploy, reading the same bad config, fail together. Real redundancy means different failure domains (AZs, regions, deploy waves), and the failover mechanism itself has to be reliable.

## SLIs, SLOs and error budgets

### Choosing SLIs

Pick a handful per user journey, measured as close to the user as practical (load balancer logs or the client, not CPU on the server):

| Journey type | Typical SLIs |
|---|---|
| Request/response API | Availability (non-5xx ÷ total), latency (% under a threshold) |
| Data pipeline | Freshness (% of data processed within N minutes), correctness |
| Storage | Durability, read/write success rate |
| Async job / queue consumer | % of jobs completed within N seconds of being enqueued |

Express latency SLIs as "**% of requests faster than X**", not as an average or even as "p99 < X". A ratio of good events to total events can be summed across instances and turned straight into a budget.

### Worked example: an error budget

Checkout API, SLO = **99.9% of requests succeed (non-5xx, under 1 s) over a rolling 30 days**. Traffic is 50 million requests a month.

```
Error budget   = 0.1% × 50,000,000 = 50,000 bad requests per 30 days
In time terms  = 0.1% × 43,200 min ≈ 43 minutes of full outage
```

Average traffic is 50,000,000 ÷ 2,592,000 s ≈ 19 requests/second. Now a bad deploy makes 25% of requests fail, and nobody notices for 3 hours:

```
19.3 req/s × 10,800 s × 0.25 ≈ 52,000 bad requests  →  budget exhausted
```

One partial incident that went undetected for an afternoon used the whole month. The same deploy caught by an alert and rolled back in 15 minutes would have cost about 4,300 bad requests, under 9% of the budget. That's how numbers turn reliability into a conversation instead of a feeling, and why detection time matters as much as prevention.

### How the budget drives decisions

The budget aligns product and operations teams, because both agree on the policy *before* an incident:

| Budget state | What the team does |
|---|---|
| Plenty left | Ship freely, run experiments, do risky migrations |
| Burning fast | Slow releases, add canaries, prioritise the top reliability issue |
| Exhausted | Freeze non-urgent feature releases; only reliability fixes and security patches ship until the budget recovers |
| Consistently unspent | The SLO may be too loose, or you are being too cautious: ship faster |

A budget that's never spent is also a signal. Users don't notice the difference between 99.99% and 99.999% if their mobile network is 99% reliable.

## The three pillars of telemetry

| Pillar | Shape | Answers | Cost driver | Typical tools |
|---|---|---|---|---|
| **Metrics** | Numbers aggregated over time, tagged with labels | Is it healthy? How is it trending? Should we page? | Number of unique time series (cardinality) | Prometheus, CloudWatch, New Relic, Datadog |
| **Logs** | Timestamped records of individual events | What exactly happened to this request or user? | Volume (GB ingested and retained) | OpenSearch/ELK, Loki, CloudWatch Logs, New Relic Logs |
| **Traces** | A tree of timed spans for one request across services | Where did the time go? Which dependency failed? | Number of spans kept (sampling rate) | OpenTelemetry, Jaeger, Tempo, X-Ray, New Relic APM |

The usual debugging flow uses all three: a **metric** alert says checkout errors are up; an exemplar or filter leads to a **trace** showing the payment-service span timing out; the trace ID leads to the **logs** for that exact request showing "connection pool exhausted".

### Metrics

Metric types (Prometheus names, but the ideas are universal):

| Type | What it is | Example | How you query it |
|---|---|---|---|
| **Counter** | Only goes up (resets to 0 on restart) | `http_requests_total` | Take its rate of increase; the raw value is meaningless |
| **Gauge** | Goes up and down; a snapshot | `queue_depth`, `memory_bytes`, `db_connections_in_use` | Read the current value, min/max over time |
| **Histogram** | Counts observations into buckets (`le="0.1"`, `le="0.5"`, …) | `http_request_duration_seconds` | Estimate percentiles from buckets; aggregatable across instances |
| **Summary** | Computes percentiles inside each process | Client-side p99 | Cannot be meaningfully combined across instances |

**Why averages lie.** Latency distributions have long tails. Suppose 98 requests take 50 ms and 2 take 3 s:

```
Average = (98 × 50 + 2 × 3,000) / 100 = 109 ms     ← looks fine
p99     = 3,000 ms                                ← 1 in 100 users waits 3 s
```

And it gets worse with fan-out: a page that calls 20 backends, each with a p99 of 1 s, will be slow for roughly 1 − 0.99²⁰ ≈ 18% of page loads. So track p50 (typical), p95/p99 (tail), and max, and never average percentiles from different instances: you can't average two p99s into a p99. Aggregate the histogram buckets first, then compute the percentile.

**Cardinality explosion.** Every unique combination of label values is a separate time series that the metrics database must store and index.

```
http_requests_total{service, route, method, status}
  10 services × 50 routes × 4 methods × 10 statuses = 20,000 series   ← fine
add user_id with 1,000,000 users                    = 20 billion      ← the database falls over
```

Rule: labels must have a **small, bounded** set of values (route templates like `/orders/:id`, not raw URLs; status class, not error message). Per-user or per-request detail belongs in logs and traces.

### Logs

- **Structured, not free text.** Emit JSON with consistent fields (`timestamp`, `level`, `service`, `trace_id`, `user_id`, `route`, `duration_ms`, `error.code`) so you can filter and aggregate instead of grepping. In Node, libraries like pino do this cheaply.
- **Correlation IDs.** Generate or accept an ID at the edge, pass it in a header on every downstream call and message, and log it everywhere. With OpenTelemetry the trace ID plays this role. Without it, logs from twelve services are twelve unrelated piles.
- **Levels and sampling.** Log every error, but sample high-volume success logs (for example 1% of 200s) or rely on metrics for them. Debug logs off in production by default, switchable per service.
- **Retention cost.** Logs are usually the biggest observability bill. Keep recent logs hot and searchable for days to weeks, archive older ones to cheap object storage (S3), and drop noise at the collector before you pay to index it.
- **Never log secrets or raw personal data.** Tokens, passwords and card numbers in logs become a breach with long retention.

### Traces

A **trace** is the full journey of one request. It's made of **spans**: each span is one unit of work with a name, start time, duration, status, attributes, its own span ID, the shared trace ID and its parent's span ID.

```
trace 4bf92f… (GET /checkout, 840 ms)
├─ api-gateway            12 ms
└─ checkout-service      820 ms
   ├─ SELECT cart (Postgres)        35 ms
   ├─ inventory-service.reserve     60 ms
   └─ payment-service.charge       700 ms   ← the problem
      └─ POST psp.example/charge   690 ms   ← third-party provider slow
```

**Context propagation** is what makes this work: each service reads the incoming trace context and passes it on. The W3C standard header looks like `traceparent: 00-<trace-id>-<parent-span-id>-<flags>`. For Kafka or RabbitMQ the same context travels in message headers, so a consumer's span links back to the producer's.

**OpenTelemetry (OTel)** is the vendor-neutral standard (from the merger of OpenTracing and OpenCensus): an API and SDKs that instrument your code, auto-instrumentation for common libraries (HTTP, Express/NestJS, pg, kafkajs), the OTLP wire protocol, and the **Collector**, which receives, processes, samples and exports telemetry to any backend. Instrument once with OTel and you can switch from Jaeger to New Relic without touching application code.

**Sampling.** Keeping every span is expensive. **Head sampling** decides at the start of a request (keep 10%), which is cheap but may drop the interesting slow ones. **Tail sampling** decides after the trace completes (keep all errors and everything over 1 s, plus 1% of the rest), which keeps what matters but needs a collector to buffer whole traces.

## What to measure: golden signals, RED and USE

| Method | Signals | Apply to | Origin |
|---|---|---|---|
| **Four golden signals** | Latency, traffic, errors, saturation | Any user-facing service | Google SRE book |
| **RED** | Rate, Errors, Duration | Request-driven services (APIs, consumers) | Tom Wilkie |
| **USE** | Utilisation, Saturation, Errors | Resources (CPU, memory, disk, connection pools, queues) | Brendan Gregg |

- **Latency**: separate successful from failed requests. A fast 500 shouldn't make the latency graph look healthy.
- **Traffic**: requests/s, messages/s, concurrent connections.
- **Errors**: explicit (5xx), implicit (200 with the wrong content), and policy (slower than the SLO threshold).
- **Saturation**: how full the most constrained resource is: DB connection pool in use, Kafka consumer lag, thread pool queue, memory near the limit. Saturation is the *leading* indicator: it rises before latency and errors do.

RED tells you a service is unhappy; USE tells you which resource is the reason.

## How collection works: Prometheus vs APM agents

### Prometheus: pull-based metrics

```
           scrape every 15–30 s (HTTP GET /metrics)
 ┌──────────────┐   ◀──────────────   ┌───────────────┐   PromQL   ┌─────────┐
 │ pod: app     │                     │  Prometheus   │ ─────────▶ │ Grafana │
 │ /metrics     │                     │  TSDB + rules │            └─────────┘
 └──────────────┘                     └──────┬────────┘
   found via Kubernetes service discovery    │ alert rules fire
                                             ▼
                                      Alertmanager ─▶ OpsGenie / PagerDuty / Slack
```

1. Each app exposes current counter, gauge and histogram values as text at `/metrics` (in Node, `prom-client`).
2. Prometheus discovers targets (Kubernetes pods, via annotations or ServiceMonitors in the Prometheus Operator) and **pulls** from each on an interval.
3. Samples are stored in its local time-series database, one series per unique metric + label set.
4. Recording rules precompute expensive queries; alerting rules evaluate PromQL and send firing alerts to **Alertmanager**, which groups, de-duplicates, silences and routes them to the pager.

**PromQL `rate()`**: because counters only go up, you almost always ask how fast they're growing:

```
rate(http_requests_total{service="checkout", status=~"5.."}[5m])
  / rate(http_requests_total{service="checkout"}[5m])
```

`rate()` computes the per-second average increase over the window and handles counter resets when a pod restarts. That expression is an error-ratio SLI. For latency, `histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))` aggregates buckets across all pods before computing p99, which is the correct way round.

Why pull? The server controls the load, a failed scrape is itself a signal (the `up` metric), and targets need no knowledge of where monitoring lives. Short-lived batch jobs that finish before a scrape push to a **Pushgateway** instead. A single Prometheus is not built for long-term or global storage; Thanos, Cortex or Grafana Mimir add that, or you use a managed service.

**What Prometheus is not for:** per-user or per-request data. High-cardinality labels (user ID, order ID, email, full URL) explode the series count, memory and query time. Use it for aggregate health; use logs and traces (or an event-based store) for "what happened to user 42".

### APM agents: push-based, in-process

Tools like **New Relic** and **Datadog** install an **agent inside your process** (for Node, a module loaded before your app starts). It patches common libraries automatically, so HTTP handlers, outgoing calls, database queries and message consumers are timed without you writing instrumentation. The agent batches data and **pushes** it to the vendor's backend.

| | Prometheus + Grafana | APM agent (New Relic, Datadog) |
|---|---|---|
| Model | Pull; you expose metrics | Push; agent instruments and ships data |
| Setup | You define metrics and dashboards | Auto-instrumentation gives transactions, slow queries, traces on day one |
| Strength | Cheap, open, great for infrastructure and custom business metrics, Kubernetes-native | Code-level visibility: slowest transactions, the exact SQL, errors with stack traces, distributed traces |
| High cardinality | Poor | Better: event stores can query per-transaction attributes |
| Cost | Your infrastructure and engineering time | Licence priced by data ingested, hosts or users |
| Lock-in | Low (open formats) | Higher, reduced by using OpenTelemetry as the instrumentation layer |

Many teams run both: Prometheus for cluster and infrastructure metrics (node, pod, Kafka lag, custom counters), and an APM for application performance and traces.

### Grafana: the visualisation layer

Grafana stores no data itself. It's a dashboard and alerting front end that queries many data sources (Prometheus, Loki, Tempo, CloudWatch, Postgres, New Relic) side by side. Good dashboards follow the request path: one row per service with RED panels, then saturation panels for its dependencies, with the SLO and budget remaining at the top. A dashboard nobody opens during an incident is decoration.

## Where it sits

```
 user ─▶ DNS ─▶ CDN ─▶ LB ─▶ gateway ─▶ services ─▶ cache / DB / queue
           │       │      │       │          │              │
           └───────┴──────┴── metrics, logs, traces (OTel / agents / exporters) ──┘
                                        │
                Prometheus · Loki/OpenSearch · Tempo/APM  ──▶ Grafana dashboards
                                        │
                     SLO burn-rate alerts ─▶ Alertmanager ─▶ OpsGenie ─▶ on-call human
```

Observability is a **cross-cutting plane** beside the request path, not a box in it. One rule for the request path itself: telemetry must never take the service down. Agents buffer and drop data rather than block, and a dead metrics backend must not fail user requests.

## Alerting design

The goal: **every page is urgent, real and actionable.** Anything else trains on-call engineers to ignore the pager.

| Principle | Why |
|---|---|
| **Alert on symptoms, not causes** | Users feel error rate and latency, not CPU at 90%. High CPU with a healthy SLO is not worth waking someone; it's a ticket. |
| **Page on SLO burn rate** | Alert when the budget is being consumed fast enough to matter, not on every blip |
| **Every page links to a runbook** | What it means, how to check, how to mitigate |
| **Two severities only for routing** | Page (wake someone now) or ticket (handle in working hours). No "FYI" pages. |
| **Review noisy alerts weekly** | An alert that fires and nobody acts on should be fixed or deleted |

**Burn rate** is how fast you're consuming budget relative to the rate that would exactly use it up by the end of the window. Burn rate 1 spends a 30-day budget in 30 days. The Google SRE workbook suggests multi-window alerts such as:

```
Page    if burn rate > 14.4 over 1 h  (and still > 14.4 over the last 5 min)
        → 2% of the 30-day budget gone in one hour
Page    if burn rate > 6 over 6 h     → 5% gone in six hours
Ticket  if burn rate > 1 over 3 days  → slow leak, fix this week
```

The short confirmation window stops the alert from firing long after the problem is fixed. Causes (disk 85% full, certificate expiring in 7 days, Kafka lag rising) still deserve alerts when they predict a symptom you can prevent; route those as tickets or low-urgency notifications.

## On-call and incident response

### Paging and severity

An alert from Alertmanager, New Relic or CloudWatch goes to an on-call tool such as **OpsGenie** or **PagerDuty**, which knows the rotation schedule, pages the primary by push, SMS or phone call, and **escalates** to the secondary if nobody acknowledges within a few minutes.

| Severity | Typical meaning | Response |
|---|---|---|
| SEV1 | Core journey down or data loss/security for many users | All hands, incident commander, status page, exec updates |
| SEV2 | Major feature degraded or a subset of users affected | On-call plus owning team, regular updates |
| SEV3 | Minor degradation, workaround exists | Fix in working hours |
| SEV4 | Cosmetic or internal-only | Backlog |

### Roles and flow

```
Detect ─▶ Triage (severity) ─▶ Mitigate ─▶ Resolve ─▶ Postmortem ─▶ Follow-up actions
              │
     Incident commander coordinates; ops lead hands-on; comms lead updates
     status page and stakeholders; scribe keeps a timeline in the incident channel
```

- **Incident commander (IC):** coordinates and decides, does not debug. Keeps the team focused and assigns tasks.
- **Comms:** regular updates on a fixed cadence ("next update in 30 minutes") to the status page, support and leadership, so engineers aren't interrupted.
- **Mitigate before root-causing.** Roll back the deploy, flip the feature flag off, fail over, scale up, shed load. Understanding *why* can wait until users are no longer hurting. "What changed recently?" is the most productive first question, because most incidents follow a change.
- **Access during incidents** should be fast but audited: short-lived, approved access to clusters and databases (through a tool like Teleport) rather than shared keys.

### Blameless postmortems

After every significant incident, write up: impact (users, duration, budget spent), timeline, root cause and contributing factors, what went well, what was lucky, and owned action items with dates. **Blameless** means you ask why the system *allowed* the mistake (no canary, no guard rail, a confusing dashboard), not who made it. People hide information when they fear blame, and hidden information means repeated incidents.

## Resilience patterns (recap)

| Pattern | What it does | Detail |
|---|---|---|
| **Timeouts** | Bound how long you wait; never use library defaults (often infinite) | Size from the latency budget; timeouts shrink inward (gateway > service > DB) and deadlines propagate |
| **Retries with backoff and jitter** | Recover from transient failures | Only idempotent operations (or with idempotency keys), capped attempts, retry at **one** layer, retry budgets to avoid storms |
| **Circuit breaker** | Fail fast when a dependency is down, giving it time to recover | Closed → open after N failures → half-open trial calls → closed |
| **Bulkheads** | Isolate resources so one slow dependency can't exhaust everything | Separate connection pools / thread pools / queues per dependency or tenant |
| **Load shedding and backpressure** | Reject excess work early (429/503) instead of timing out late | Bounded queues; shed low-priority traffic first; see [rate limiting](/fundamentals/rate-limiting) |
| **Graceful degradation** | Serve a reduced experience | Cached or default recommendations when the recommender is down |
| **Redundancy across failure domains** | Survive instance, AZ or region loss | See [scaling & load balancing](/fundamentals/scaling-and-load-balancing) and [replication](/fundamentals/replication) |

**Why jitter matters:** if 10,000 clients fail at the same moment and all retry after exactly 1 s, 2 s, 4 s, the recovering service receives synchronised waves of 10,000 requests. Randomising each delay (for example a random value between 0 and the backoff) spreads them out so the service can actually recover.

### Safe change

Most outages are caused by changes: code, config, infrastructure, feature flags. The cheapest reliability investment is making change safe: CI tests, small and frequent deploys, canary or progressive rollouts that watch SLIs, feature flags that separate deploy from release, and automatic rollback when the canary burns budget. See [from commit to production](/fundamentals/from-commit-to-production).

### Chaos engineering

Deliberately inject failure to prove the system handles it, rather than discovering it at 3 a.m. Netflix popularised it with Chaos Monkey (randomly terminating production instances, around 2011). The method: define steady state with SLIs, hypothesise it holds when X fails, inject X with a **small blast radius** (one pod, one AZ, a fraction of traffic), observe, and stop immediately if the SLO is threatened. Start with **game days** in staging: kill a pod, block the database, add 500 ms of latency to a dependency, and see whether alerts fire and runbooks work. Tools include AWS Fault Injection Service, Chaos Mesh and LitmusChaos.

## Redundancy levels

| Level | Protects against | Cost |
|---|---|---|
| Multiple instances | Process or host crash | Low |
| Multi-AZ | Data-centre failure (power, network, cooling) | Moderate: cross-AZ traffic charges, synchronous replication latency of ~1–2 ms |
| Multi-region active-passive | Region outage | Standby cost, failover drills, RPO > 0 with async replication |
| Multi-region active-active | Region outage with no failover gap | Conflict resolution, data residency, routing, by far the most complex |

## Disaster recovery: RPO and RTO

- **RPO (Recovery Point Objective):** how much data you can afford to lose, measured as time. "RPO 5 minutes" means after a disaster you may lose up to the last 5 minutes of writes.
- **RTO (Recovery Time Objective):** how long until service is restored.

```
          last good copy          disaster              service restored
 ────────────●────────────────────────✖──────────────────────────●──────▶ time
             ◀──────── RPO ──────────▶◀─────────── RTO ──────────▶
             (data lost)                (downtime)
```

The standard strategies (named this way in AWS's disaster recovery guidance), from cheapest to most expensive:

| Strategy | What runs in the recovery region | RPO | RTO | Cost |
|---|---|---|---|---|
| **Backup and restore** | Nothing; backups and snapshots copied there | Hours (time since last backup) | Hours or more: provision infrastructure, restore data | Lowest |
| **Pilot light** | Data replicated continuously; core infrastructure defined but compute switched off or minimal | Seconds to minutes | Tens of minutes: start and scale compute, switch DNS | Low |
| **Warm standby** | A scaled-down but fully working copy taking no (or little) live traffic | Seconds to minutes | Minutes: scale up and fail over | Medium |
| **Multi-site active-active** | Full capacity in every region, all serving traffic | Near zero (depends on replication mode) | Near zero: route traffic away from the failed region | Highest; also hardest for data consistency |

Two rules that matter more than the table:

1. **A backup you haven't restored is a hope, not a backup.** Test restores regularly, and time them, because that time *is* your RTO.
2. **Replication is not backup.** A bad migration or a `DELETE` without `WHERE` replicates to every copy in milliseconds. You also need point-in-time recovery or immutable snapshots, ideally in a separate account.

Synchronous replication drives RPO towards zero but adds latency to every write; asynchronous replication is fast but loses whatever hadn't shipped yet. See [replication](/fundamentals/replication).

## When you reach for what

| Situation | Reach for |
|---|---|
| Any service going to production | RED metrics, structured logs with trace IDs, health checks, timeouts on every call |
| More than a handful of services, or "it's slow somewhere" questions | Distributed tracing with OpenTelemetry |
| Arguments about release speed vs stability | SLOs and an error-budget policy agreed in advance |
| On-call is exhausted and ignoring pages | Burn-rate alerting, a weekly alert review, runbooks on every page |
| The business needs to survive a region loss | A DR strategy with stated RPO/RTO, and regular drills |
| A small internal tool | An uptime check, error logs and a simple dashboard. A full SLO programme would cost more than it saves. |

## Failure modes in production

| Failure | Why it happens | Mitigation |
|---|---|---|
| **Retry storm** | Every layer retries a struggling dependency | Retry at one layer, budgets, jitter, circuit breakers |
| **Cascading failure** | One slow dependency holds threads/connections until callers run out too | Timeouts, bulkheads, load shedding |
| **Correlated failure** | "Redundant" copies share an AZ, a config, a deploy or a certificate | Spread across failure domains; stagger deploys; monitor expiry |
| **Monitoring that fails with the system** | Prometheus runs in the same cluster it monitors and dies with it | Run a minimal external check (synthetic probe from outside, or a separate cluster/managed service) and a dead-man's-switch alert |
| **Alert fatigue** | Hundreds of cause-based alerts; on-call starts ignoring pages | Symptom/SLO alerts, weekly alert review |
| **Cardinality blow-up** | Someone adds `user_id` as a label; Prometheus runs out of memory | Label review, series limits per target |
| **Observability bill shock** | Debug logs left on; every span kept | Sampling, retention tiers, drop at the collector |
| **Untested failover** | The standby, runbook or DNS TTL turns out to be wrong during the real event | Regular game days and DR drills |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "We should aim for 100% availability." | Impossible, and the cost curve is exponential. The right target is what users need, and the remainder is budget for change. |
| "Average latency is a good health indicator." | Averages hide the tail. Use percentiles from histograms, and compute them after aggregation. |
| "Two 99.9% services in a chain are 99.9% available." | Serial availability multiplies: about 99.8%. |
| "Two replicas double availability." | Only if their failures are independent. Shared AZ, config or deploy makes them fail together. |
| "More alerts means better monitoring." | More alerts means more ignored alerts. Page on symptoms; ticket the rest. |
| "Observability = having dashboards." | Dashboards answer predicted questions. Observability is being able to ask new ones, which needs high-cardinality, correlated logs and traces. |
| "Replication means we have backups." | Replication copies mistakes instantly. Backups and point-in-time recovery protect against them. |
| "Find the root cause before fixing anything." | Mitigate first (roll back, fail over), investigate after users are safe. |
| "The SLA is our target." | The SLO is the internal target and is stricter, so you notice before you owe customers money. |

## Where it's used

- **Checkout and payments:** tight availability and latency SLOs, idempotency keys so retries are safe, circuit breakers around payment providers, synchronous multi-AZ database replicas.
- **Feeds and recommendations:** generous SLOs with graceful degradation (serve a cached or popular-items feed when ranking is down).
- **Kafka/RabbitMQ consumers:** consumer lag and DLQ depth as saturation and error signals; trace context carried in message headers.
- **Kubernetes platforms:** Prometheus scraping pods via service discovery, Grafana dashboards per service, Alertmanager routing to OpsGenie, APM agents for code-level traces.
- **Data platforms:** freshness SLOs ("dashboards updated within 15 minutes") rather than request latency.

## Interview questions

### Q: What's the difference between an SLI, an SLO and an SLA?
An SLI is the measurement, expressed as good events ÷ total events (requests that succeed in under 300 ms ÷ all requests). An SLO is the internal target for it over a window (99.9% over 30 days). An SLA is a contract with customers that carries penalties, deliberately looser than the SLO so the team breaches its own target first and has time to fix things.

### Q: Why not aim for 100% availability, from first principles?
Each extra nine cuts allowed downtime tenfold while cost rises much faster: more regions, automated failover, slower and more careful change. Users also can't perceive reliability beyond that of their own network and device. And a 100% target leaves zero error budget, which logically means you can never deploy. Picking an SLO below 100% buys the freedom to change the system.

### Q: How do error budgets affect release decisions?
The budget (1 − SLO) is the unreliability you're allowed. While budget remains, teams ship and experiment freely; when it's burning fast they slow down and add safeguards; when it's exhausted, non-urgent feature releases pause until reliability work restores it. Because the policy is agreed in advance, the decision is mechanical rather than an argument between product and operations.

### Q: Why are averages misleading for latency, and how should you aggregate percentiles?
Latency has a long tail, so a few very slow requests barely move the mean while hurting real users, and with fan-out most page loads hit some backend's tail. Track p50, p95 and p99 from histograms. You can't average p99s from different pods; sum the histogram buckets across pods first, then compute the percentile.

### Q: Why shouldn't you put user IDs in Prometheus labels?
Every unique label combination is a separate time series stored in memory and on disk. A label with a million values multiplies the series count by a million, exhausting memory and making queries slow. Keep labels bounded (route template, status class, service), and put per-user detail in logs or traces, which are designed for high-cardinality lookups.

### Q: What would you alert on?
Symptoms users feel: error rate and latency against the SLO, using multi-window burn-rate alerts so a page means the budget is genuinely at risk. Plus a few predictive causes routed as tickets, such as disk filling, certificate expiry and growing consumer lag. Every page must be actionable and link to a runbook; high CPU with a healthy SLO isn't a page.

### Q: Walk me through what happens when checkout error rate spikes at 2 a.m.
A burn-rate alert fires in Alertmanager or the APM and pages the on-call engineer through OpsGenie, escalating if unacknowledged. They declare an incident with a severity, open a channel, and check what changed: a deploy 20 minutes ago lines up with the spike, and a trace shows the new code path timing out against the payment service. They mitigate by rolling back, confirm the SLI recovers, post a status update, and the next day the team writes a blameless postmortem with action items such as adding a canary step that watches the error SLI.

### Q: Explain RPO and RTO, and how you'd reduce each.
RPO is how much data you can lose, measured as time since the last safe copy; RTO is how long until service is back. Synchronous or continuous replication and point-in-time recovery shrink RPO; pre-provisioned standby capacity, automated failover and practised runbooks shrink RTO. The DR strategies (backup-restore, pilot light, warm standby, active-active) trade cost for smaller values of both.

## Interview soundbites

- "The checkout SLO is 99.9% of requests successful under one second over 30 days: about 43 minutes of budget, and we page on burn rate, not on CPU."
- "Four services in series at 99.9% each give roughly 99.6%, so I keep the synchronous path short and make the rest asynchronous."
- "Prometheus for aggregate health with bounded labels; per-request detail lives in traces and structured logs joined by the trace ID."
- "During an incident we mitigate first, rolling back or failing over, and find the root cause once users are safe."
- "Replication gives us availability; backups with tested restores give us recovery from our own mistakes."

## Further reading

- Betsy Beyer et al., *Site Reliability Engineering* (Google, 2016): SLOs, error budgets, the four golden signals, postmortem culture.
- Betsy Beyer et al., *The Site Reliability Workbook* (2018): practical SLO implementation and multi-window burn-rate alerting.
- Alex Hidalgo, *Implementing Service Level Objectives* (2020).
- Charity Majors, Liz Fong-Jones & George Miranda, *Observability Engineering* (2022).
- Michael Nygard, *Release It!* (2nd ed., 2018): timeouts, circuit breakers, bulkheads and other stability patterns.
- Brendan Gregg, *Systems Performance* (2nd ed., 2020): the USE method.
- Casey Rosenthal & Nora Jones, *Chaos Engineering* (2020).
- AWS whitepaper, *Disaster Recovery of Workloads on AWS*: backup-restore, pilot light, warm standby, multi-site.
- Related: [AWS core services](/fundamentals/aws-core-services), [Kubernetes essentials](/fundamentals/kubernetes-essentials), [CI/CD with GitLab](/fundamentals/ci-cd-gitlab), [Resilience patterns](/fundamentals/resilience-patterns).
