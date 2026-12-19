---
title: DNS — How Names Become Addresses
summary: Why DNS is a distributed, cached hierarchy, exactly what happens when a name is resolved, the record types you'll use, and how DNS shows up in system design — geo-routing, failover, CDNs, Kubernetes service discovery — and how it fails.
category: How Machines Talk
order: 11
---

## The problem before DNS

Machines route by IP address, but people remember names. In the early ARPANET the mapping lived in **one text file, `HOSTS.TXT`**, maintained by a single organisation (SRI-NIC). Every computer periodically downloaded the whole file.

That worked for a few hundred hosts and then broke down:

- **One owner:** every new host needed a request to SRI and a manual edit.
- **Everyone downloaded everything:** traffic grew with (hosts × hosts).
- **Name collisions:** there was one flat namespace for the whole network.
- **Always stale:** changes only spread when each machine re-downloaded the file.

In 1983 Paul Mockapetris designed the **Domain Name System** around three ideas that still explain everything about it:

1. **Hierarchy:** split the namespace into a tree (`api` . `app` . `com` . root).
2. **Delegation:** each part of the tree is run by whoever owns it. Verisign runs `.com`, you run `app.com`.
3. **Caching:** answers carry a **TTL**, so most lookups never leave your machine or your ISP.

## The cast of characters

| Role | What it does | Examples |
|---|---|---|
| **Stub resolver** | The tiny client in your OS. It asks one recursive resolver and waits. | `getaddrinfo()` in your OS / runtime |
| **Recursive resolver** | Does the legwork: walks the tree, caches every answer, returns the result | Your ISP's, Google `8.8.8.8`, Cloudflare `1.1.1.1`, AWS VPC resolver |
| **Root servers** | Know who runs each top-level domain | 13 named root identities (a–m), served by well over a thousand anycast instances |
| **TLD servers** | Know which name servers are authoritative for each domain under them | `.com`, `.in`, `.io` operators |
| **Authoritative server** | Holds the actual records for a domain. It is the source of truth. | Route 53, Cloudflare DNS, NS1 |

## Resolving `api.app.com`, step by step

```
Browser ─▶ OS stub ─▶ Recursive resolver (8.8.8.8)
                          │ 1. "api.app.com?"  ─▶ Root:   "ask .com at a.gtld-servers.net"
                          │ 2. "api.app.com?"  ─▶ .com:   "ask app.com at ns1.route53..."
                          │ 3. "api.app.com?"  ─▶ Route53:"A 13.35.20.9, TTL 60"
                          ▼
                   caches all three answers, returns 13.35.20.9
```

- The stub makes a **recursive** query ("give me the final answer"). The resolver makes **iterative** queries ("tell me who to ask next").
- **Caching happens at every level:** the browser, the OS, and the resolver. The resolver remembers the `.com` servers for days, so step 1 almost never happens. Steps 2 and 3 are also skipped while their TTLs are valid.
- **Negative answers are cached too.** A "no such name" response is cached for a while, so a typo'd hostname keeps failing even after you create the record.
- Transport: usually **UDP port 53**: one small question, one small answer, retry on loss. Large responses fall back to TCP. Modern clients can also use DNS over HTTPS or TLS (DoH/DoT) for privacy.

A cold lookup costs a few round trips (tens to hundreds of ms). A cached one costs nearly nothing. That's why browsers support `<link rel="dns-prefetch">`.

## Record types you'll actually use

| Record | Maps | Use it for |
|---|---|---|
| **A / AAAA** | name → IPv4 / IPv6 | Pointing a name at servers or load balancers |
| **CNAME** | name → another name | `www.app.com → app.cdn-provider.net`. Not allowed at the zone apex (`app.com` itself). |
| **ALIAS / ANAME** (provider-specific) | apex name → another name, resolved server-side | `app.com → my-alb-123.elb.amazonaws.com` (Route 53 "alias") |
| **NS** | zone → its name servers | Delegation: how `.com` points to *your* DNS provider |
| **MX** | domain → mail servers | Email delivery |
| **TXT** | name → arbitrary text | SPF/DKIM/DMARC for email, proving domain ownership |
| **SRV** | service → host + port | Service discovery (used in Kubernetes, SIP, XMPP) |
| **CAA** | domain → which CAs may issue certificates | Stops other certificate authorities issuing certs for you |

## TTL: the central trade-off

The TTL tells every cache how long it may reuse an answer.

| | Low TTL (30–60 s) | High TTL (hours–days) |
|---|---|---|
| Changes propagate | Quickly | Slowly |
| Query volume / cost | Higher | Lower |
| Lookup latency for users | More cache misses | Almost always cached |
| Resilience if DNS provider is down | Caches expire fast, so users break sooner | Cached answers keep working |

**Migration trick:** days before moving a service, lower the TTL from 1 day to 60 s. Wait for the old TTL to expire everywhere, switch the record, confirm, then raise the TTL again.

