---
title: HTTP, HTTPS & REST Fundamentals
summary: Why HTTP was designed stateless and how state is added back (cookies, sessions, tokens), how HTTP/1.1 → 2 → 3 each fixed the previous bottleneck, methods and status codes, caching headers, CORS, and what REST really means.
category: How Machines Talk
order: 13
---

## The problem HTTP was designed for

In 1989–91 Tim Berners-Lee at CERN wanted physicists to share linked documents across different computers. The first protocol (later called HTTP/0.9) was one line: `GET /page.html`. The server sent the document and **closed the connection**. It had no headers, no status codes and no memory of the client.

That tiny design made three choices that still shape every web system:

1. **Request–response:** the client always speaks first, and the server only answers. (This is why "push" needs extra techniques. See [real-time communication](/fundamentals/real-time-communication).)
2. **Stateless:** each request carries everything needed to answer it. The server remembers nothing between requests.
3. **Text and a uniform interface:** a small set of verbs (GET, POST…) on URLs that anyone can implement and any proxy can understand.

Later versions added headers, status codes, caching, persistent connections and binary framing, but those three choices stayed.

## Anatomy of an exchange

```http
POST /v1/rides HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json
Idempotency-Key: 6f1c2a9e-...

{ "estimate_id": "est_91", "payment_method_id": "pm_3" }
```

```http
HTTP/1.1 201 Created
Location: /v1/rides/ride_42
Content-Type: application/json

{ "id": "ride_42", "status": "MATCHING" }
```

A request is a **method + path + headers + optional body**. A response is a **status code + headers + optional body**. Headers carry everything else: who you are (`Authorization`), what format (`Content-Type`), caching rules (`Cache-Control`), and so on.

```widget
http
```

## Statelessness: why it matters, and how state comes back

**Why stateless is the right default:** if server A doesn't remember anything about you, then server B can answer your next request just as well. That's what lets you put 50 identical servers behind a [load balancer](/fundamentals/scaling-and-load-balancing), restart any of them, and autoscale freely. A stateful server ties a user to one machine: when that machine dies, the user's state dies with it.

But apps need state: "who is logged in", "what's in my cart". HTTP adds it back **on top of** stateless requests:

| Mechanism | How it works | Where the state lives | Trade-off |
|---|---|---|---|
| **Cookies** | Server sends `Set-Cookie: sid=abc`. The browser automatically sends `Cookie: sid=abc` on every later request to that domain. | In the browser (just an identifier, or small data) | Automatic. Vulnerable to CSRF unless you use `SameSite`. Size-limited. |
| **Server-side session** | The cookie holds only a random session ID. Session data lives in **Redis** or a DB, keyed by that ID. | Shared session store | Any server can look it up, so app servers stay stateless. One extra lookup per request. Easy to revoke. |
| **Token (e.g. JWT)** | Client sends `Authorization: Bearer <token>`. The token is signed and contains the user ID and claims. | Inside the token itself | No lookup needed. Hard to revoke before expiry, so use short lifetimes plus refresh tokens. See [OAuth/JWT](/fundamentals/oauth-oidc-jwt). |
| **Sticky sessions** | The load balancer pins a user to one server that keeps state in memory | One app server's memory | Simple, but breaks on deploys and failures, and spreads load unevenly. Avoid. |

**The design principle:** keep the *servers* stateless and put state in a *dedicated store* (Redis, DB) or in the *client* (signed token).

