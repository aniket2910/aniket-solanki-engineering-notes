---
title: Scaling Basics & Load Balancing
summary: Why one machine stops being enough, vertical vs horizontal scaling, what "stateless" really buys you, how an L4 and an L7 load balancer actually forward traffic, the algorithms and when each wins, health checks, draining, autoscaling and removing single points of failure.
category: Front Door & Traffic
order: 30
---

## The problem: one machine has limits

Every server has fixed amounts of CPU, memory, disk I/O, network bandwidth and open connections. When traffic grows past any one of them, latency climbs and then requests fail. And a single server is a **single point of failure**: a hardware fault, kernel panic or bad deploy means a full outage.

There are only two ways out:

| | Vertical (scale up) | Horizontal (scale out) |
|---|---|---|
| How | A bigger machine (more CPU, RAM, faster disk) | More machines, with traffic spread across them |
| Pros | No code change, no distribution problems, easy strong consistency | Near-unlimited, survives machine loss, commodity hardware |
| Cons | Hard ceiling, cost grows faster than capacity at the top end, still one point of failure | Needs stateless design, a load balancer, more moving parts |
| Use when | Early stage; **databases** before sharding | Web/app tiers, workers, anything that must survive node loss |

> Start vertical for the database (a large Postgres box handles a surprising amount: tens of thousands of simple transactions per second) and go horizontal for stateless tiers from day one. It costs almost nothing.

## Stateless: the property that makes scale-out possible

Horizontal scaling only works if **any instance can serve any request**. If server A holds your session in memory, then your next request must go back to A. That's stickiness, and now A can't be removed, restarted or replaced without logging you out.

Move state out of the app process:

| State | Where it goes |
|---|---|
| Sessions / login | Redis session store, or signed tokens ([HTTP](/fundamentals/rest-and-http), [JWT](/fundamentals/oauth-oidc-jwt)) |
| Uploaded files | [Object storage](/fundamentals/cdn-and-object-storage) |
| Caches | Shared Redis, or accept per-node caches with short TTLs |
| Background job state | A queue or a database, not a local thread |
| WebSocket connections | Inherently stateful, so use a connection registry ([real-time](/fundamentals/real-time-communication)) |

A stateless tier can be autoscaled, killed and replaced at will. **Stateful tiers** (databases, caches, brokers, socket gateways) are where scaling is genuinely hard: they need replication, partitioning and failover. Most of the rest of this playbook is about those.

## What a load balancer actually does

A load balancer gives clients **one stable address** and spreads their traffic across a **pool** of backends, removing unhealthy ones. How it forwards depends on its layer ([OSI](/fundamentals/networking-osi)):

### L4 (transport): forwards connections

```
Client ──TCP──▶ LB (picks backend per connection) ──same TCP stream──▶ Backend 3
```

- Sees IP and port only. Picks a backend **when the connection opens**, then forwards packets for that connection.
- Very fast and cheap. Can handle millions of connections and any TCP/UDP protocol (databases, MQTT, gaming).
- Some L4 LBs use **direct server return**: responses go straight from backend to client, bypassing the LB.
- Limitation: one long-lived connection (e.g. HTTP/2 or gRPC carrying thousands of requests) stays pinned to one backend, so load can end up badly uneven.

### L7 (application): forwards requests

```
Client ══TLS══▶ LB (terminates, parses HTTP, picks backend PER REQUEST) ──new/pooled conn──▶ Backend
```

- **Two separate connections:** client ⇄ LB and LB ⇄ backend (pooled and reused).
- Sees the full request, so it can route by host, path or header, balance **each request** (fixing the HTTP/2 pinning problem), retry failed idempotent requests, add headers, compress, and do canary splits.
- Costs more CPU per request (TLS and HTTP parsing).

| | L4 | L7 |
|---|---|---|
| Decides per | Connection | Request |
| Sees | IP + port | Host, path, headers, cookies |
| Throughput / cost | Highest / cheapest | Lower / more CPU |
| TLS | Pass-through (or terminate) | Terminates |
| Can do | Any TCP/UDP protocol | Path routing, retries, canaries, auth hooks |
| Examples | AWS NLB, LVS, Maglev | AWS ALB, Nginx, Envoy, HAProxy |

