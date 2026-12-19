---
title: CDN & Object Storage
summary: Why the speed of light makes CDNs necessary, how a request finds the nearest edge, tiered caching and request collapsing, cache keys and invalidation, what modern edges do beyond caching, and why blobs belong in object storage with pre-signed uploads.
category: Clients & Edge
order: 23
---

## The problem: distance and one origin

Your servers are in one region, say Mumbai. A user in São Paulo is ~15,000 km away. Light in fibre covers ~200 km per ms, so one round trip is **at least ~150 ms**, and in practice more. A fresh HTTPS page load needs a TCP handshake, a TLS handshake and the request itself, plus more round trips for CSS, JS and images. **That's a second or more before anything useful appears, and no code optimisation can fix it.** See [networking](/fundamentals/networking-osi).

The second problem is **load**. A viral image fetched 10 million times means 10 million requests and terabytes of egress from your origin.

The idea behind CDNs (Akamai, 1998, born from exactly this "World Wide Wait" problem): **put copies of content in hundreds of locations close to users**, so most requests are answered nearby and never reach the origin.

## How a request reaches the nearest edge

A CDN runs many **PoPs (points of presence)**: racks of cache servers in cities worldwide. Two ways to steer a user to a nearby one:

| Method | How it works |
|---|---|
| **DNS-based** | `www.app.com` is a CNAME to `app.cdn.net`. The CDN's DNS sees which resolver is asking and returns the IP of a nearby, healthy PoP. See [DNS](/fundamentals/dns). |
| **Anycast** | Every PoP announces the **same IP address**, and internet routing (BGP) delivers packets to the topologically closest one. Failover is automatic: a dead PoP stops announcing. |

Then:

```
User ─▶ Edge PoP (São Paulo)  hit? ─▶ respond in ~10–20 ms
              │ miss
              ▼
        Regional tier / origin shield (e.g. one PoP per continent)  hit? ─▶ respond
              │ miss
              ▼
        Origin (your LB / S3 bucket in Mumbai)
```

- **Tiered caching / origin shield:** without it, 300 edges each miss once, which is 300 origin requests for the same file. With a shield, edges ask the shield, and only the shield asks the origin, so it's **1 origin request**.
- **Request collapsing:** if 5,000 users ask an edge for the same uncached file in the same second, the edge sends **one** request to the origin and serves everyone from that response. This protects you from stampedes (the same idea as cache-stampede protection in [caching](/fundamentals/caching)).
- **TLS terminates at the edge,** so the expensive handshakes happen 20 ms away instead of 150 ms away. The edge keeps warm, reused connections to the origin. This makes even **uncacheable** API calls faster through a CDN ("dynamic acceleration").

## What a CDN does besides caching

| Capability | Why it matters |
|---|---|
| **TLS termination near users** | Fewer long round trips ([TLS](/fundamentals/tls-and-https)) |
| **DDoS absorption** | Attack traffic is spread across the CDN's huge global capacity instead of hitting your origin |
| **WAF and bot management** | Block SQL injection, credential stuffing and scrapers at the edge |
| **Image optimisation** | Resize and convert to WebP/AVIF per device: `?w=360&dpr=3` |
| **Edge compute** (Cloudflare Workers, Lambda@Edge, Fastly Compute) | Run small functions at the PoP: redirects, A/B bucketing, auth checks, personalisation |
| **Video delivery** | Serve HLS/DASH segments at the scale of millions of concurrent viewers |

## Cache keys, TTLs and hit ratio

The **cache key** decides whether two requests share a cached copy. By default it's roughly the host plus URL plus query string.

The **cache hit ratio** is the whole game: 95% vs 99% sounds small, but it means **5× fewer origin requests**. Things that quietly destroy the hit ratio:

| Hit-ratio killer | Fix |
|---|---|
| Tracking params (`?utm_source=...`) creating unique URLs | Strip or ignore them in the cache key |
| `Vary: Cookie` or caching on cookies | Never vary on cookies for public content |
| Random query ordering (`?a=1&b=2` vs `?b=2&a=1`) | Normalise the query string |
| Short TTLs on content that rarely changes | Version the URL and cache for a long time |