**Cookie flags worth knowing:** `HttpOnly` (JavaScript can't read it, which limits XSS damage), `Secure` (only sent over HTTPS), `SameSite=Lax/Strict` (not sent on cross-site requests, which stops CSRF).

## HTTP versions: each one fixed the previous bottleneck

| Version | What changed | Bottleneck it fixed | Bottleneck it left |
|---|---|---|---|
| **HTTP/1.0** (1996) | Headers, status codes, content types | — | A new TCP connection per request: a handshake every time |
| **HTTP/1.1** (1997) | **Keep-alive** (reuse connections), `Host` header (many sites per IP), chunked transfer, caching headers | Handshake per request | Only **one request in flight per connection**. Browsers open ~6 connections per host, and developers hacked around it with sprites, bundling and domain sharding. |
| **HTTP/2** (2015) | **Binary framing, multiplexed streams** over one connection, header compression (HPACK) | One-request-at-a-time: now hundreds of requests share one connection | **TCP head-of-line blocking:** one lost packet stalls every stream, because TCP delivers one ordered byte stream |
| **HTTP/3** (2022) | Runs over **QUIC on UDP**, with each stream ordered independently. TLS 1.3 is built in. **Connection migration** via connection IDs. | TCP head-of-line blocking; separate TCP + TLS handshakes (now 1 RTT combined, 0 on resumption); connections breaking on Wi-Fi → 4G switches | Some networks block or throttle UDP, so clients fall back to HTTP/2 |

Why QUIC is built on UDP rather than as a better TCP: TCP lives inside operating system kernels and middleboxes (firewalls, NATs) that take a decade to update. UDP passes through almost everything, and QUIC implements reliability, ordering and congestion control **in user space**, so browsers and apps can ship improvements immediately.

**When it matters in design:** mobile-heavy apps on flaky networks (ride-hailing, delivery, video) benefit most from HTTP/3. Internal service-to-service traffic (gRPC) runs over HTTP/2, which is usually fine on a low-loss data-centre network.

## Methods and their semantics

| Method | Purpose | Safe | Idempotent | Cacheable | Body |
|---|---|---|---|---|---|
| **GET** | Read a resource or collection | ✅ | ✅ | ✅ | No |
| **HEAD** | Like GET, headers only | ✅ | ✅ | ✅ | No |
| **POST** | Create, or trigger an action | ❌ | ❌ | Rarely | Yes |
| **PUT** | Replace a resource at a known URL | ❌ | ✅ | ❌ | Yes |
| **PATCH** | Partially update | ❌ | Not guaranteed | ❌ | Yes |
| **DELETE** | Remove | ❌ | ✅ | ❌ | Usually no |
| **OPTIONS** | Which methods are allowed (CORS preflight) | ✅ | ✅ | ❌ | No |

- **Safe** = doesn't change server state. Crawlers and prefetchers may call it freely.
- **Idempotent** = doing it twice leaves the server in the same state as once. This is what makes **retries safe**. Networks fail mid-request, and the client can't know whether the server processed it, so it retries. POST isn't idempotent, so we add an **Idempotency-Key** ([API design](/fundamentals/api-design)).
- PUT vs PATCH: PUT sends the whole resource; PATCH sends changes. `PATCH {"stars": 5}` is idempotent; `PATCH {"op": "increment"}` is not.

## Status codes that matter

| Code | Meaning | When to use |
|---|---|---|
| **200 OK** | Success with a body | GET, PUT/PATCH returning the resource |
| **201 Created** | Resource created | POST; include a `Location` header |
| **202 Accepted** | Accepted, processing async | Video processing, report generation |
| **204 No Content** | Success, no body | DELETE, some PUTs |
| **301 / 308** | Moved permanently | URL changes (308 keeps the method) |
| **304 Not Modified** | Your cached copy is still valid | Conditional GET with `ETag` / `If-None-Match` |
| **400 Bad Request** | Malformed or invalid input | Validation errors (say which field) |
| **401 Unauthorized** | Not authenticated | Missing or expired token |
| **403 Forbidden** | Authenticated but not allowed | Accessing someone else's ride |
| **404 Not Found** | No such resource | Also used to hide that something exists |
| **409 Conflict** | Valid request, wrong state | Driver already assigned; version mismatch |
| **412 Precondition Failed** | `If-Match` ETag didn't match | Optimistic concurrency on updates |
| **422 Unprocessable** | Well-formed but semantically invalid | Business-rule violations (some APIs use 400) |
| **429 Too Many Requests** | Rate limited | Include `Retry-After` |
| **500** | Server bug | Never for client errors |
| **502 / 503 / 504** | Bad gateway / unavailable / gateway timeout | Upstream broken, overloaded, or too slow. Usually returned by a proxy or LB, not your code. |

Rule of thumb: **4xx = the client should change the request; 5xx = a server problem, and a retry may help** (with backoff, and only for idempotent requests).

## HTTP caching: not asking at all, or asking cheaply

Caching is built into HTTP, so browsers, CDNs and proxies all understand the same rules:

| Header | Meaning |
|---|---|
| `Cache-Control: max-age=3600` | Reuse this for an hour without asking the server |
| `Cache-Control: s-maxage=600` | Shared caches (CDNs) may keep it for 10 minutes |
| `Cache-Control: private` | Only the user's browser may cache it, not a CDN (personal data) |
| `Cache-Control: no-cache` | You may store it, but **revalidate before every use** (it's commonly misread as "don't cache") |
| `Cache-Control: no-store` | Never store it anywhere (banking pages, secrets) |
| `ETag: "v42"` + `If-None-Match: "v42"` | Revalidation: if unchanged, the server returns **304** with no body, saving bandwidth |
| `Vary: Accept-Encoding` | Cache a separate copy per value of this request header |

Common pattern for static assets: put a content hash in the filename (`app.3f9a1c.js`) and set `max-age=31536000, immutable`. A new deploy gets a new filename, so you never need to invalidate.

## CORS: why your browser blocks API calls

The **same-origin policy** is a browser rule: JavaScript on `https://app.com` can't read responses from `https://api.other.com`. It exists because browsers **send cookies automatically**. Without it, any website you visit could call your bank's API with your logged-in cookies and read the result.

**CORS** is how a server opts in: it returns `Access-Control-Allow-Origin: https://app.com`. For requests that aren't "simple" (custom headers, JSON bodies, PUT/DELETE), the browser first sends an **OPTIONS preflight** to ask permission. That's an extra round trip, so cache it with `Access-Control-Max-Age`.

Important: **CORS protects users in browsers, not your server.** `curl`, mobile apps and other servers ignore it completely. You still need authentication and authorisation.

## REST: what it actually means

REST comes from Roy Fielding's 2000 PhD dissertation. It described the *architectural style* that made the web scale, not a protocol. Its constraints:

1. **Client–server** separation.
2. **Stateless** requests (see above).
3. **Cacheable** responses, explicitly marked.
4. **Uniform interface:** resources are identified by URLs and manipulated through representations with standard methods.
5. **Layered system:** a client can't tell whether it's talking to the server, a CDN, a proxy or a gateway. That's what allows those layers to exist.
6. (Optional) **Code on demand.**

In practice "RESTful" means **nouns for resources, HTTP methods for verbs, status codes for outcomes, stateless requests.** Each constraint exists for a scaling reason: statelessness lets you add servers, cacheability lets CDNs absorb reads, and the layered system lets you put gateways in front.

## REST best practices

- **Resource naming:** plural nouns, with hierarchy for ownership: `/v1/riders/{id}/rides`, not `/getRidesForRider`.
- **Actions that aren't CRUD:** model them as sub-resources (`POST /v1/rides/{id}/cancellation`) or a clear verb sub-path (`POST /v1/rides/{id}/cancel`). Pick one and be consistent.
- **Versioning:** `/v1/` in the URL (simple, visible) or a header. Make only additive changes within a version.
- **Filtering, sorting, pagination:** `GET /v1/rides?status=completed&sort=-created_at&limit=20&cursor=...`.
- **Consistent error body:** `{ "error": { "code": "DRIVER_UNAVAILABLE", "message": "...", "details": {...} } }`.
- **Idempotency keys** on POSTs that create things or move money.
- **Optimistic concurrency:** `ETag` + `If-Match` → `412` if someone else changed it.
- **Security:** HTTPS only ([TLS](/fundamentals/tls-and-https)), auth via `Authorization: Bearer`, never secrets in URLs (they end up in logs), validate all input, rate-limit.
- **Use the right code:** don't return `200` with `{ "error": ... }`, because caches, monitoring and retries all depend on the status code.

## Other ways services talk

| Style | One-line definition | Typical use |
|---|---|---|
| **gRPC** | RPC framework over HTTP/2 using Protocol Buffers: typed contracts, code generation, streaming | Internal service-to-service calls at high QPS |
| **GraphQL** | A query language where the client asks for exactly the fields it needs from one endpoint | Rich UIs aggregating many back-end sources |
| **WebSocket / SSE / WebRTC** | Persistent connections for server push or peer-to-peer | See [real-time communication](/fundamentals/real-time-communication) |
| **Webhook** | The provider calls *your* URL when an event happens | Payment providers notifying you of a charge |
| **Message queue / event stream** | Asynchronous messages through a broker | Decoupled background work and fan-out ([Kafka](/fundamentals/message-queues-and-kafka)) |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Stateless means the app has no state." | The *server process* keeps nothing between requests. State lives in a store or a token. |
| "`no-cache` means don't cache." | It means "revalidate before use". `no-store` means don't cache. |
| "CORS secures my API." | It only stops browsers from reading cross-origin responses. Any other client ignores it. |
| "HTTP/2 makes everything faster." | On lossy mobile networks, TCP head-of-line blocking can make it worse than several HTTP/1.1 connections. That's why HTTP/3 exists. |
| "REST = JSON over HTTP." | REST is a set of architectural constraints. Many "REST APIs" are really just RPC over HTTP. |

## Interview questions

### Q: Why is HTTP stateless, and how do apps keep users logged in?
Statelessness means any server can answer any request, which makes horizontal scaling, restarts and load balancing trivial. Login state is added on top: a cookie with a session ID pointing to a shared store like Redis, or a signed token (JWT) the client sends on every request. Either way the app servers themselves stay stateless.

### Q: What did HTTP/2 fix, and why was HTTP/3 still needed?
HTTP/1.1 allowed one request at a time per connection. HTTP/2 multiplexes many streams over one connection. But on TCP, a single lost packet stalls all streams (head-of-line blocking). HTTP/3 moves to QUIC over UDP, where streams are independent, handshakes are combined, and connections survive network changes.

### Q: Is PUT idempotent? Is POST? Why does it matter?
PUT is: sending the same full replacement twice leaves the same state. POST isn't: two POSTs create two resources. It matters because clients retry after timeouts without knowing whether the first request succeeded. For POST we make retries safe with an idempotency key that the server deduplicates on.

### Q: 401 vs 403?
401 means "I don't know who you are" (missing or invalid credentials). 403 means "I know who you are, and you're not allowed".

### Q: How do you make a GET cheap to repeat?
Mark it cacheable (`Cache-Control: max-age`) so browsers and CDNs reuse it without asking, and give it an `ETag` so that after expiry a revalidation returns a body-less `304` if nothing changed.

### Q: Why does the browser send an OPTIONS request before my API call?
It's a CORS preflight: for cross-origin requests with custom headers or non-simple methods, the browser asks the server whether that origin is allowed before sending the real request. Cache the answer with `Access-Control-Max-Age` to avoid the extra round trip each time.

### Q: When would you choose gRPC over REST?
For internal calls where you control both sides: smaller binary payloads, strict typed contracts, streaming, generated clients. REST stays better for public APIs and browsers because it's universal, cache-friendly and easy to debug.

### Q: How do you prevent two users overwriting each other's edits?
Optimistic concurrency: return an `ETag` (version) with the resource, have updates send `If-Match: <etag>`, and if the resource changed in the meantime respond `412 Precondition Failed` so the client refetches.

## Interview soundbites

- "Servers stay stateless; session state goes in Redis or a signed token, so any instance can serve any request."
- "4xx tells the client to change the request; 5xx tells it to retry later — with backoff, and only if the call is idempotent."
- "POST isn't idempotent, so ride creation takes an Idempotency-Key."
- "Static assets get content-hashed filenames and a one-year max-age. A deploy changes the name, so there's never anything to invalidate."
- "Mobile clients on flaky networks benefit from HTTP/3: no head-of-line blocking and connections survive network switches."

## Further reading

- Roy Fielding, *Architectural Styles and the Design of Network-based Software Architectures* (2000), chapter 5: REST.
- Ilya Grigorik, *High Performance Browser Networking*: the HTTP/1.1, HTTP/2 and HTTP/3 chapters.
- MDN Web Docs: HTTP caching and CORS guides.
