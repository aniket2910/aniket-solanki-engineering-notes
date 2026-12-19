---
title: Real-Time Communication — Polling, SSE, WebSockets & WebRTC
summary: Why HTTP can't push and the four ways around it, how each one works on the wire, how to scale millions of persistent connections, and how WebRTC gets audio and video between two browsers behind NATs — signalling, STUN, TURN, and SFUs for group calls.
category: How Machines Talk
order: 14
---

## The problem: HTTP can't push

[HTTP](/fundamentals/rest-and-http) is request–response: **the client always speaks first.** The server can't say "you have a new message" unless the client asks. That was fine for documents, but chat, live scores, notifications, collaborative editing and video calls all need the *server* (or another user) to start the conversation.

The web's answers came in this order, each fixing the last one's cost:

| Era | Technique | Idea |
|---|---|---|
| Early 2000s | **Short polling** | Keep asking |
| Mid 2000s (Gmail, Facebook chat) | **Long polling** ("Comet") | Ask, and let the server hold the answer until there is one |
| HTML5 | **Server-Sent Events** | One response that never ends |
| 2011 (RFC 6455) | **WebSocket** | Turn the HTTP connection into a two-way pipe |
| 2011 onwards | **WebRTC** | Skip the server: send media directly between peers over UDP |

## How each technique works

### Short polling

```
client: GET /messages?since=42   → 200 []   (nothing new)
        ...5 s later...
client: GET /messages?since=42   → 200 [43]
```

Simple, and it works through every proxy. But the cost is real: **1M online users polling every 5 s = 200,000 requests/s**, almost all of them returning nothing. Latency is up to the polling interval.

### Long polling

The client sends a request. The server **holds it open** until there's data (or ~30 s pass), responds, and the client immediately sends the next request.

Near real-time over plain HTTP. But every message costs a full request/response, the server holds one open request per user, and messages that arrive between a response and the next request must be buffered so they aren't lost.

### Server-Sent Events (SSE)

One HTTP response with `Content-Type: text/event-stream` that the server keeps writing to:

```
id: 101
data: {"score": "2-1"}

id: 102
data: {"score": "3-1"}
```

- **One direction only:** server → client. The client still uses normal HTTP requests to send.
- The browser's `EventSource` **reconnects automatically** and sends `Last-Event-ID: 102` so the server can resume where it left off.
- It's plain HTTP, so it works with existing auth, proxies and HTTP/2 multiplexing. Over HTTP/1.1, each SSE stream uses up one of the browser's ~6 connections per host.
- Text only (UTF-8).

This is how **LLM chat apps stream tokens**, and it's ideal for notifications, live scores and dashboards.

### WebSocket

It starts as an HTTP request and then **upgrades** the same TCP connection:

```http
GET /chat HTTP/1.1
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZQ==

HTTP/1.1 101 Switching Protocols
Upgrade: websocket
```

From then on, both sides send small **frames** (text or binary) at any time: **full duplex**, a few bytes of overhead per message.

What WebSocket does *not* give you, and what you must build on top:

