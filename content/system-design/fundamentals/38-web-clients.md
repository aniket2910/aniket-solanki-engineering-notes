---
title: Web Clients — The Browser as Part of the System
summary: How rendering moved from server pages to SPAs and back to hybrid SSR, what the browser does with your bytes, the storage and caching options on the client, Backend-for-Frontend, and how to talk about the frontend in a system design interview.
category: Clients & Edge
order: 20
---

## Why the client belongs in a system design

Most system design answers start at the load balancer. But the **client decides** how many requests are made, how big they are, what's cached, what happens offline, and what the user sees while waiting. A feed that makes 40 API calls per page view needs a very different backend from one that makes 1. Interviewers at product companies notice when you design both ends.

## The problem history: where should the page be built?

| Era | Model | What it solved | What it broke |
|---|---|---|---|
| 1990s–2000s | **Multi-page app (MPA)**: server renders full HTML per click (PHP, JSP, Rails) | Simple, SEO-friendly, fast first page | Every click reloads the whole page |
| 2005 | **AJAX**: JavaScript fetches data and updates part of the page (Gmail, Google Maps) | No full reloads | Ad-hoc spaghetti code |
| 2010s | **Single-page app (SPA)**: the browser downloads a JS app that renders everything (Angular, React) | App-like interactivity, the backend becomes a pure JSON API | Big JS bundles, blank page until JS runs, poor SEO, slow on cheap phones |
| 2016+ | **Hybrid: SSR, SSG, ISR, streaming, Server Components** (Next.js, Remix, Nuxt) | Fast first paint *and* interactivity | More moving parts: a Node tier, caching rules per route |

## Rendering strategies compared

| Strategy | Where HTML is built | First paint | SEO | Server cost | Cacheable at CDN | Use for |
|---|---|---|---|---|---|---|
| **CSR (client-side SPA)** | In the browser, after JS loads | Slow (blank → spinner) | Weak | Lowest (static files) | Shell yes, data no | Dashboards, apps behind login |
| **SSR (server-side, per request)** | On a server for every request | Fast | Strong | Highest | Only if not personalised | Personalised pages that need SEO, e.g. a product page with stock and price |
| **SSG (static generation at build)** | At build time | Fastest | Strong | Lowest | Fully | Docs, blogs, marketing pages |
| **ISR (incremental static regeneration)** | At build, then regenerated in the background every N seconds | Fastest | Strong | Low | Fully | Large catalogues that change slowly |
| **Streaming SSR / Server Components** | Server streams HTML in chunks as data arrives | Fast, progressive | Strong | Medium | Partly | Pages mixing fast and slow data |

**Hydration** is the step where the browser runs the JS for server-rendered HTML to attach event handlers. Until it finishes, the page looks ready but doesn't respond to clicks. That's why huge bundles hurt even with SSR.

## What the browser does with your bytes

1. **DNS → TCP → TLS → HTTP** (see [networking](/fundamentals/networking-osi)).
2. **Parse HTML → DOM.** A plain `<script>` tag **blocks parsing** until it downloads and runs. That's why scripts use `defer` or `async`.
3. **Parse CSS → CSSOM.** CSS is render-blocking: nothing is painted until it's parsed.
4. **Render tree → layout → paint → composite.**
5. **JavaScript runs on one main thread**, driven by the event loop (the same model behind hoisting and call stacks). A 300 ms task freezes scrolling and clicks for 300 ms. Long work goes to Web Workers or gets split up.

