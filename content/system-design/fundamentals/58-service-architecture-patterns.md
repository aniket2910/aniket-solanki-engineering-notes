---
title: Service Architecture Patterns
summary: How services are fronted, found, wrapped and isolated. API gateway (routing, offloading, aggregation), Backend for Frontend, service discovery, sidecar, ambassador and service mesh, anti-corruption layer, hexagonal architecture, valet key, cell-based architecture and the modular monolith, with when each earns its extra hop.
category: Design Patterns
order: 104
---

## The problem: cross-cutting concerns multiply with services

In a monolith, authentication, TLS, logging, retries and routing are written once. Split it into thirty services and each one needs them. Clients have to know thirty addresses, every team reimplements retries slightly differently, and one buggy service or one noisy customer can affect all the others.

The patterns on this page answer four structural questions:

1. **Fronting:** what sits between clients and services? (gateway, BFF)
2. **Finding:** how does service A find a healthy instance of service B? (discovery)
3. **Wrapping:** where do cross-cutting concerns and translations live? (sidecar, ambassador, ACL, hexagonal)
4. **Isolating:** how big can one failure get? (cells, bulkheads)

The infrastructure pieces (reverse proxy, load balancer, Ingress, mesh) are explained one by one in [proxies, gateways & Ingress](/fundamentals/proxies-gateways-and-ingress). Here the focus is the **pattern** each one implements, and when it's worth adding.

## Precise definitions

| Pattern | One-line definition | What it is *not* |
|---|---|---|
| **API gateway** | A single entry point that routes client requests to services and handles shared edge concerns | Not a place for business logic |
| **Gateway offloading** | Moving shared concerns (TLS, auth, rate limits, compression) out of services into the gateway | Not authorisation of business rules ("may this user refund this order?") |
| **Gateway aggregation** | The gateway calls several services and combines their responses into one | Not a general-purpose orchestration engine |
| **Backend for Frontend (BFF)** | A separate backend per client type (web, iOS, partner API), owned by that client's team | Not a second gateway for everything |
| **Service discovery** | A mechanism that maps a service name to the current healthy instances | Not DNS alone, although DNS is one implementation |
| **Sidecar** | A helper process deployed next to each service instance, sharing its lifecycle and network | Not a library; it's a separate process, often in another language |
| **Ambassador** | A sidecar specialised for *outbound* calls: retries, timeouts, routing, TLS to dependencies | Not for inbound traffic |
| **Service mesh** | Sidecars (data plane) everywhere, plus a control plane that configures them | Not required for microservices; it's a platform investment |
| **Anti-corruption layer (ACL)** | A translation layer that stops another system's model from leaking into yours | Not a generic adapter; its purpose is protecting your domain model |
| **Hexagonal architecture** | Business logic in the centre, talking to the outside world only through ports (interfaces) and adapters | Not a deployment pattern; it's about code structure inside one service |
| **Valet key** | Give the client a short-lived, narrowly scoped token to access a resource directly | Not a long-lived credential |
| **Cell-based architecture** | Run the whole stack as several independent copies (cells), each serving a slice of customers | Not just multi-AZ; each cell is a complete, isolated system |

## Explain it like I'm five

Everyday pictures you can use to open an answer, then the one-line bridge to the technical version.