- **Reconnection and resume:** after a drop, the client reconnects and asks for "everything after message 1042".
- **Acknowledgements:** TCP guarantees delivery to the *socket*, not to your app. A message is lost if the connection drops before it's processed, so chat apps send app-level acks.
- **Heartbeats:** load balancers and NATs silently kill idle connections (an AWS ALB's default idle timeout is 60 s), so send a ping every ~30 s.

### WebRTC: when the server shouldn't be in the middle

For **live audio and video**, a server in the middle adds latency and bandwidth cost, and TCP's retransmissions are harmful: a voice frame that arrives 300 ms late is worse than one that's dropped. WebRTC sends media **directly between peers over UDP**, encrypted.

The hard part is that both peers are usually behind **NAT** (see [networking](/fundamentals/networking-osi)): neither has a public address the other can connect to. WebRTC solves this with four pieces:

```
   Alice                Signalling server (yours, e.g. WebSocket)            Bob
     │ ── SDP offer (codecs, keys) ─────────▶│──────────────────────────────▶ │
     │ ◀──────────────────────────────────── │◀───────── SDP answer ───────── │
     │ ── ICE candidates ──────────────────▶ │ ◀────── ICE candidates ─────── │
     │                                                                        │
     │ ◀═══════════ direct UDP media (DTLS-SRTP) if NAT allows ═════════════▶ │
     │ ◀════════════ otherwise relayed through a TURN server ═══════════════▶ │
```

| Piece | Job |
|---|---|
| **Signalling** | Exchange "how to reach me and what I support" before any media flows. **WebRTC doesn't define it**, so you build it, usually over a WebSocket. |
| **SDP** (offer/answer) | Describes codecs, resolutions and encryption fingerprints |
| **STUN** | A small public server that tells a peer "this is your public IP:port as I see it". That's enough for most home NATs. |
| **TURN** | A **relay** for when a direct path is impossible (strict corporate firewalls, symmetric NATs). All media flows through it, so it costs real bandwidth. |
| **ICE** | Gathers every candidate path (local, STUN-discovered, TURN) and tries them, picking the best that works |
| **DTLS + SRTP** | Key exchange and encryption for media. Encryption is mandatory in WebRTC. |
| **Data channels** (SCTP) | Arbitrary data peer-to-peer: games, file transfer |

### Group calls: mesh vs SFU vs MCU

Peer-to-peer works for 1:1. For groups, each participant would have to upload their video to everyone else:

| Topology | How | Upload per client | Server cost | Good for |
|---|---|---|---|---|
| **Mesh** | Everyone sends to everyone | N − 1 streams | None | 2–4 people |
| **SFU** (Selective Forwarding Unit) | Each client uploads **one** stream; the server forwards copies to others without decoding them | 1 stream (or 3 qualities with **simulcast**) | Moderate (bandwidth, little CPU) | Most modern group calling: meetings, classrooms |
| **MCU** (Multipoint Control Unit) | The server decodes everything, mixes it into one video, re-encodes it | 1 up, 1 down | Very high CPU | Very weak clients, legacy phone systems |

**Simulcast:** each client uploads high, medium and low quality, and the SFU sends each viewer the version that fits their bandwidth and window size. One slow participant no longer drags everyone down.

## Choosing one

| Need | Pick | Why |
|---|---|---|
| Updates every few minutes, MVP | Short polling | Nothing to build or operate |
| Server → client only (notifications, scores, token streaming, dashboards) | **SSE** | Plain HTTP, auto-reconnect with resume, no special infrastructure |
| Two-way, low latency (chat, presence, live location, collaborative editing, multiplayer) | **WebSocket** | Full duplex with tiny per-message overhead |
| Live audio/video, or peer-to-peer data | **WebRTC** (+ SFU for groups) | UDP, NAT traversal, built-in codecs and jitter handling |
| WebSocket blocked by a proxy | Long polling fallback | Works over plain HTTP |
| **Mobile app in the background** | **Push notifications** (APNs / FCM) | The OS kills background sockets to save battery, so only the platform push service can wake the app |

## Scaling persistent connections

Persistent connections make servers **stateful**: user 42's socket lives on gateway node 7, and only node 7 can write to it. So you need:

1. **A connection registry:** `user_id → gateway_id` in Redis, updated on connect and disconnect, with a TTL refreshed by heartbeats.
2. **Routing messages to the right gateway:** when a chat service has a message for user 42, it looks up the gateway and publishes to that gateway's channel (Redis pub/sub, Kafka, NATS). The gateway writes to the socket.

```
Sender ─▶ Chat service ─▶ registry: user 42 → gw-7 ─▶ pub/sub "gw-7" ─▶ gw-7 ─▶ socket ─▶ User 42
```

3. **Load balancing on connections, not requests:** use least-connections, because round robin ignores that connections live for hours.
4. **Idle timeouts and heartbeats:** align LB idle timeouts with the ping interval.
5. **Deploys without reconnect storms:** drain a node gradually (stop accepting new connections, close existing ones over minutes), and have clients reconnect with **exponential backoff plus jitter**, so a million clients don't all return in the same second.
6. **Capacity is memory and file descriptors:** each idle connection costs kilobytes of memory plus a file descriptor. A tuned node holds hundreds of thousands to a few million idle connections. CPU depends on message rate, not connection count.
7. **Fan-out:** a message to a 10,000-member group becomes 10,000 deliveries. Do the fan-out asynchronously, and treat very large groups or channels differently (subscribe/pull rather than per-member push).

## Failure modes

| Failure | Symptom | Mitigation |
|---|---|---|
| LB/NAT idle timeout | Connections silently die after 60 s | Heartbeats shorter than the timeout |
| Reconnect storm after a deploy or outage | Auth and DB overloaded the moment the gateways come back | Gradual drain, jittered backoff, cheap token-based reconnect |
| Messages lost during reconnect | User misses messages | Message IDs plus "resume from last ID", stored server-side |
| Stale registry entries | Messages sent to a gateway that no longer holds the user | TTL on entries, fall back to push notifications or offline storage |
| TURN overload | Calls fail behind corporate firewalls | Size TURN capacity for the share of users who need relaying, and deploy it regionally |
| One slow viewer in a group call | Everyone's quality drops | SFU + simulcast so each receiver gets a quality it can handle |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "WebRTC is serverless peer-to-peer." | It needs a signalling server, STUN, often TURN, and an SFU for any real group call. |
| "WebSocket guarantees delivery." | TCP delivers to the socket, not to your app. Use app-level acks and resume. |
| "SSE is old; always use WebSockets." | For one-way push, SSE is simpler and works with ordinary HTTP infrastructure. |
| "Keep a WebSocket open on mobile for notifications." | iOS and Android suspend background apps. Use APNs/FCM. |
| "More connections = more CPU." | Idle connections cost memory. Messages per second cost CPU. |

## Interview questions

### Q: How do you choose between polling, SSE and WebSockets?
By direction and frequency. Infrequent updates: polling. Server-to-client only: SSE, which is plain HTTP and auto-resumes. Two-way and low latency, like chat or live location: WebSockets. Audio and video: WebRTC.

### Q: How do you scale WebSocket servers to millions of users?
Treat gateways as stateful: keep a registry of which node holds each user's connection, route outgoing messages to that node via pub/sub, balance by least connections, heartbeat to keep connections alive through idle timeouts, and drain nodes gradually on deploy with jittered client backoff.

### Q: How does a video call connect two people who are both behind NAT?
They exchange SDP offers/answers and ICE candidates through a signalling server. STUN tells each side its public address, and ICE tries the candidate pairs. If no direct path works, media is relayed through a TURN server. Media runs over UDP, encrypted with DTLS-SRTP.

### Q: Design a 50-person video meeting. Mesh, SFU or MCU?
SFU with simulcast. Mesh would mean 49 uploads per person. An MCU would have to decode and re-encode 50 streams, which is very expensive. An SFU only forwards, each client uploads once in a few qualities, and the SFU picks the right quality for each viewer.

### Q: Why does WebRTC use UDP instead of TCP?
For live media, a late packet is useless. TCP would stall the whole stream to retransmit it (head-of-line blocking). Over UDP the app drops or conceals the lost frame and keeps going, and handles congestion itself.

### Q: How do you notify a mobile user who isn't in the app?
You can't keep a socket open in the background, so you send through the platform's push service: APNs for iOS, FCM for Android. Your server stores device tokens and sends to them. When the app opens, it reconnects its WebSocket and syncs from the last message ID.

## Interview soundbites

- "Server-to-client only, so SSE: plain HTTP, automatic resume, nothing new to operate."
- "Gateways are stateful, so we keep a user → gateway registry in Redis and route through pub/sub."
- "WebSocket delivery stops at the socket, so we use app-level acks and resume by message ID."
- "Group video goes through an SFU with simulcast. Mesh dies after four people, and MCUs burn CPU."
- "In the background on mobile, the OS owns the connection, so we fall back to APNs/FCM."

## Further reading

- RFC 6455 (WebSocket), the WHATWG HTML spec's Server-Sent Events section.
- Ilya Grigorik, *High Performance Browser Networking*: the WebSocket, SSE and WebRTC chapters.
- Related: [Networking & OSI](/fundamentals/networking-osi), [HTTP](/fundamentals/rest-and-http), [Message queues](/fundamentals/message-queues-and-kafka).
