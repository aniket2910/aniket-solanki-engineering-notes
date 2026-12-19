---
title: API Design — REST, gRPC, GraphQL & WebSockets
summary: Choosing an API style, resource modelling, pagination, idempotency keys, versioning, and error handling for interview-quality API sketches.
category: Compute & Services
order: 41
---

## Choosing a style

| Style | Strengths | Weaknesses | Use for |
|---|---|---|---|
| **REST/JSON** | Universal, cacheable (GET), easy to debug | Over/under-fetching, chatty for complex screens | Public APIs, mobile/web backends |
| **gRPC/Protobuf** | Fast binary, typed contracts, streaming, codegen | Not browser-native, harder to debug | Internal service-to-service, high QPS |
| **GraphQL** | Client chooses fields, one round trip for complex views | Caching harder, N+1 resolvers, query cost control | Rich UIs aggregating many sources |
| **WebSocket / SSE** | Server push, real-time | Stateful connections | Live location, chat, notifications |
| **Webhooks** | Push to third parties | Delivery retries, security (signatures) | Payment provider callbacks |

## Why the API is the most important design artifact

Inside one codebase, a bad function signature is a quick refactor. Once an API is public, or used by mobile apps you can't update ([mobile clients](/fundamentals/mobile-clients)), or by other teams' services, **every mistake is permanent**: clients depend on its shape, its errors and even its bugs. The API is the contract between teams and between companies. That's why interviewers ask you to sketch it early: it reveals whether you understand the use cases, consistency needs and failure modes.

## How gRPC and GraphQL work under the hood

### gRPC

1. You define the contract in a `.proto` file:
   ```proto
   service Rides { rpc GetRide(GetRideRequest) returns (Ride); rpc TrackRide(TrackRequest) returns (stream Location); }
   message Ride { string id = 1; string status = 2; int64 fare_paise = 3; }
   ```
2. A code generator produces typed client and server stubs in each language. Calling a remote service looks like calling a local function.
3. Messages are encoded as **Protobuf**: compact binary, where each field is identified by its **number** (`= 1`, `= 2`), not its name. That's why you can **rename fields safely but must never reuse or change a field number**. Old clients skip numbers they don't know, which gives backward compatibility.
4. It runs over **HTTP/2**, so many calls are multiplexed on one connection, with four call types: unary, server streaming, client streaming and bidirectional streaming.
5. **Deadlines** propagate: a client sets "answer within 300 ms", and downstream calls inherit the remaining budget.