**Core Web Vitals** (Google's user-centric metrics, also an SEO signal):

| Metric | Measures | "Good" |
|---|---|---|
| **LCP**: Largest Contentful Paint | How fast the main content appears | ≤ 2.5 s |
| **INP**: Interaction to Next Paint | How fast the page responds to input | ≤ 200 ms |
| **CLS**: Cumulative Layout Shift | How much content jumps around | ≤ 0.1 |

## Client-side storage and caching

| Option | Size | Survives | Access | Good for | Don't use for |
|---|---|---|---|---|---|
| **HTTP cache** | Browser-managed | Restarts | Automatic via `Cache-Control` | Static assets, cacheable GETs | — |
| **Cookies** | ~4 KB each | Until expiry | Sent on every request | Session IDs (`HttpOnly`, `Secure`, `SameSite`) | Large data; they bloat every request |
| **localStorage** | ~5–10 MB | Restarts | Synchronous JS, strings only | Preferences, small drafts | Tokens (any XSS can read it), large data (it blocks the main thread) |
| **sessionStorage** | ~5 MB | Only that tab | Synchronous JS | Per-tab wizard state | Anything shared |
| **IndexedDB** | Large (a share of disk) | Restarts | Async, structured data | Offline data, large client caches | — |
| **Service Worker + Cache API** | Large | Restarts | A proxy *in the browser* between the page and the network | Offline support (PWA), instant repeat loads, background sync | — |

**Where to keep the auth token:** an `HttpOnly; Secure; SameSite` cookie can't be read by JavaScript, so an XSS bug can't steal it. A token in `localStorage` can be stolen by any injected script. Cookies need CSRF protection (`SameSite` handles most of it). See [OAuth & JWT](/fundamentals/oauth-oidc-jwt).

## Talking to the backend

### The waterfall problem

```
GET /me → then GET /me/feed → then GET /posts/1/comments, /posts/2/comments ... (one per post)
```

Each step waits for the previous one. On a mobile network at 100 ms per round trip, that's half a second of nothing. Fixes:

| Fix | How |
|---|---|
| **Backend-for-Frontend (BFF)** | A thin server per client type (web, iOS, Android) that calls the internal services in parallel *inside the data centre* (≈1 ms hops) and returns exactly what the screen needs |
| **GraphQL** | The client asks for the whole tree of fields in one query, and the server resolves it |
| **SSR** | The server fetches the data while building the HTML, so the browser gets everything in one response |
| **Embed or expand** | `GET /feed?include=author,comment_count` |

**Why BFF exists:** a generic API serves every client the same data, so the web over-fetches and mobile makes too many round trips. A BFF is owned by the frontend team and shaped per screen. The cost is another service per client type, and logic can drift between BFFs.

### Client-side data patterns

- **Stale-while-revalidate caching** (React Query, SWR, Apollo): show cached data instantly, refetch in the background, deduplicate identical in-flight requests.
- **Optimistic UI:** show the like immediately and roll back if the server rejects it. Pair it with idempotency keys so retries are safe.
- **Debounce input:** autocomplete waits ~200–300 ms after typing stops, then sends one request instead of one per keystroke, and cancels stale requests.
- **Pagination:** cursor-based infinite scroll ([API design](/fundamentals/api-design)) plus list virtualisation, so 10,000 rows don't mean 10,000 DOM nodes.
- **Retries:** exponential backoff with jitter, only for idempotent calls, and a visible "retry" state for the user.

## Where the web client sits

```
Browser ──DNS──▶ CDN edge ──(static assets, SSG pages, cached API GETs)
   │                 │ miss / dynamic
   │                 ▼
   └──────────▶ BFF / SSR server ──▶ API gateway ──▶ services ──▶ caches / DBs
   └── WebSocket / SSE ──▶ real-time gateway
```

Static files never touch your servers. They're fingerprinted, live in [object storage](/fundamentals/cdn-and-object-storage) and are served by the CDN. Only data and personalised HTML reach the origin.

## Frontend security in one table

| Threat | What it is | Defence |
|---|---|---|
| **XSS** | Attacker's script runs in your page (e.g. via unescaped user content) | Escape output (frameworks do it by default), avoid raw HTML injection, **Content Security Policy**, `HttpOnly` cookies |
| **CSRF** | Another site makes the browser send a request with your cookies | `SameSite` cookies, CSRF tokens for older setups |
| **Clickjacking** | Your page is framed invisibly inside another page | `frame-ancestors` in CSP |
| **Leaking secrets** | API keys shipped in the JS bundle | Anything in the bundle is public. Keep secrets on the server/BFF. |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "SSR is always faster." | It's faster to first paint but costs server CPU per request and still needs hydration. Static is faster still when possible. |
| "SPAs can't do SEO." | Crawlers do run JS, but slowly and unreliably. SSR/SSG for public pages is the safe choice. |
| "CORS protects my API." | It only stops browsers from reading cross-origin responses. See [HTTP](/fundamentals/rest-and-http). |
| "The frontend is just the UI." | It sets request volume, caching, offline behaviour and perceived latency, so it shapes the backend. |

## Interview questions

### Q: SSR or CSR for an e-commerce product page?
SSR or ISR. The page must be indexed by search engines and paint fast on phones. Render the stable parts (title, images, description) statically and cache them at the CDN; fetch price and stock (fast-changing, possibly personalised) separately or stream them in. The cart and checkout can be client-rendered behind login.

### Q: How would the client side of a news feed work?
A server-rendered or cached shell, then cursor-paginated feed requests through a BFF that returns posts with authors and counts already joined. Images are lazy-loaded from a CDN at screen-appropriate sizes, the list is virtualised, likes are optimistic, and new posts arrive through SSE or a "new posts" poll rather than auto-inserting.

### Q: Where would you store a JWT in the browser?
In an `HttpOnly; Secure; SameSite` cookie, so injected scripts can't read it, with a short access-token lifetime and a refresh flow. `localStorage` is readable by any XSS payload, so a single bug leaks every session.

### Q: What is a Backend-for-Frontend, and why use it?
A thin API layer per client type that aggregates internal services and shapes responses per screen. It replaces many slow client round trips with parallel calls inside the data centre, and lets each frontend team evolve its API without breaking the others.

### Q: How would you build search-as-you-type without hammering the backend?
Debounce keystrokes (~250 ms), cancel in-flight requests when a newer one starts, cache results per prefix on the client, and have the backend serve prefixes from a precomputed index or cache. Popular prefixes can be cached at the CDN.

### Q: How do you make a web app work offline?
A Service Worker caches the app shell and recent data, IndexedDB stores user data, and mutations are queued locally with idempotency keys and replayed when connectivity returns (background sync), with a conflict-resolution rule on the server.

## Interview soundbites

- "Static assets never reach our servers: fingerprinted files in S3 behind the CDN, cached for a year."
- "A BFF turns ten client round trips into one, and the fan-out happens inside the data centre at 1 ms per hop."
- "Public pages are SSR/ISR for SEO and fast first paint; the logged-in app can be a client-rendered SPA."
- "Tokens live in HttpOnly cookies, so an XSS bug can't take sessions with it."

## Further reading

- web.dev: Core Web Vitals and rendering-on-the-web guides.
- Sam Newman, *Building Microservices*: the Backend-for-Frontend pattern.
- Related: [HTTP](/fundamentals/rest-and-http), [Real-time communication](/fundamentals/real-time-communication), [CDN](/fundamentals/cdn-and-object-storage), [Mobile clients](/fundamentals/mobile-clients).