**Important caveat:** a DNS change only affects *new* lookups and *new* connections. An app with a connection pool keeps talking to the old IP until those connections close. This is why database failovers that flip a DNS name (like AWS RDS) need clients that reconnect, and why some runtimes (e.g. the JVM's own DNS cache) must be configured to honour TTLs.

## Where DNS shows up in system design

| Pattern | How it works | Watch out for |
|---|---|---|
| **Geo / latency-based routing** | The authoritative server answers with the IP of the nearest or fastest region, based on the resolver's location | It sees the *resolver's* location, not the user's (partly fixed by EDNS Client Subnet) |
| **Weighted routing** | 95% of answers → old stack, 5% → new | Coarse. Caching makes the split approximate. |
| **Health-checked failover** | The DNS provider probes your endpoints and stops returning unhealthy ones | Failover still waits for TTLs to expire, so think minutes, not seconds |
| **Round-robin DNS** | Return several A records, and clients pick one | No real load awareness. Clients cache and stick. Use a real load balancer behind it. |
| **CDN onboarding** | `CNAME www → yourapp.cdn.net`, and the CDN's DNS returns the best edge | The CDN now controls part of your resolution path |
| **Anycast** | The *same* IP is announced from many locations, and network routing (BGP) picks the closest | Handled at L3, not by DNS. Used by DNS providers and CDNs themselves. |
| **Service discovery in Kubernetes** | CoreDNS resolves `orders.default.svc.cluster.local` → the Service's virtual IP | Pods change constantly. Talk to Service names, not pod IPs. |

The rule: **DNS is for coarse, slow routing decisions** (which region, which provider). **Load balancers and health checks are for fast decisions** (which server, right now).

## When DNS fails

| Failure | What happens | Mitigation |
|---|---|---|
| **DNS provider outage / DDoS** | Nobody can resolve your name, so your site is "down" even though every server is healthy. The 2016 Dyn DDoS took many major sites offline this way. | Use two DNS providers (secondary DNS) and reasonable TTLs |
| **Your authoritative servers unreachable** | In Facebook's 2021 outage, a routing (BGP) change made their DNS servers unreachable, so every Facebook property disappeared | Keep DNS independent of the infrastructure it describes |
| **Stale caches** | Clients keep using an old IP long after a change | Lower TTL ahead of changes; reconnect on failover |
| **Cache poisoning / spoofing** | An attacker injects a fake answer into a resolver | DNSSEC signs records; DoH/DoT protect the last mile |
| **Resolver overload inside your cluster** | Every service call does a lookup → CoreDNS becomes a bottleneck | Cache in the client, use node-local DNS cache, reuse connections |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "DNS changes propagate." | Nothing is pushed. Old answers just expire from caches as their TTLs run out. |
| "Setting TTL to 0 gives instant failover." | Many resolvers and clients enforce minimums, and open connections ignore DNS entirely. |
| "DNS load balancing = load balancing." | It's random spreading with heavy caching, and no awareness of server load. |
| "DNS is always UDP." | It falls back to TCP for large answers and zone transfers, and DoH runs over HTTPS. |

## Interview questions

### Q: Walk me through how a domain name gets resolved.
The OS asks a recursive resolver. If the answer isn't cached, the resolver asks a root server which servers handle `.com`, asks those which servers are authoritative for `app.com`, then asks the authoritative server for the record. Every answer is cached for its TTL, so most lookups skip most steps.

### Q: Why can DNS-based failover be slow?
Resolvers and clients cache answers for the TTL, some enforce minimum TTLs, and applications with open connections or their own caches don't re-resolve at all. Use DNS for region-level routing and load-balancer health checks for fast failover.

### Q: CNAME vs A record, and why can't the apex be a CNAME?
An A record maps a name to an IP. A CNAME says "this name is an alias of another name". The apex must also hold NS and SOA records, and a CNAME can't coexist with other records, so providers offer ALIAS/ANAME records that resolve the target server-side.

### Q: How would you route Indian users to Mumbai and US users to Virginia?
Latency- or geo-based DNS: the authoritative server returns the nearest region's load balancer IP, with health checks so an unhealthy region is removed. Inside each region, a load balancer spreads traffic across servers.

### Q: You changed a DNS record an hour ago and some users still hit the old server. Why?
The old TTL was longer than an hour, or some resolvers and clients cache beyond the TTL, or those users have long-lived connections that were opened before the change. Lower TTLs ahead of planned changes and make clients reconnect.

### Q: How does DNS fit into Kubernetes?
CoreDNS runs in the cluster and resolves Service names (`orders.default.svc.cluster.local`) to a stable virtual IP, which kube-proxy load-balances across healthy pods. Pods come and go, but the name and virtual IP stay stable.

## Interview soundbites

- "DNS is cached everywhere, so it's great for coarse region routing and poor for fast failover. That's the load balancer's job."
- "Before the migration I'd drop the TTL to 60 seconds a day in advance."
- "DNS is a dependency too: two providers, and nothing in the DNS path should depend on the systems it describes."

## Further reading

- RFC 1034 / 1035: the original DNS concepts and specification.
- Kurose & Ross, *Computer Networking: A Top-Down Approach*: DNS section.
- Related: [Networking & OSI](/fundamentals/networking-osi), [CDN & object storage](/fundamentals/cdn-and-object-storage), [Kubernetes](/fundamentals/kubernetes-essentials).
