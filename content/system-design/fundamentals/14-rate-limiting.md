---
title: Rate Limiting
summary: Why every shared system needs limits, how token bucket, leaky bucket and window algorithms behave (with numbers), what to key limits on, where to enforce them, building an atomic distributed limiter on Redis, and how rate limiting differs from load shedding and DDoS protection.
category: Front Door & Traffic
order: 32
---

## The problem: shared capacity, selfish callers

Any service is shared. Without limits:

- **One buggy client** retrying in a tight loop can consume capacity meant for everyone (a retry storm).
- **One big customer** running a bulk export degrades the API for every other customer (the noisy-neighbour problem).
- **Attackers** brute-force passwords, scrape your catalogue, or trigger SMS sends that cost you money per message.
- **Expensive downstream calls** (maps APIs, LLMs, SMS, payment providers) are billed per call and have their own limits you must stay under.

**Rate limiting** caps how many requests a given caller may make in a given time, and rejects the excess **cheaply and early**, before it consumes real resources.

## Related but different

| Mechanism | Question it answers | Example |
|---|---|---|
| **Rate limit** | Is *this caller* going too fast? | 100 req/min per user |
| **Quota** | Has this caller used up their *allowance*? | 10,000 calls/month on the free plan |
| **Concurrency limit** | How many requests from this caller are *in flight right now*? | Max 5 parallel exports per tenant |
| **Load shedding** | Is the *server* overloaded, regardless of who is calling? | Reject low-priority traffic when CPU > 90% |
| **DDoS protection** | Is this a network-scale flood? | Absorbed at the CDN/edge, long before your app ([CDN](/fundamentals/cdn-and-object-storage)) |

You usually want several: per-caller rate limits for fairness *and* load shedding for self-protection.

## The algorithms, with numbers

### Token bucket

A bucket holds up to **B** tokens and refills at **R** tokens per second. Each request takes one token. No token → reject.

```
B = 10, R = 1/s
t=0   bucket=10  → burst of 10 requests all pass, bucket=0
t=0.5 bucket=0.5 → request rejected
t=3   bucket=3   → 3 more pass
Long-run average ≤ 1/s, but short bursts up to 10 are allowed.
```

- **Why it's the common default:** real clients are bursty (a page load fires 8 calls at once). Token bucket allows that burst while capping the average.
- Implementation needs only **two numbers per key**: tokens left and last refill time. Refill lazily when a request arrives: `tokens = min(B, tokens + (now − last) × R)`.

### Leaky bucket

Requests enter a queue that drains at a **fixed rate**. When the queue is full, new requests are dropped.

- Produces a perfectly **smooth output**, which is good for protecting a downstream that can only handle exactly N/s (e.g. a partner API).
- Adds queueing latency, and bursts get delayed rather than served.

### Fixed window counter

Count requests per calendar window (`12:00:00–12:00:59`). Reset at the boundary.

- Simplest: one counter per key per window (`INCR` + `EXPIRE`).
- **The boundary flaw:** limit 100/min. A client sends 100 at 12:00:59 and 100 at 12:01:00, so 200 requests pass in 2 seconds, double the intended rate.

### Sliding window log

Store the timestamp of every request and count those within the last 60 s.

- Exact. But memory grows with the limit (100k timestamps per key for a 100k/hour limit).

### Sliding window counter

Keep the fixed-window counts for the current and previous windows, and weight the previous one by how much of it still overlaps:

```
limit 100/min; previous minute had 80, current minute so far 30, we are 25% into it
estimate = 30 + 80 × (1 − 0.25) = 90  → allowed (90 < 100)
```

- Two counters per key, smooth across boundaries, accurate enough in practice.

| Algorithm | Allows bursts | Memory per key | Accuracy | Best for |
|---|---|---|---|---|
| **Token bucket** | Yes, up to B | 2 numbers | Good | Most APIs |
| **Leaky bucket** | No (queues) | Queue | Exact output rate | Protecting a fixed-capacity downstream |
| **Fixed window** | 2× at edges | 1 counter | Coarse | Simple quotas, daily/monthly caps |
| **Sliding log** | No | One entry per request | Exact | Low limits needing precision (login attempts) |
| **Sliding window counter** | Smoothed | 2 counters | Very good | High-volume APIs wanting smooth limits |

## What to key the limit on

