---
title: Networking Essentials & the OSI Model
summary: Why networks are built in layers, what each layer adds and can see, where every system design component (switch, router, firewall, load balancer, gateway, CDN, Kubernetes) sits, and how TCP, UDP and IP actually move your bytes.
category: How Machines Talk
order: 10
---

## The problem before layers

In the 1970s every computer vendor had its own networking stack: IBM had SNA, Digital had DECnet. An IBM machine couldn't talk to a DEC machine, and changing the cable type meant rewriting the software. Everything was coupled to everything else.

The fix was the same one you use in software: **separation of concerns.** Split "send data to another computer" into layers. Each layer solves exactly one problem, relies only on the layer below, and offers a simple service to the layer above. Then you can swap Wi-Fi for Ethernet without touching HTTP, or HTTP for gRPC without touching the cables.

Two layer models came out of that era:

- **OSI** (ISO, 1984): a 7-layer *reference model*. It is the vocabulary everyone uses ("an L7 load balancer").
- **TCP/IP** (ARPANET, 1970s–80s): a 4-layer *implementation*. It is what actually runs the internet.

The OSI protocols themselves lost, but the OSI layer numbers stuck as the common language.

## The layers, one problem each

| # | Layer | Problem it solves | Unit of data | Address used | Lives here |
|---|---|---|---|---|---|
| 7 | **Application** | What do these bytes *mean*? | Message | URL, hostname | HTTP, gRPC, DNS, SMTP, WebSocket |
| 6 | Presentation | Encoding, compression, encryption | — | — | TLS, JSON, Protobuf (in TCP/IP these fold into L7) |
| 5 | Session | Opening/closing a conversation | — | — | Mostly folded into L4/L7 |
| 4 | **Transport** | Which *process* gets the data, and does it arrive reliably and in order? | Segment (TCP) / datagram (UDP) | **Port** | TCP, UDP, QUIC |
| 3 | **Network** | How does a packet get across *many* networks to the right machine? | Packet | **IP address** | IP, ICMP, routing |
| 2 | Data link | How does a frame get to the *next device* on the same local link? | Frame | **MAC address** | Ethernet, Wi-Fi, ARP |
| 1 | Physical | How are 0s and 1s sent as signals? | Bits | — | Fibre, copper, radio |

The TCP/IP model merges these into 4: **Link** (L1–2) → **Internet** (L3) → **Transport** (L4) → **Application** (L5–7).

The three addresses answer three different questions:

- **MAC**: which device on *this* wire? It changes at every hop.
- **IP**: which machine on *the internet*? It stays the same end to end (except through NAT).
- **Port**: which *process* on that machine? 443 is the web server, 5432 is Postgres.

## Encapsulation: what actually goes on the wire

When your browser sends `GET /feed`, each layer wraps the data from the layer above with its own header, like envelopes inside envelopes:

```
L7  [ GET /feed HTTP/1.1 Host: api.app.com ... ]                     ← your request
L4  [ TCP: src port 52311 → dst port 443, seq=1001 ][ L7 data ]      ← which process, ordering
L3  [ IP: src 192.168.1.7 → dst 13.35.20.9, TTL=64 ][ L4 ... ]       ← which machine
L2  [ Eth: src MAC aa:.. → dst MAC of your router ][ L3 ... ][ CRC ] ← next hop only
L1  101100101010...                                                  ← signal
```

```widget
osi
```

On the way across the internet, each **router** strips the L2 frame, reads the L3 destination IP, decrements TTL, chooses the next hop, and wraps the packet in a *new* L2 frame. The IP header survives the whole journey. The MAC header is rebuilt at every hop. At the destination, each layer peels off its header and passes the rest upwards.

**This is the key idea for system design:** a device can only make decisions based on the headers of the layers it actually reads. A router reads up to L3, so it can route by IP but has no idea what URL you asked for. An L4 load balancer reads up to L4, so it sees IP and port, but the URL sits inside L7, and with TLS it is encrypted anyway. To route by `/api/payments`, a component must work at **L7 and terminate TLS**.

## Where every component sits