| Pattern | The everyday picture | Bridge to say in the interview |
|---|---|---|
| **API gateway** | A hotel reception: guests talk to one desk, which sends them to housekeeping, the restaurant or the spa | "One entry point routes to services and handles shared concerns like auth and rate limits." |
| **Backend for Frontend** | A restaurant with a kids' menu and an adults' menu from the same kitchen | "Each client type gets an API shaped for it, owned by that client's team." |
| **Service discovery** | A phone contacts list that updates itself when friends change their number | "Services call a name; the registry or Kubernetes DNS finds a healthy instance." |
| **Sidecar** | A motorbike sidecar: rides along with the bike and carries the extra luggage | "A helper process next to each service handles TLS, retries and metrics." |
| **Ambassador** | A personal assistant who makes all your outgoing phone calls for you | "The service calls localhost; the ambassador handles retries and routing to the real dependency." |
| **Service mesh** | Every house on the street gets the same smart doorbell, managed from one app | "Sidecars everywhere plus a control plane, giving mTLS and traffic policy without code changes." |
| **Anti-corruption layer** | A translator at a meeting, so you can speak your language and they speak theirs | "A layer translates the legacy model so it never leaks into the new code." |
| **Hexagonal architecture** | A games console with standard ports: plug in any controller or screen without opening the console | "Business logic in the middle; databases and APIs plug in through interfaces." |
| **Valet key** | Giving the valet a car key that only opens the door and starts the engine, not the boot | "A short-lived, scoped pre-signed URL lets the client talk to storage directly." |
| **Cell-based architecture** | A school split into separate houses: if one house gets chickenpox, the others carry on | "Independent copies of the stack per group of customers cap the blast radius." |

## Where each one sits

```
 Web ─┐                    ┌─ Web BFF ─┐
 iOS ─┼─▶ CDN ─▶ Gateway ──┼─ iOS BFF ─┼─▶ Orders  [svc | sidecar] ──▶ Payments [svc | sidecar] ─▶ Legacy ERP
 Partner ┘     (TLS, auth, └─ Partner ─┘   │  hexagonal inside:              via anti-corruption layer
               rate limit,     API         │  domain ← ports → adapters
               routing)                    └─ finds Payments via service discovery
                                 ▲
 Cell router ─▶ Cell 1 (customers A–M: full stack)   Cell 2 (customers N–Z: full stack)
```

## API gateway

**Problem:** clients shouldn't know the internal service layout, and every service shouldn't reimplement TLS, authentication and rate limiting.

**What it does:**

| Function | Example |
|---|---|
| **Routing** | `/orders/*` → Orders service, `/users/*` → Users service |
| **Offloading** | TLS termination, JWT validation, rate limits, request size limits, CORS, compression |
| **Aggregation** | `GET /home` calls profile, recommendations and notifications in parallel and returns one response |
| **Protocol translation** | External REST/JSON to internal gRPC |
| **Versioning and canaries** | Send 5% of `/v2/checkout` to the new deployment |

**Keep it thin.** A gateway that accumulates business rules becomes a shared monolith every team has to change and deploy. **Shared** concerns belong there; **domain** logic doesn't.

**Cost:** an extra hop (a millisecond or two) and a component that, if it goes down, takes down everything. Run several instances behind a load balancer and treat its configuration as code.

## Backend for Frontend (BFF)

**Problem:** one general-purpose API fits no client well. Mobile wants small payloads and few round trips over slow networks; web wants richer data; partners want a stable, versioned contract. One shared API either over-fetches for mobile or keeps adding client-specific endpoints until nobody can change it.

**How:** each client type gets its own backend, owned by the team that builds that client. The BFF calls the downstream services and shapes the response for exactly one screen.

| | Single general API | BFF per client |
|---|---|---|
| Payload fit | Compromise | Exactly what the client needs |
| Who changes it | A central API team, a bottleneck | The client team, independently |
| Duplication | Low | Some logic repeated across BFFs |
| Number of services | One | One per client type |

**When:** clients with genuinely different needs, separate client teams, mobile apps that can't easily change older versions. **Not** when you have one web app; a single API, or a gateway with aggregation, is enough. GraphQL is a common alternative that lets clients shape responses themselves. See [API design](/fundamentals/api-design) and [mobile clients](/fundamentals/mobile-clients).

## Service discovery

**Problem:** instances come and go (autoscaling, deploys, failures), so their IP addresses change constantly. Hard-coded addresses break.

| | Client-side discovery | Server-side discovery |
|---|---|---|
| How | The client asks a registry (Consul, Eureka) for instances and load-balances itself | The client calls a stable name; a load balancer or proxy picks the instance |
| Examples | Netflix Eureka + Ribbon, gRPC client-side balancing | **Kubernetes Service** (DNS name → virtual IP → healthy pods), AWS ALB, a mesh sidecar |
| Pros | No extra hop; smart balancing | Clients stay simple and language-agnostic |
| Cons | Discovery logic in every client language | An extra component in the path |