**TTLs and freshness** (the [HTTP caching](/fundamentals/rest-and-http) headers apply here):

- **Fingerprinted assets** (`app.3f9a1c.js`): `Cache-Control: public, max-age=31536000, immutable`. A change creates a new URL, so there's never anything to invalidate.
- **HTML and API responses:** short `s-maxage` (seconds to minutes).
- **`stale-while-revalidate`:** serve the slightly stale copy instantly and refresh it in the background, so users never wait on a revalidation.
- **`stale-if-error`:** if the origin is down, keep serving the last good copy. A CDN can turn an origin outage into stale-but-working pages.

## Invalidation

| Method | How | Good for |
|---|---|---|
| **Versioned URLs** | New content = new URL | Static assets. Always prefer this. |
| **Purge by URL** | API call removes a URL from all PoPs | Rare corrections |
| **Purge by tag (surrogate keys)** | Responses are tagged (`product-123`); purge every page with that tag at once | E-commerce: a price change purges the product page, category pages and search pages together |
| **Short TTL** | Let it expire | Content where a few seconds of staleness is fine |

Be careful with big purges: purging everything at once sends the full load to the origin (a self-inflicted stampede). Purge narrowly, and keep the shield and request collapsing enabled.

## Push vs pull CDN

| | Pull CDN | Push CDN |
|---|---|---|
| How | Edge fetches from origin on the first miss | You upload content to the CDN ahead of time |
| Pros | Zero management, only caches what's requested | No first-request miss, full control over what's there |
| Cons | First request per edge is slow; origin must handle misses | You manage uploads and expiry |
| Use | Most websites, APIs, images | Large, predictable releases (game patches, a film premiere) |

## Private and personalised content

- **Don't cache personalised responses publicly.** The classic incident is a CDN caching a response with one user's data (or a `Set-Cookie` header) and serving it to everyone. Mark personal responses `Cache-Control: private` or `no-store`.
- **Paid or private files** (course videos, invoices): use **signed URLs or signed cookies** with a short expiry. The edge verifies the signature without calling your origin.
- **Split the page:** cache the shared shell at the edge and fetch the personalised parts separately.

## Video specifics

Video is encoded at several bitrates (240p → 4K) and cut into **2–6 second segments** (HLS/DASH). The player downloads a manifest, then segments, switching bitrate based on measured bandwidth (**adaptive bitrate**). Popular titles stay hot at the edges, and long-tail titles come from regional tiers or the origin. Some streaming companies place their own cache servers inside ISPs' networks to keep the heaviest traffic off the internet backbone.

## Object storage: where the files actually live

### The problem it solves

Images, videos, PDFs, backups and logs don't belong in your database (they bloat it and backups crawl) or on an app server's disk (lost when the instance dies, invisible to other instances). Object storage (S3, GCS, Azure Blob) is built for exactly this.

| | Block storage (EBS) | File storage (EFS, NFS) | **Object storage (S3)** |
|---|---|---|---|
| Model | Raw disk attached to one machine | Shared folder hierarchy | Flat key → blob + metadata, accessed over HTTP |
| Access | One instance, OS filesystem | Many instances, POSIX | Any client with permission, via API/URL |
| Latency | Sub-ms | ms | Tens of ms |
| Scale | TBs per volume | Large | Effectively unlimited |
| Good for | Database disks, boot volumes | Shared legacy filesystems | Media, backups, static sites, data lakes |
| Not for | Sharing between machines | Very high scale cheaply | Frequent small in-place updates, transactions |

How it achieves ~11 nines of durability: each object is stored redundantly across several devices and availability zones (replication or erasure coding), with continuous integrity checks. S3 provides **strong read-after-write consistency** (since 2020): after a successful write, reads return the new object.

### Patterns

**Pre-signed upload:** the client asks your API for a short-lived signed URL, uploads **directly** to object storage (your servers carry no file bytes), and a storage event triggers processing: thumbnails, transcoding, virus scan. The database stores only metadata and the object key.

```
Client ─POST /uploads─▶ API ─(signs URL, 10 min expiry)─▶ Client
Client ─PUT bytes──────────────────────────────────────▶ S3 ─event─▶ processing workers ─▶ DB metadata
Viewer ─GET─▶ CDN ─(miss)─▶ S3 (private bucket; only the CDN may read it)
```