| Component | Layer | What it can see → what it can do |
|---|---|---|
| **Switch** | L2 | MAC addresses → forwards frames inside one local network |
| **Router** | L3 | IP addresses → moves packets between networks (your VPC route tables live here) |
| **Firewall / AWS security group / NACL** | L3–L4 | IP + port + protocol → allow or deny ("only the LB may reach port 8080") |
| **NAT gateway** | L3–L4 | Rewrites private IP:port to a public one so private servers can reach the internet |
| **VPN / IPsec / WireGuard** | L3 | Encrypts whole IP packets between networks |
| **L4 load balancer** (AWS NLB, LVS, Kubernetes `Service` via kube-proxy) | L4 | IP + port → spreads TCP/UDP connections. Very fast, but can't see URLs, headers or cookies. |
| **TLS termination** | between L4 and L7 | Decrypts, so everything after it can see L7 |
| **L7 load balancer / reverse proxy** (AWS ALB, Nginx, Envoy, HAProxy) | L7 | Full HTTP → route by path/host/header, retries, sticky cookies, compression |
| **API gateway** | L7 | HTTP + identity → auth, rate limiting per key, request transformation, API versioning |
| **Kubernetes Ingress** | L7 | HTTP host/path rules → routes outside traffic to Services in the cluster |
| **Service mesh sidecar** (Envoy in Istio/Linkerd) | L4 + L7 | mTLS between services, retries, timeouts, metrics per call |
| **CDN edge** | L7 (reached via L3 anycast) | Full HTTP → caches responses close to users |
| **DNS** | L7 (usually over UDP) | Names → turns `api.app.com` into an IP before any connection starts |
| **WebRTC** | L7 over UDP | Peer-to-peer media; needs extra help to get through NAT (see [real-time communication](/fundamentals/real-time-communication)) |

The general rule: **the higher the layer, the smarter the decision and the higher the cost per request.** L4 balancing just forwards packets. L7 balancing must parse HTTP and often decrypt TLS. That's why a common edge is **L4 (NLB) → L7 (Envoy / ALB / Ingress) → services**: the L4 tier is cheap and absorbs volume, and the L7 tier makes the smart routing decisions.

## Layer 3: IP, and why NAT exists

IP gives every machine an address and routes packets **best-effort**: packets can be lost, duplicated, reordered or corrupted, and IP doesn't care. Each router just forwards the packet towards the destination.

- **IPv4** has about 4.3 billion addresses, which ran out years ago. Two workarounds shape modern networks:
  - **Private ranges** (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) are reused inside every home, office and VPC.
  - **NAT** rewrites private addresses to one shared public address on the way out. This is why your laptop is `192.168.1.7` at home but the internet sees your router's IP.
- **The NAT side-effect:** a machine behind NAT can open connections *out*, but nobody can connect *in* to it unless it spoke first. That's fine for client → server, but it's the core problem for peer-to-peer (video calls, WebRTC).
- **CIDR** (`10.0.1.0/24` = 256 addresses) is how you carve a VPC into subnets: public subnets for load balancers, private subnets for app servers and databases.

## Layer 4: TCP — reliability built on an unreliable network

IP may lose or reorder packets, but an HTTP response must arrive complete and in order. TCP builds that guarantee on top of IP.

### The three-way handshake (and why it costs a round trip)

```
Client                          Server
  │ ── SYN (seq=x) ───────────────▶ │   "I want to talk, my numbers start at x"
  │ ◀── SYN-ACK (seq=y, ack=x+1) ── │   "OK, mine start at y, I got yours"
  │ ── ACK (ack=y+1) + data ──────▶ │   "Got yours", and now the request can go
```

Why three messages? **Both sides must pick a starting sequence number and confirm the other side received it.** Two messages would confirm only one direction. The cost is **one full round trip before any data is sent**. From Mumbai to a US-East server that is ~200 ms, before TLS adds its own round trip. This is the physics behind CDNs, edge TLS termination and connection reuse.

### How reliability works