| Key | Good for | Pitfall |
|---|---|---|
| **IP address** | Anonymous traffic, login pages | Thousands of users can share one IP (offices, mobile carriers' NAT), and attackers rotate IPs |
| **User ID** | Logged-in fairness | Doesn't stop unauthenticated abuse |
| **API key / tenant** | B2B APIs, pricing tiers | One tenant with many users needs a tenant limit *and* a per-user limit |
| **Endpoint + key** | Expensive operations | `POST /otp` deserves a much stricter limit than `GET /products` |
| **Device fingerprint / phone number** | OTP and signup abuse | Privacy concerns, and it can be spoofed |

Real systems **layer** limits: a coarse IP limit at the edge, per-key limits at the gateway, and per-operation limits in the service ("5 OTPs per phone number per hour").

## Where to enforce

```
Client (backoff, be polite) ─▶ CDN/WAF (IP floods, bots) ─▶ API gateway (per key/user, plan tiers)
                                                              ─▶ Service (per operation, per tenant business rules)
```

- **Edge and gateway:** the cheapest place to reject: no app thread or DB connection is used. See [gateways](/fundamentals/proxies-gateways-and-ingress).
- **Service:** where the business meaning is ("a rider can request at most 5 rides a minute").
- **Client-side:** good manners (backoff, honouring `Retry-After`), but never trusted.

## A distributed rate limiter on Redis

With 20 gateway instances, each keeping its own counter, a user could get 20× their limit. They need a **shared counter**, and Redis is the usual choice because it's fast, in memory and single-threaded per shard, so operations on one key are naturally serialised.

**Atomicity is the subtle part.** "Read the count, check it, then increment" across two round trips lets two gateways both read 99 and both allow a request. Do the whole check in **one atomic step**:

```lua
-- token bucket in one Redis call (EVALSHA); KEYS[1] = "rl:user_42"
local capacity, rate, now, ttl = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3]), tonumber(ARGV[4])
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(b[1]) or capacity
local elapsed = now - (tonumber(b[2]) or now)
tokens = math.min(capacity, tokens + elapsed * rate)
local allowed = tokens >= 1
if allowed then tokens = tokens - 1 end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('EXPIRE', KEYS[1], ttl)
return allowed and 1 or 0
```

(For a fixed window, `INCR` followed by `EXPIRE` is two commands, so if the process dies in between, the key never expires. Wrap both in a script, or set the expiry when the key is created.)

Design considerations:

| Concern | Approach |
|---|---|
| **Latency** | One Redis round trip, ~0.5 ms in-region. Fine for most APIs. |
| **Extreme QPS** | Local in-memory buckets that sync with Redis periodically. Accept slight over-admission in exchange for no network call per request. |
| **Hot keys** | One huge tenant hammers one Redis shard. Split the key into sub-buckets or give big tenants local limiters. |
| **Clock** | Use the Redis server's time (`TIME`) rather than each gateway's clock, to avoid skew. |
| **Redis down** | **Fail open** for normal endpoints (availability matters more than perfect limits). **Fail closed** for abuse-prone, costly ones (OTP/SMS, signup). |
| **Multi-region** | Separate limits per region (simple, slightly generous) or async-shared counters. Globally exact limits cost a cross-region round trip per request. |

## Telling the client

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
RateLimit-Limit: 100
RateLimit-Remaining: 0
RateLimit-Reset: 12
```

- **429** for per-caller limits. **503** (also with `Retry-After`) when it's the server shedding load.
- Well-behaved clients back off with **exponential backoff plus jitter**. Without jitter, every rejected client retries at the same moment and creates a new spike.

## Adaptive limits and load shedding

Fixed limits don't know whether the server is healthy. Production systems add:

- **Concurrency limits** that adapt to latency: when response times rise, lower the number of in-flight requests allowed (the idea behind Netflix's adaptive concurrency limiters, based on Little's law).
- **Priority-based shedding:** under stress, drop background sync and analytics before checkout and login.
- **Per-dependency budgets:** stay under the SMS provider's own limit, or you get rate-limited by them, which is worse.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Rate limiting protects us from DDoS." | Network-scale floods must be absorbed at the CDN/edge. App-level limits are about fairness and abuse. |
| "Limit by IP and we're done." | Carrier NAT puts thousands of real users behind one IP, and attackers rotate IPs. Layer the keys. |
| "INCR then EXPIRE is atomic." | They're two commands. Use a Lua script or set the TTL on creation. |
| "Per-instance limits are good enough." | N instances means N× the limit, and load-balancer skew makes it unpredictable. |
| "429 means the server is overloaded." | 429 means *you* exceeded *your* limit. Server overload is 503. |

## Interview questions

### Q: Token bucket or sliding window?
Token bucket when you want to allow short bursts with a steady average, which is most APIs, since real clients are bursty. Sliding-window counters when you want a smooth cap without boundary spikes. Sliding logs only for small limits where exactness matters, like login attempts.

### Q: Why does a fixed window allow double the limit?
A client can spend the full limit at the very end of one window and again at the start of the next, so twice the limit passes within a couple of seconds. Sliding windows or token buckets fix that.

### Q: Design a rate limiter for an API with 20 gateway instances.
Token bucket per API key, with state in Redis, updated by one atomic Lua script per request and keyed `rl:{key}`, sharded across a Redis cluster. Return 429 with `Retry-After` and rate-limit headers. Fail open if Redis is unavailable, except on costly endpoints. For very hot keys, add local pre-aggregation.

### Q: What would you key the limit on for a login endpoint?
Several keys at once: per IP (with a generous limit, because of shared NAT), per username (to stop password guessing on one account even from many IPs), and a global anomaly limit. Add CAPTCHA or progressive delays after failures rather than hard lockouts that attackers can abuse to lock real users out.

### Q: Redis is down. Do you allow or block requests?
Usually fail open for normal endpoints, since availability matters more than perfect fairness, and the edge still has coarse limits. Fail closed for expensive or abuse-prone endpoints like OTP/SMS, where an unlimited burst costs real money.

### Q: What's the difference between rate limiting and load shedding?
Rate limiting enforces per-caller fairness regardless of server health. Load shedding protects the server when it's overloaded, regardless of who is calling, dropping the lowest-priority work first. Production systems use both.

## Interview soundbites

- "Token bucket per API key at the gateway, state in Redis behind one atomic Lua script."
- "OTP gets its own strict limit per phone number and fails closed: every message costs money."
- "We key on user, tenant and IP together. Carrier NAT makes IP alone both too strict and too weak."
- "429 means you're over your limit; 503 means we're shedding load. Both carry Retry-After, and clients back off with jitter."

## Further reading

- Stripe engineering blog: *Scaling your API with rate limiters*.
- Cloudflare blog: *How we built rate limiting capable of scaling to millions of domains* (sliding window counters).
- IETF draft: *RateLimit header fields for HTTP*.
- Related: [Proxy, LB, gateway & Ingress](/fundamentals/proxies-gateways-and-ingress), [Caching](/fundamentals/caching), [Reliability](/fundamentals/reliability-and-observability), [Security in system design](/fundamentals/security-in-system-design).