On Kubernetes this is mostly solved for you: `http://payments.default.svc.cluster.local` resolves through cluster DNS, and readiness probes decide which pods receive traffic. Registration and health checking are what make discovery correct: a registry that lists dead instances is worse than none. See [Kubernetes](/fundamentals/kubernetes-essentials) and [DNS](/fundamentals/dns).

## Sidecar, ambassador and service mesh

**Problem:** retries, timeouts, mutual TLS, metrics and tracing are needed by every service, in every language, done the same way.

**Sidecar:** a second container in the same pod as the service. It shares the network namespace, so it can intercept traffic transparently, and it deploys and scales with the service. Typical sidecars: Envoy (traffic), log shippers, secret fetchers.

**Ambassador:** a sidecar focused on outbound calls. The service calls `localhost:9000`, and the ambassador handles discovery, retries, timeouts, circuit breaking and TLS to the real dependency. It's particularly useful for legacy services you can't modify.

**Service mesh** (Istio, Linkerd): sidecars on every service (the **data plane**) plus a **control plane** that pushes configuration and certificates to them. You get mTLS everywhere, uniform retries and timeouts, traffic splitting and golden-signal metrics without code changes.

| | Library in each service | Sidecar / mesh |
|---|---|---|
| Languages | One implementation per language | Language-agnostic |
| Upgrades | Redeploy every service | Upgrade the proxies centrally |
| Overhead | None extra | Extra memory per pod, ~1 ms per hop |
| Debugging | In your own code | Another layer to understand |

**When:** many services, several languages, a platform team to run it, and a need for zero-trust mTLS. **Not** for a handful of services in one language, where a good client library is simpler. Newer "sidecar-less" designs (Istio ambient mode, eBPF-based meshes) move this work to per-node proxies to cut the overhead.

## Anti-corruption layer

**Problem:** your new service integrates with a legacy ERP whose model is called `CUST_MSTR` with 140 columns, statuses like `'X3'`, and dates as strings. If your code uses those types directly, the legacy model spreads into your design and you can never get rid of it.

**How:** a dedicated layer translates in both directions, so your domain only sees your own clean concepts:

```
 Orders domain  ──Customer(id, name, tier: GOLD)──▶  ACL  ──CUST_MSTR(CST_ID, NM, TIER_CD='X3')──▶  Legacy ERP
                ◀─────────── translated back ───────────    (adapters, mapping, error translation)
```

The term comes from Eric Evans's *Domain-Driven Design* (2003). It's essential during migrations (paired with the strangler fig) and whenever you integrate a third-party API whose model you don't control. The cost is a translation layer to maintain, which is far cheaper than a polluted core.

## Hexagonal architecture (ports and adapters)

This is a pattern *inside* one service, but it decides how easily the service can adopt every other pattern on this page.

```
          HTTP adapter    Kafka consumer adapter
                ╲            ╱
           ┌─────▼──────────▼─────┐
           │ ports (interfaces)    │
           │   domain logic:       │   knows nothing about HTTP, Postgres or Kafka
           │   rules, invariants   │
           │ ports (interfaces)    │
           └─────┬──────────┬──────┘
                ╱            ╲
     Postgres adapter     Payment-provider adapter (an ACL lives here)
```

Alistair Cockburn described it in 2005. The domain depends on **interfaces** it defines (`OrderRepository`, `PaymentGateway`); adapters implement them for real technologies. Swapping Postgres for DynamoDB, adding a Kafka entry point next to HTTP, or testing the domain with in-memory fakes doesn't touch the business rules. This playbook's own code follows the idea: pages depend on a `ContentRepository` interface, and boards persist through a `BoardStorage` interface.

**Cost:** more interfaces and indirection. For a thin CRUD service it can be overkill.

## Valet key