1. Every byte has a **sequence number**.
2. The receiver sends **ACKs** ("I have everything up to byte 5000").
3. If no ACK arrives within the timeout, or duplicate ACKs show a gap, the sender **retransmits**.
4. The receiver **reorders** segments by sequence number and hands the application a clean, ordered byte stream.

### Flow control and congestion control

- **Flow control** (receive window): the receiver says "I have buffer for 64 KB more", so a fast sender doesn't overwhelm a slow receiver.
- **Congestion control:** the sender doesn't know the network's capacity, so it probes. A new connection starts with a small window (typically ~10 segments, ≈14 KB) and **doubles it every round trip** (slow start), then backs off when packets are lost.

The consequence for design: **a brand-new TCP connection is slow** — a handshake plus several round trips before it reaches full speed. That's why keep-alive, connection pooling (DB pools, HTTP clients) and HTTP/2's single multiplexed connection matter so much.

### Head-of-line blocking

TCP delivers a single *ordered* stream. If segment 3 is lost, segments 4–10 sit in the receiver's buffer until segment 3 is retransmitted, even if they belong to completely unrelated requests. HTTP/2 multiplexes many requests over one TCP connection, so a single lost packet stalls all of them. That's the main motivation for **QUIC/HTTP/3** (see [HTTP](/fundamentals/rest-and-http)).

### Closing connections and TIME_WAIT

The side that closes first keeps the socket in `TIME_WAIT` for up to 60 s on Linux, so delayed packets from the old connection can't be mistaken for a new one. A proxy that opens many short-lived connections to the same backend can run out of **ephemeral ports** (~28k by default on Linux). The fix is the same as before: **reuse connections**.

### Ports and the "65,535 connections" myth

A TCP connection is identified by the **4-tuple** (client IP, client port, server IP, server port). A server listening on 443 isn't limited to 65,535 connections, because each client brings a different IP:port pair. A single well-tuned server can hold millions of idle connections. Memory and file-descriptor limits run out first.

## Layer 4: UDP — when you don't want TCP's help

UDP is IP plus ports and a checksum: an 8-byte header, no handshake, no ACKs, no ordering, no congestion control. You'd want that when:

| Reason | Example |
|---|---|
| **Late data is useless**, so retransmitting it is wasted effort | Voice/video frames, game state: a 300 ms old frame is worthless |
| **Tiny request/response** where a handshake would double the cost | DNS: one small question, one small answer; just retry on loss |
| **You want to build your own reliability** in user space, without waiting for OS kernels to be upgraded | QUIC (HTTP/3) is built on UDP for this reason |
| Broadcast/multicast | Service discovery on a LAN |

| | TCP | UDP |
|---|---|---|
| Setup | 1 RTT handshake | None |
| Delivery | Reliable, ordered byte stream | Best effort, may drop/reorder/duplicate |
| Congestion control | Built in | App's responsibility |
| Header | 20+ bytes | 8 bytes |
| Head-of-line blocking | Yes | No |
| Use for | APIs, DB connections, file transfer, WebSockets | Media, gaming, DNS, QUIC |

## Putting it together: what happens when you type a URL

1. **DNS:** browser cache → OS cache → recursive resolver → root → `.com` TLD → the domain's authoritative server → IP (often a CDN's anycast IP). See [DNS](/fundamentals/dns).
2. **TCP handshake** with that IP on port 443: 1 RTT.
3. **TLS handshake:** certificate check and key agreement, 1 RTT with TLS 1.3. See [TLS & HTTPS](/fundamentals/tls-and-https).
4. **HTTP request** goes to the CDN edge. On a cache hit it returns immediately. Otherwise the edge forwards it to the origin.
5. At the origin: **L4 LB → L7 LB / API gateway** (TLS terminated, route by path) → **service** → cache / database.
6. **Response** travels back. The browser parses the HTML, finds CSS/JS/images, and repeats steps 1–4 for other hosts (reusing connections where it can), then renders the page.

With HTTP/3 (QUIC), steps 2 and 3 merge into a single round trip.

## Latency you should know