Typical large setup: **L4 in front (absorbs volume, static IPs) → L7 fleet (smart routing) → services.** Where gateways and Ingress fit: [Proxy, LB, gateway, Ingress & mesh](/fundamentals/proxies-gateways-and-ingress).

## Load-balancing algorithms, and when each wins

| Algorithm | Idea | Wins when | Fails when |
|---|---|---|---|
| **Round robin** | Rotate through servers | Requests are similar and servers identical | Requests vary in cost: one server gets all the slow ones |
| **Weighted round robin** | Bigger servers get proportionally more | Mixed instance sizes | Static weights don't track real load |
| **Least connections** | Send to the server with the fewest open connections | Long-lived or variable-length work (WebSockets, streaming, slow APIs) | Very short requests: the counts are noisy |
| **Least response time / EWMA** | Prefer the server that's answering fastest | Latency-sensitive, heterogeneous backends | Can herd onto one fast server and overload it |
| **Power of two choices** | Pick 2 servers at random, send to the less loaded | Large fleets with many LB instances | — (near-optimal and cheap) |
| **Hash (IP / key / consistent hash)** | Same key → same server | Cache affinity, sharded state, sticky needs | Skewed keys create hot servers; adding servers moves keys ([consistent hashing](/fundamentals/consistent-hashing)) |

**Why power of two choices works so well:** "always pick the least-loaded server" sounds best, but with many LB instances each holding slightly stale load information, they all pick the *same* server at the same time and overload it (herding). Picking the better of two random servers avoids the herd while still steering away from busy ones. Research shows it dramatically reduces the worst-case load compared with pure random.

```widget
load-balancer
```

## Health checks, draining and slow start

- **Active health checks:** the LB probes `GET /health` every few seconds. It marks a backend unhealthy after N consecutive failures and healthy again after M successes. The thresholds prevent flapping.
- **Passive checks / outlier detection:** watch real traffic. A backend returning many 5xx responses or timing out is ejected for a while, even if `/health` says it's fine.
- **Liveness vs readiness** (Kubernetes terms): *liveness* means "the process is stuck, restart it"; *readiness* means "don't send traffic yet" (warming up, dependency down). Never make liveness depend on the database, or one DB blip restarts your whole fleet.
- **Connection draining (deregistration delay):** on deploy or scale-in, the LB stops sending **new** requests to an instance but lets in-flight requests finish (e.g. a 30 s window). This is what makes zero-downtime deploys possible.
- **Slow start:** a freshly started instance has cold caches and an unwarmed runtime, so ramp its share of traffic up over a minute instead of giving it a full share immediately.

## Keeping the load balancer itself available

The LB must not become the new single point of failure:

- **Managed cloud LBs** (ALB/NLB, GCP LB) are already distributed across AZs.
- **Self-managed:** an active–passive pair sharing a **floating virtual IP** (VRRP/keepalived). If the active one stops heartbeating, the passive one takes over the IP.
- **At big scale:** many LB nodes share one IP via **ECMP routing or anycast** (Google's Maglev and similar), so routers spread flows across all of them.
- **Across regions:** DNS-based or anycast **global load balancing** sends users to the nearest healthy region ([DNS](/fundamentals/dns)).

## Autoscaling

- **Scale on a leading signal:** request rate, queue depth or consumer lag. These rise *before* users feel pain. CPU is a lagging and sometimes misleading signal (I/O-bound services can be saturated at 30% CPU).
- **Boot time is the enemy:** if a new instance takes 4 minutes to boot, reactive scaling is 4 minutes late. Keep **headroom** (target ~60–70% utilisation), use pre-warmed pools or faster-starting containers.
- **Scheduled scaling** for known peaks: 9 a.m. office logins, match day, a sale at noon.
- **Scale in slowly:** a cool-down period and draining prevent scale-out/scale-in oscillation.
- **Downstream limits:** doubling app servers doubles database connections. Autoscaling the stateless tier can knock over the stateful one. Use connection pooling (PgBouncer, RDS Proxy) and limits.

## Removing single points of failure

Walk your diagram and ask of every box: *what happens if this dies right now?*

| Component | Redundancy pattern |
|---|---|
| App servers | N+1 (or N+2) instances spread across availability zones |
| Load balancer | Managed multi-AZ, or active–passive with a floating IP |
| Database | Primary + synchronous standby with automatic failover + async read replicas |
| Cache | Replicas + cluster mode. The app must survive a cold cache (see stampedes in [caching](/fundamentals/caching)). |
| Queue / stream | Replicated partitions (Kafka replication factor 3) |
| Region | Multi-region active–passive or active–active (hard: data conflicts, see [CAP](/fundamentals/cap-pacelc-consistency)) |
| Hidden ones | DNS provider, certificate expiry, a single NAT gateway, one config service, one person who knows the deploy |

## Graceful degradation

When a dependency is slow, fail **partially** instead of completely:

- Serve cached or stale data: an ETA from a minute ago beats no ETA.
- Turn off non-critical features (recommendations, "people also bought") with feature flags.
- **Timeouts + circuit breakers** so one slow dependency can't tie up every thread ([reliability](/fundamentals/reliability-and-observability)).
- **Shed load early** (fast 429/503) rather than accept everything and time out for everyone. A server at 100% capacity serving 80% of requests well is better than one at 150% serving none.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Round robin spreads load evenly." | It spreads *requests* evenly. If request costs differ, the load doesn't. |
| "An L4 LB balances HTTP/2 or gRPC requests." | It balances *connections*. One long-lived connection carries everything to one backend. Use L7 or client-side balancing. |
| "Autoscaling handles spikes." | Only spikes slower than your boot time. Sudden spikes need headroom or load shedding. |
| "Add servers and it scales." | Only if the tier is stateless and the database behind it can take the extra load. |
| "Sticky sessions are fine." | They break on deploys and failures and skew load. Externalise the state instead. |

## Interview questions

### Q: L4 or L7 load balancer for a REST API?
L7: it can route by path and host, terminate TLS, balance per request, retry idempotent calls and do canary releases. Use L4 for raw throughput or non-HTTP protocols, or as a cheap first tier in front of an L7 fleet.

### Q: Why does a gRPC service behind an L4 load balancer end up with one hot backend?
gRPC uses long-lived HTTP/2 connections that multiplex many requests. An L4 LB balances connections, so each client's whole stream sticks to one backend. Use an L7 balancer that balances per request, or client-side load balancing with connections to several backends.

### Q: What is a sticky session and why avoid it?
The balancer pins a user to one server, usually because the server holds session state. It unbalances load, blocks clean deploys and loses sessions when that server dies. Make the tier stateless and keep sessions in Redis or a signed token.

### Q: How does a load balancer enable zero-downtime deploys?
New instances pass readiness checks before getting traffic, and old instances are deregistered with connection draining, so in-flight requests finish while new requests go elsewhere. With rolling or blue-green rollouts, users never hit a stopped server.

### Q: How do you avoid the load balancer being a single point of failure?
Use a managed multi-AZ balancer, or run an active–passive pair sharing a floating IP with heartbeats. At large scale, spread one IP across many LB nodes with ECMP or anycast, and use DNS or anycast for region-level failover.

### Q: Autoscaling reacts too slowly to traffic spikes. What do you do?
Scale on a leading signal like request rate or queue depth instead of CPU, keep warm headroom, shorten boot time, pre-scale on a schedule for known peaks, and shed load with 429/503 so the existing capacity keeps serving well.

### Q: Why "power of two choices" instead of always picking the least-loaded server?
With many balancers working from slightly stale load data, "least loaded" makes them all pick the same server at once (herding). Choosing the better of two random servers avoids herding while still steering away from busy servers, and it's cheap.

## Interview soundbites

- "Every app tier is stateless, so I can autoscale and replace instances freely; state lives in Redis and Postgres."
- "L4 in front for volume, L7 behind it for per-request routing and retries."
- "WebSocket gateways use least-connections, because connections live for hours."
- "Workers scale on queue depth, not CPU: it reflects the actual backlog."
- "We'd rather shed 20% of requests quickly than time out 100% of them slowly."

## Further reading

- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 1: scalability and load parameters.
- Mitzenmacher, *The Power of Two Choices in Randomized Load Balancing*.
- Google, *Maglev: A Fast and Reliable Software Network Load Balancer* (NSDI 2016).