**Problem:** routing large uploads and downloads through your API servers wastes their bandwidth and memory, but handing clients permanent storage credentials is unsafe.

**How:** the API checks permission, then issues a **short-lived, narrowly scoped** token: a pre-signed S3 URL valid for 10 minutes for one object key and one method (PUT). The client talks to storage directly. Signed CDN URLs and scoped OAuth tokens are the same pattern. See [CDN & object storage](/fundamentals/cdn-and-object-storage).

## Cell-based architecture

**Problem:** even with redundancy, some failures hit everything at once: a bad configuration push, a poison request that crashes every instance, a runaway customer, a database that hits a limit. The **blast radius** is the whole customer base.

**How:** run several complete, independent copies of the stack (**cells**), each with its own services, databases and queues. A thin **cell router** maps each customer (or tenant, or region) to one cell.

```
 request ─▶ cell router (customer 4812 → cell 3) ─▶ Cell 3: gateway, services, DB, queues
                                                     Cells 1, 2, 4… unaffected by anything in cell 3
```

- A failure, bad deploy or noisy tenant affects one cell's customers, say 5%, not everyone.
- Deploy to one cell first: cells make natural canary stages.
- Scale by **adding cells**, each tested up to a known maximum size, instead of growing one system past limits nobody has tested.

**Costs:** duplicated infrastructure, a router that must be extremely simple and reliable, customer migration between cells, and cross-cell features (global search, analytics) that need separate handling. AWS uses this approach widely for its own services; at smaller scale, **shuffle sharding** (each customer gets a random small subset of workers) gives a similar reduction in blast radius.

## The modular monolith

Not every system needs the patterns above. A **modular monolith** is one deployable with strictly separated modules: each owns its tables, and modules talk through in-process interfaces rather than reaching into each other's internals. It keeps local transactions (no sagas), one deploy and simple debugging, while preserving boundaries that can later become services through the strangler fig if a real reason appears. See [microservices vs monolith](/fundamentals/microservices-vs-monolith).

## When you reach for what

| Trigger | Pattern |
|---|---|
| External clients reaching many services | API gateway |
| Every service reimplements auth, TLS, rate limits | Gateway offloading |
| A page needs many calls; mobile round trips hurt | Gateway aggregation or a BFF |
| Different client types with their own teams and needs | BFF per client |
| Instances change constantly | Service discovery (Kubernetes Services by default) |
| Uniform mTLS, retries and telemetry across many services and languages | Sidecar / service mesh |
| Integrating with a legacy or third-party model | Anti-corruption layer |
| Business logic tangled with frameworks and databases | Hexagonal architecture |
| Large uploads and downloads | Valet key (pre-signed URLs) |
| One failure must never reach all customers | Cells or shuffle sharding |
| Small team, unclear boundaries | Modular monolith |

## Failure modes in production

| Failure | Cause | Fix |
|---|---|---|
| Gateway outage takes down everything | Single instance or a bad configuration push | Several instances, staged config rollouts, config validated in CI |
| Gateway becomes a bottleneck team | Business logic added to it | Keep it to shared concerns; push logic into services or BFFs |
| BFFs drift into duplicate business logic | Rules copied into each BFF | BFFs shape data; domain rules stay in domain services |
| Calls to dead instances | Registry not removing them; readiness not failing | Health-checked registration, readiness probes, outlier ejection |
| Mesh adds latency and confusing errors | Retries and timeouts set in both app and mesh | Configure retries in one place; trace through the proxies |
| Legacy terms everywhere in new code | No ACL | Translate at the boundary |
| Global outage from one tenant | Shared everything | Bulkheads, per-tenant limits, cells |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "An API gateway and a load balancer are the same." | A load balancer spreads traffic across instances of one service; a gateway routes across many services and adds edge concerns. |
| "Microservices need a service mesh." | A mesh is a platform investment for many services and languages; small systems do fine with libraries. |
| "BFF means one backend per screen." | One per client *type* (web, iOS, partner), owned by that client's team. |
| "Hexagonal architecture is about microservices." | It's about code structure inside any service or monolith. |
| "Cells are just availability zones." | AZs protect against infrastructure failure; cells also contain bad deploys, poison requests and noisy tenants. |

