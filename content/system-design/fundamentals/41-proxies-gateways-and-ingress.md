---
title: Reverse Proxy, Load Balancer, API Gateway, Ingress & Service Mesh
summary: The five "front door" components told as one story — the problem each was invented to solve, what it adds over the previous one, where it sits in the request path, when to add it (and when not), and why the same software (Nginx, Envoy) can play every role.
category: Front Door & Traffic
order: 31
---

## Why these get confused

All five components receive HTTP requests and forward them somewhere else, and the same software (Nginx, Envoy, HAProxy) can play every role. So the distinction isn't the product. It's **the role it plays and the problem it was added to solve.** The easiest way to keep them apart is the order in which a growing system needs them.

## The story, one problem at a time

### Stage 1: one server, exposed directly

```
Client ─▶ app server (public IP, does TLS, serves files, runs code)
```

Problems: the app process handles slow clients, TLS and static files on top of business logic. It can't be deployed without downtime, and it's directly exposed to the internet.

### Stage 2: reverse proxy

A **proxy** is a middleman that makes requests on someone's behalf.

- A **forward proxy** acts for **clients**: a corporate proxy or VPN. The *server* doesn't know who the real client is.
- A **reverse proxy** acts for **servers**: the *client* doesn't know which server actually answered.

```
Client ─▶ reverse proxy (Nginx) ─▶ app server(s)
```