Why it's mostly internal: browsers can't speak raw gRPC (they don't expose HTTP/2 framing control), so you need grpc-web or a gateway that translates to JSON. And long-lived HTTP/2 connections need L7 or client-side load balancing ([scaling & LB](/fundamentals/scaling-and-load-balancing)).

### GraphQL

1. The server publishes a **typed schema** (`type Ride { id, status, driver: Driver }`).
2. The client sends one query describing exactly the tree of fields it needs.
3. The server runs a **resolver** function per field and assembles the response.

The classic trap is the **N+1 problem**: a query for 50 rides, each with `driver`, calls the driver resolver 50 times, which means 50 database queries. Fix it with **DataLoader-style batching**: collect the 50 IDs within one tick and fetch them in a single `WHERE id IN (...)` query.

Other costs: every request is a `POST` to one URL, so HTTP/CDN caching doesn't work out of the box (use persisted queries with GET). A client can write a hugely expensive nested query, so you need **depth and complexity limits**. Errors usually come back with status 200 inside an `errors` array, so monitoring needs to look inside the body.

### Webhooks done safely

- **Sign** each payload with HMAC and a shared secret. The receiver verifies the signature and a timestamp, which rejects forgeries and replays.
- **Retry** with backoff for hours or days, and give each event an ID so receivers **deduplicate** (delivery is at-least-once).
- Receivers should **acknowledge fast** (200 immediately) and process asynchronously from a queue.

## REST essentials

- Resources are **nouns**: `/v1/rides`, `/v1/rides/{id}`; verbs come from HTTP methods.
- `GET` safe, `PUT`/`DELETE` idempotent, `POST` not idempotent (unless you add a key).
- Status codes: `201` created, `202` accepted (async), `400` bad input, `401/403` auth, `404`, `409` conflict (e.g. driver already assigned), `429` rate limited, `5xx` server.

### Example sketch (ride booking)

```http
POST /v1/fare-estimates        { pickup, dropoff, vehicle_type }        → { estimate_id, fare, eta, expires_at }
POST /v1/rides                 Idempotency-Key: <uuid>  { estimate_id }  → 201 { ride_id, status: "MATCHING" }
GET  /v1/rides/{id}                                                      → { status, driver, vehicle, eta }
POST /v1/rides/{id}/cancel                                               → 200
WS   /v1/stream   (server → client: driver_location, ride_status_changed)
```

## Idempotency keys

Mobile networks retry. Without protection, a retried `POST /rides` books two rides; a retried payment charges twice.

1. Client generates a UUID per logical action and sends `Idempotency-Key`.
2. Server stores `(key, user) → response` (with TTL) atomically with the operation.
3. A repeat returns the stored response instead of re-executing.

## Versioning strategies

| Strategy | Example | Pros | Cons |
|---|---|---|---|
| **URL path** | `/v1/rides` | Visible, easy to route and cache, easy to test | Version is part of every URL |
| **Header / media type** | `Accept: application/vnd.rides.v2+json` | Clean URLs, per-resource versions | Harder to debug and cache; easy to forget |
| **Query parameter** | `/rides?version=2` | Simple | Messy, easily dropped by proxies |
| **Date-based** | `Stripe-Version: 2024-06-01` | Fine-grained evolution per client | Server must maintain many transformations |

**Compatibility rules (the part that matters most):**
- **Backward-compatible (no new version needed):** add an endpoint, add an *optional* request field, add a response field, add an enum value *only if* clients ignore unknown values.
- **Breaking (needs a new version):** remove or rename a field, change a type or meaning, make an optional field required, change status codes or error formats.
- Clients must be **tolerant readers**: ignore unknown fields.
- **Deprecate deliberately:** announce with `Deprecation` and `Sunset` headers, measure per-version traffic, give a migration window, then force-upgrade only the long tail.
- Version **events and messages** too (`{ "type": "TripCompleted", "v": 2, ... }`) and enforce compatibility with a schema registry.

## Payload design

- **Envelope consistency:** resources at the top level; errors as `{ "error": { "code", "message", "details" } }` with machine-readable codes.
- **IDs as strings** (`"ride_42"`) — safe in JavaScript and lets you change formats later.
- **Money as integer minor units** plus currency (`{ "amount": 24900, "currency": "INR" }`) — never floats.
- **Timestamps in ISO 8601 UTC** (`2026-11-22T09:30:00Z`).
- **Enums as strings** (`"status": "MATCHING"`), documented, and clients must handle unknown values.
- **Missing vs null:** decide and document (missing = "not changed" in PATCH, null = "clear it").
- **Size:** paginate collections, allow field selection (`?fields=id,status`), compress with gzip/brotli, cap request sizes.
- **Links:** return the `Location` of created resources; consider next-page cursors in the body.

## Idempotency in depth

1. Client generates a **UUID per user action** (not per HTTP attempt) and sends `Idempotency-Key`.
2. Server stores `(key, user, request hash) → status, response` atomically with the operation (unique constraint), with a TTL (e.g. 24 h).
3. Same key + same payload → return the stored response. Same key + **different** payload → `422`/`409`.
4. Concurrent duplicates: the second request waits or gets `409` while the first is in progress (lock on the key).
5. For events, consumers dedupe on `event_id`; for external providers, pass the key through (PSPs support it).

## Pagination

| Type | How | Pros | Cons |
|---|---|---|---|
| Offset / limit | `?offset=200&limit=50` | Simple, jump to page | Slow at large offsets; duplicates/skips when data changes |
| **Cursor / keyset** | `?after=<opaque cursor of last (ts,id)>` | Stable, fast (uses index) | No random page jumps |

Use cursor pagination for feeds, chat history, trip history.

## Versioning & evolution

- URL (`/v1/`) or header versioning. Add fields freely; never change meaning or remove without a new version.
- Mobile apps stay on old versions for years — keep old versions working or force-upgrade gracefully.

## Other good habits to mention

- **Authentication** at the gateway (OAuth2/JWT), authorisation in services.
- **Rate limiting** per user/key ([rate limiting](/fundamentals/rate-limiting)).
- **Request IDs** for tracing; consistent error body `{ code, message, details }`.
- **Compression** (gzip/brotli) and field filtering for mobile bandwidth.

## Interview questions

### Q: What is the N+1 problem in GraphQL and how do you fix it?
A list query runs a per-item resolver for each nested field, so 50 rides with drivers means 50 extra database queries. Batch them with a DataLoader that collects IDs within a tick and issues one `IN` query, and cache per request.

### Q: Why must you never reuse a Protobuf field number?
The binary encoding identifies fields by number, not name. Old clients would decode the new field's bytes as the old field's meaning and silently corrupt data. Mark retired numbers as `reserved`.

### Q: How would you introduce a breaking change to a public API?
Ship it under a new version (/v2) while v1 keeps working; announce deprecation with headers and docs; measure v1 traffic per client; migrate the big clients; sunset v1 after the window. Meanwhile, add only backward-compatible changes to v1.

### Q: What makes a change backward compatible?
Old clients keep working without changes: adding endpoints, optional request fields or response fields. Removing, renaming, retyping or making fields required breaks them.

### Q: How do you implement idempotency keys?
Store the key with the user, a hash of the request and the response, under a unique constraint, in the same transaction as the operation. Replays return the stored response; a different payload with the same key is rejected.

### Q: Offset or cursor pagination for an infinite feed?
Cursor: offsets get slow at depth and skip or repeat items when new ones arrive. A cursor encoding the last (created_at, id) uses the index and stays stable.

### Q: Why represent money as integers?
Floating point can't represent most decimal fractions exactly, so sums drift. Integers in the smallest unit plus a currency code are exact.

## Interview soundbites

- "POST /rides takes an idempotency key so client retries never create two rides."
- "Internally services talk gRPC for typed contracts and lower latency; externally it's REST + a WebSocket for push."
- "Trip history uses cursor pagination on (created_at, id)."

## Common misconceptions

| Misconception | Reality |
|---|---|
| "GraphQL is faster than REST." | It reduces round trips for complex screens, but resolvers can be slower (N+1) and caching is harder. |
| "gRPC is just faster REST." | It's a different model: a typed RPC contract, binary encoding and streaming. It isn't browser-native, and it needs L7 load balancing. |
| "Renaming a JSON field is a small change." | For clients you can't update, it's a breaking change. Add the new field, deprecate the old one, remove it much later. |
| "Webhooks are delivered once." | They're delivered at least once, possibly out of order. Verify signatures and dedupe by event ID. |

## Further reading

- Google, *API Design Guide* (cloud.google.com/apis/design): resource-oriented design.
- Protocol Buffers documentation: *Updating a message type* (compatibility rules).
- GraphQL documentation: *Best practices* (pagination, N+1, caching).
- Related: [HTTP & REST](/fundamentals/rest-and-http), [Microservices](/fundamentals/microservices-vs-monolith), [Rate limiting](/fundamentals/rate-limiting).