## Where it's used

- **Streaming and e-commerce apps:** a BFF per device family, behind an edge gateway.
- **Kubernetes platforms:** discovery through Services and DNS; Envoy sidecars or ambient meshes for mTLS and traffic policy.
- **Banks and insurers modernising:** anti-corruption layers around core mainframe systems, combined with the strangler fig.
- **Large cloud providers and multi-tenant SaaS:** cell-based architecture and shuffle sharding to limit blast radius.
- **File uploads everywhere:** pre-signed URLs as valet keys.

## Interview questions

### Q: What belongs in an API gateway and what doesn't?
Shared edge concerns: routing, TLS, authentication (validating the token), rate limiting, request limits, protocol translation and simple aggregation. Business rules, such as whether this user may refund this order, don't; they belong to the owning service. A gateway full of domain logic becomes a monolith every team must change.

### Q: When would you introduce a BFF?
When client types have genuinely different needs (mobile wanting small payloads and few round trips, partners wanting a stable versioned contract) and separate teams own them. Each BFF shapes data for its client and evolves with it. With one web client, a single API or gateway aggregation is enough.

### Q: Walk me through how service A finds a healthy instance of service B on Kubernetes.
A calls B's Service name; cluster DNS resolves it to the Service's virtual IP. kube-proxy (or the CNI's eBPF data plane) forwards the connection to one of the pods listed as ready in the Service's endpoints, which readiness probes keep up to date. With a mesh, A's sidecar does the balancing itself using endpoints from the control plane.

### Q: Library or sidecar for retries, timeouts and mTLS?
Libraries are simpler and add no hop when you have few services in one language. Sidecars win with many services in many languages, because behaviour is uniform and upgraded centrally, at the cost of memory per pod, a little latency and another layer to debug. Either way, configure retries in exactly one place.

### Q: What is an anti-corruption layer and why does it matter in a migration?
It's a translation layer between your domain model and a foreign one (legacy or third-party), so the foreign concepts don't leak into your code. During a migration it lets the new service have a clean model while still reading and writing the old system. When the old system finally goes away, only the ACL changes.

### Q: Why, from first principles, does cell-based architecture reduce blast radius more than adding replicas?
Replicas protect against independent failures like a dead machine, but they all run the same code, configuration and shared dependencies, so a bad deploy or poison request hits every replica together. Cells are independent copies of the whole stack with separate data and deploys, so a correlated failure is confined to one cell's customers. The cost is duplicated infrastructure and a cell router.

### Q: How do you let users upload 2 GB files without your API carrying the bytes?
Use the valet key pattern: after checking permissions, the API issues a short-lived pre-signed URL scoped to one object key and the PUT method. The client uploads straight to object storage (multipart for large files), and a storage event triggers processing. The API only ever handles metadata.

## Interview soundbites

- "The gateway handles shared concerns and routing; business rules stay in the services."
- "A BFF per client type, owned by that client's team, so mobile doesn't pay for web's payloads."
- "Retries and timeouts in one place, the mesh or the client, never both."
- "An anti-corruption layer keeps the legacy model out of the new code."
- "Cells cap the blast radius: a bad deploy hits 5% of customers, not all of them."

## Further reading

- Sam Newman, *Building Microservices* (2nd ed.): gateways, BFFs, service meshes.
- Eric Evans, *Domain-Driven Design*: bounded contexts and the anti-corruption layer.
- Alistair Cockburn, "Hexagonal Architecture" (2005).
- Microsoft Azure Architecture Center, "Cloud Design Patterns": gateway, sidecar, ambassador, valet key.
- AWS Well-Architected guidance on cell-based architecture and shuffle sharding.
- Related: [Proxies, gateways & Ingress](/fundamentals/proxies-gateways-and-ingress), [Microservices vs monolith](/fundamentals/microservices-vs-monolith), [Resilience patterns](/fundamentals/resilience-patterns).