What it adds: TLS termination, compression, serving static files, buffering slow clients (so app threads aren't held by a slow 3G upload), caching, hiding internal topology, and one place for security headers. Nginx (2004) was written to handle the "C10k problem", ten thousand concurrent connections, which thread-per-connection servers couldn't do.

### Stage 3: load balancer

Traffic outgrows one app server, so there are now ten. A **load balancer** is a reverse proxy whose main job is to **spread requests across many identical backends** and **stop sending to unhealthy ones**.

What it adds: balancing algorithms, health checks, connection draining for zero-downtime deploys, and horizontal scaling. It can work at L4 (connections) or L7 (HTTP requests). See [scaling & load balancing](/fundamentals/scaling-and-load-balancing).

### Stage 4: API gateway

The monolith splits into 20 microservices, and you expose a public API to partners. Now **every** service needs authentication, rate limiting per API key, request logging, CORS, versioning, and maybe response transformation. Implementing those 20 times means 20 slightly different, buggy versions.

An **API gateway** centralises these **cross-cutting concerns for traffic entering the system** (north-south traffic):

| Gateway responsibility | Example |
|---|---|
| Authentication | Validate the JWT / API key once ([OAuth & JWT](/fundamentals/oauth-oidc-jwt)) |
| Rate limiting and quotas | 1,000 req/min on the free plan ([rate limiting](/fundamentals/rate-limiting)) |
| Routing | `/v1/orders/*` → order service, `/v1/payments/*` → payment service |
| Request/response shaping | Add the caller's user ID header, strip internal fields, convert REST ↔ gRPC |
| API products | Developer keys, usage plans, analytics, billing |
| Observability | One access log and trace ID at the edge |

Examples: Kong, AWS API Gateway, Apigee, Envoy-based gateways, Netflix Zuul (an early influential one).

### Stage 5: Kubernetes Ingress

You move to [Kubernetes](/fundamentals/kubernetes-essentials). Pods come and go with new IPs every deploy. Kubernetes gives each set of pods a **Service**: a stable virtual IP that load-balances at **L4** across healthy pods. But you still need **L7 rules from outside the cluster**: "`api.app.com/orders` goes to the orders Service".

- **Ingress** is a Kubernetes **API object**: a YAML declaration of host/path → Service routing rules and TLS certificates.
- An **Ingress controller** is the actual proxy that reads those objects and does the routing (ingress-nginx, Traefik, HAProxy, the AWS Load Balancer Controller, which provisions an ALB).
- The newer **Gateway API** is Kubernetes' richer successor to Ingress (traffic splitting, header matching, separate roles for platform and app teams).

So "Ingress" is a **load balancer / reverse proxy configured the Kubernetes way**. Many teams run an API gateway *as* their ingress controller.

### Stage 6: service mesh

Requests now hop between services inside the cluster (**east-west traffic**). Every service needs timeouts, retries with backoff, circuit breakers, mTLS, and per-call metrics and traces. Early on, these lived in libraries inside each service (Netflix's Hystrix and Ribbon), which meant one library per language and an upgrade across every service for every fix.

A **service mesh** moves that logic **out of the app and into a proxy next to every instance** (a sidecar, usually Envoy, or a per-node proxy):

```
 orders pod                         payments pod
 [ app ⇄ sidecar ] ══ mTLS ═══════▶ [ sidecar ⇄ app ]
        ▲ config, certificates, policy
   control plane (Istio / Linkerd)
```

- **Data plane:** the proxies that carry traffic.
- **Control plane:** pushes routing rules, issues and rotates certificates, and collects telemetry.

What it adds: zero-trust mTLS between every service ([TLS](/fundamentals/tls-and-https)), uniform retries and timeouts, traffic splitting for canary releases, and golden-signal metrics for every call, all without changing app code. The cost: an extra proxy hop on every call, more memory, and a complex control plane to operate.

## All five side by side

| | Reverse proxy | Load balancer | API gateway | Ingress (K8s) | Service mesh |
|---|---|---|---|---|---|
| **Main job** | Stand in front of servers | Spread load + health checks | Cross-cutting API concerns | Route outside traffic into a cluster | Secure and observe service-to-service calls |
| **Traffic direction** | North-south | North-south (and internal) | North-south | North-south into the cluster | **East-west** |
| **Layer** | L7 | L4 or L7 | L7 | L7 | L4 + L7 |
| **Knows about** | Backends | Backend pool health | API consumers, keys, plans | K8s Services | Every service identity |
| **Examples** | Nginx, HAProxy, Caddy | AWS ALB/NLB, F5, HAProxy | Kong, AWS API Gateway, Apigee | ingress-nginx, Traefik, AWS LB Controller | Istio, Linkerd, Consul |

## One request through all of them

```
Client
  │ DNS → CDN edge (TLS, cache, WAF)                         ─ edge
  ▼
Cloud L4 load balancer (NLB)          spreads TCP across ingress nodes
  ▼
Ingress controller / API gateway (L7) auth, rate limit, route /orders → orders Service
  ▼
K8s Service (virtual IP, L4)          picks a healthy orders pod
  ▼
orders pod: sidecar → app             mTLS terminated, metrics recorded
  │ app calls payments
  ▼
sidecar ══mTLS══▶ payments pod sidecar → app                 ─ east-west, via the mesh
```

Not every system has every layer. A small app might be just **cloud LB → app servers**. Add each layer when its problem shows up.

## When to add each one

| Add… | When this problem appears | Not yet if… |
|---|---|---|
| Reverse proxy | Any production web app (TLS, static files, buffering) | — (it's practically free) |
| Load balancer | More than one app instance, or zero-downtime deploys | Truly single-instance prototypes |
| API gateway | Many services behind one public API, external developers, per-key quotas | One service, or a few services where the LB plus a shared auth library suffices |
| Ingress | You run on Kubernetes and expose HTTP services | Not on Kubernetes |
| Service mesh | Dozens of services, zero-trust/mTLS requirements, inconsistent retries and visibility | Under ~10 services or a small platform team. The operational cost exceeds the benefit. |

## Gateway vs BFF

An **API gateway** is generic and shared, owned by a platform team, and handles *infrastructure* concerns. A **Backend-for-Frontend** is per client (web, iOS) and owned by that frontend team, and handles *product* concerns such as aggregating data for a screen ([web clients](/fundamentals/web-clients)). They often coexist: **client → gateway → BFF → services**.

**Don't put business logic in the gateway.** It becomes a shared bottleneck that every team must change, a "distributed monolith" at the edge.

## Failure modes

| Failure | Why it happens | Mitigation |
|---|---|---|
| **The gateway is a single point of failure** | All traffic passes through it | Multiple instances across AZs behind an L4 LB; keep it stateless |
| **Retry amplification** | The client, gateway, mesh and service each retry 3× → up to 81 attempts on one struggling backend | Retry at **one** layer, use retry budgets, and only retry idempotent calls |
| **Timeouts in the wrong order** | Gateway times out at 5 s but the service waits 10 s on the DB, so work continues after the client has given up | Timeouts **shrink inward**: gateway > service > DB, and pass deadlines down |
| **Config change outage** | One bad routing rule breaks every route | Validate configs, roll them out gradually, keep fast rollback |
| **Latency per hop** | Each proxy adds ~0.5–2 ms and some CPU | Count the hops. Don't add layers that don't solve a current problem. |
| **Mesh control plane down** | Can't issue certificates or push config | Data plane keeps the last config; certificate lifetimes should outlast short control-plane outages |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Nginx is a reverse proxy, Envoy is a mesh." | Both can play every role. The role is defined by placement and configuration. |
| "Ingress is a load balancer product." | Ingress is a Kubernetes resource (rules). The controller is the actual proxy. |
| "With a gateway, services don't need auth checks." | The gateway authenticates. Services still **authorise** ("is this order yours?"). |
| "A service mesh is required for microservices." | It's useful at scale. Small systems do fine with libraries and an LB. |
| "API gateway and load balancer are the same thing." | A gateway usually load-balances too, but its purpose is API management: keys, quotas, auth, transformation. |

## Interview questions

### Q: What's the difference between a reverse proxy, a load balancer and an API gateway?
A reverse proxy stands in front of servers (TLS, buffering, caching). A load balancer is a reverse proxy focused on spreading traffic across a pool and removing unhealthy members. An API gateway is a reverse proxy focused on API-level cross-cutting concerns (auth, rate limits per consumer, routing to many services, transformation). Each builds on the previous one, and one product can do all three.

### Q: What problem does an API gateway solve in microservices?
Without it, every service re-implements authentication, rate limiting, logging and CORS, inconsistently. The gateway does those once at the entry point and routes to the right service, so services focus on business logic. Services still check authorisation for their own resources.

### Q: What is Kubernetes Ingress and how does it relate to a Service?
A Service gives a set of pods a stable virtual IP and L4 load balancing inside the cluster. Ingress is a resource declaring L7 rules (host and path → Service) for traffic from outside. An ingress controller such as nginx or an AWS ALB implements those rules.

### Q: When would you introduce a service mesh?
When there are many services and you need uniform mTLS, retries, timeouts, traffic splitting and per-call telemetry without changing every codebase. For a handful of services, the extra hop, memory and control-plane complexity usually aren't worth it.

### Q: North-south vs east-west traffic?
North-south is traffic entering or leaving the system (clients to services), handled by the CDN, LB, gateway and ingress. East-west is service-to-service traffic inside the system, handled by service discovery, internal LBs or a mesh.

### Q: A request passes through a gateway, a mesh and a service that each retry three times. What's the problem?
Retries multiply: one failing call can become 27–81 attempts and finish off a struggling dependency. Retry at one layer with a retry budget, use backoff with jitter, retry only idempotent operations, and propagate deadlines so inner layers stop when the caller has given up.

## Interview soundbites

- "Same software, different roles: Envoy is my ingress gateway at the edge and my sidecar in the mesh."
- "The gateway handles authentication and quotas once; each service still enforces authorisation on its own data."
- "Ingress is just routing rules; the controller — here an ALB — does the work."
- "I'd hold off on a service mesh until we have enough services for mTLS and uniform retries to pay for the extra hop."
- "Retries happen at one layer only, with a budget; timeouts shrink as you go inward."

## Further reading

- Kubernetes documentation: Services, Ingress and the Gateway API.
- Envoy proxy documentation: architecture overview (listeners, clusters, filters).
- Sam Newman, *Building Microservices*: API gateways, BFFs and service meshes.
- Related: [Networking & OSI](/fundamentals/networking-osi), [Scaling & load balancing](/fundamentals/scaling-and-load-balancing), [Microservices vs monolith](/fundamentals/microservices-vs-monolith), [Service architecture patterns](/fundamentals/service-architecture-patterns), [Security in system design](/fundamentals/security-in-system-design).