- **Multipart upload** for large files: upload parts in parallel and retry only the failed part. Mobile networks need this.
- **Lifecycle rules:** move old objects to infrequent-access and then archive tiers automatically. That's a big cost saving for logs and old media.
- **Keep the bucket private, with the CDN in front:** users only reach files through the CDN (origin access control), which gives caching, signed URLs, and one place to audit.

## Failure modes

| Failure | Mitigation |
|---|---|
| CDN provider outage (e.g. Fastly's global outage in June 2021) | Multi-CDN with DNS-level switching for critical properties |
| Personalised data cached and shown to other users | `private`/`no-store` on personal responses; never cache responses with `Set-Cookie` |
| Mass purge stampedes the origin | Purge by tag, origin shield, request collapsing |
| Origin down | `stale-if-error` keeps serving cached copies |
| Runaway egress bill from hotlinking or scraping | Signed URLs, referrer rules, bot management |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "A CDN only helps static files." | TLS termination near users and warm edge-to-origin connections speed up uncacheable API calls too. |
| "Purge the whole cache when something changes." | A mass purge sends all traffic to the origin at once. Use versioned URLs and tag-based purges. |
| "Object storage is a slow database for files." | It's built for durable blobs at any scale, with no transactions or in-place edits. Keep metadata in a database. |
| "Caching at the edge is always safe." | Personalised responses or a cached `Set-Cookie` can leak one user's data to everyone. Mark them private or no-store. |
| "S3 is eventually consistent." | Since 2020 S3 gives strong read-after-write consistency for all operations. |

## Interview questions

### Q: Why does a CDN make things faster, even for content that can't be cached?
Physics: the edge is a few ms away while the origin may be 150 ms away. TCP and TLS handshakes complete at the edge, and the edge forwards over pre-warmed, reused connections to the origin, so the user pays the long round trip once instead of three or more times.

### Q: How does a user get routed to the nearest PoP?
Either DNS returns a nearby PoP's IP based on the resolver's location, or anycast announces one IP from every PoP and internet routing delivers to the closest. Anycast also fails over automatically when a PoP stops announcing.

### Q: How do you invalidate a CDN cache when a file changes?
Avoid needing to: use content-hashed filenames so a change produces a new URL, and cache old URLs forever. For HTML and data, use short TTLs with stale-while-revalidate, and tag-based purges for targeted updates.

### Q: How do users upload large videos without going through your servers?
The API issues a short-lived pre-signed URL. The client uploads directly to object storage, using multipart for large files. A storage event triggers processing, and the database stores only metadata.

### Q: How do you serve private content through a CDN?
Signed URLs or signed cookies with a short expiry, verified at the edge without an origin call. Content that's personal to each request isn't cached publicly at all.

### Q: Why not store images in the database?
They bloat the database, slow down backups and replication, and waste expensive storage and memory on data that never gets queried. Object storage is cheaper, effectively unlimited, and serves straight to a CDN. The DB keeps only the key and metadata.

### Q: What is an origin shield, and why use it?
A designated mid-tier cache in front of the origin. Edge misses go to the shield instead of the origin, so a popular new file causes one origin fetch instead of one per PoP. Combined with request collapsing, it protects the origin from stampedes.

## Interview soundbites

- "You can't optimise away the speed of light. The CDN moves the handshakes and the bytes 20 ms from the user."
- "Static assets are fingerprinted and cached for a year, so we never invalidate them; product pages use tag-based purges."
- "Media goes to S3 via pre-signed URLs; the DB stores only keys and metadata."
- "stale-if-error means an origin outage shows slightly old pages instead of errors."
- "Personalised responses are private or no-store. Caching one user's page for everyone is a classic incident."

## Further reading

- Ilya Grigorik, *High Performance Browser Networking*: latency and the browser.
- AWS S3 and CloudFront documentation: consistency model, pre-signed URLs, origin access control.
- Related: [DNS](/fundamentals/dns), [TLS & HTTPS](/fundamentals/tls-and-https), [Caching](/fundamentals/caching), [Web clients](/fundamentals/web-clients).