| Path | Round-trip time |
|---|---|
| Same data centre / AZ | ~0.5 ms |
| Between AZs in a region | ~1–2 ms |
| Same continent | ~20–50 ms |
| Mumbai ↔ US East | ~200 ms |
| Light in fibre | ~200 km per ms one way |

You can't beat the speed of light. The only fixes are **fewer round trips** (connection reuse, TLS 1.3, QUIC) and **shorter distance** (CDN, edge, multi-region).

## Common misconceptions

| Misconception | Reality |
|---|---|
| "OSI is how the internet works." | TCP/IP is. OSI is the vocabulary, used for layer numbers. |
| "An L4 load balancer can route `/api` and `/static` differently." | It can't see the path. Path routing needs L7 (and TLS termination). |
| "UDP is faster than TCP." | UDP has less overhead and no handshake, but it is faster only because it does less. If you need reliability, you rebuild it yourself (as QUIC does). |
| "A server can only handle 65,535 connections." | Connections are unique by the 4-tuple. Memory and file descriptors are the real limits. |
| "MAC addresses identify you on the internet." | MACs never leave the local link. They're rewritten at every router hop. |

## Interview questions

### Q: Why is networking split into layers at all?
So each layer solves one problem and can change independently. Ethernet can become Wi-Fi without changing TCP, and HTTP/1.1 can become HTTP/2 without changing IP. It's the same reason we separate concerns in code.

### Q: Where does a load balancer sit in the OSI model, and why does it matter?
An L4 load balancer works on IP and port, so it can only spread connections. An L7 load balancer parses HTTP after terminating TLS, so it can route by path, header or cookie, retry, and do canary releases. What a component can do is bounded by the highest layer it reads.

### Q: Walk me through what happens when you type a URL.
DNS resolves the name (cached at several levels), TCP does a 1-RTT handshake, TLS 1.3 adds another round trip to verify the certificate and agree on keys, then the HTTP request hits a CDN edge or goes through L4/L7 load balancers to an app server, which reads a cache or database. The browser renders the HTML and fetches other assets, reusing connections where possible.

### Q: Why does TCP need a three-way handshake?
Each side picks an initial sequence number, and each side must confirm the other received it. SYN carries the client's number, SYN-ACK confirms it and carries the server's, ACK confirms the server's. It costs one round trip before data can flow, which is why connection reuse matters.

### Q: What is head-of-line blocking, and how did HTTP/3 fix it?
TCP delivers one ordered stream, so a lost packet stalls everything behind it, including unrelated HTTP/2 streams on the same connection. HTTP/3 runs on QUIC over UDP, which orders each stream independently, so a loss only stalls the stream it belongs to.

### Q: Why can't a server behind NAT accept incoming connections, and why does that matter?
NAT only creates a mapping when the inside machine sends something out. Unsolicited packets from outside have no mapping, so they're dropped. That's fine for client-server, but peer-to-peer apps like video calls need STUN/TURN to get through.

### Q: When would you choose UDP over TCP?
When late data is worthless (live audio/video, games), when the exchange is so small that a handshake would dominate (DNS), or when you want to build your own reliability and congestion control in user space (QUIC). Everything else uses TCP.

## Interview soundbites

- "A component can only decide on what it can see. Path-based routing means L7, which means terminating TLS there."
- "A fresh TCP + TLS connection to another continent costs ~400 ms before the first byte, so we reuse connections and terminate TLS at the edge."
- "IP is best-effort; TCP turns it into a reliable ordered stream, and pays for that with handshakes and head-of-line blocking."
- "We put an L4 tier in front for raw volume and an L7 tier behind it for smart routing."

## Further reading

- Kurose & Ross, *Computer Networking: A Top-Down Approach*: chapters on the transport and network layers.
- Ilya Grigorik, *High Performance Browser Networking* (free online): TCP, TLS and HTTP from a latency point of view.
- Related: [Scaling & load balancing](/fundamentals/scaling-and-load-balancing), [DNS](/fundamentals/dns), [TLS & HTTPS](/fundamentals/tls-and-https), [HTTP](/fundamentals/rest-and-http), [Real-time communication](/fundamentals/real-time-communication).
