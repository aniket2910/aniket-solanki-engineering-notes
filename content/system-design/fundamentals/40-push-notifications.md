---
title: Push Notifications — APNs, FCM, Web Push & the Notification Service
summary: Why phones route every app's notifications through one OS-level connection, the device-token flow end to end, what APNs/FCM/Web Push guarantee (and don't), and how to design a notification service with preferences, fan-out, dedupe and multiple channels.
category: Clients & Edge
order: 22
---

## The problem: reaching an app that isn't running

A chat app wants to tell you "new message" while your phone is in your pocket and the app is closed. The obvious idea, having each app keep its own open connection to its own server, fails on phones:

- **Battery:** 40 apps × their own heartbeats = the cellular radio never sleeps.
- **The OS won't allow it:** iOS and Android suspend background apps within seconds and close their sockets ([mobile clients](/fundamentals/mobile-clients)).

The platform answer (Apple in 2009, Google shortly after): **the operating system keeps one persistent, battery-optimised connection to the platform's push service, and every app's notifications share it.** Your server never talks to the phone directly. It hands the message to Apple or Google, who deliver it over that shared connection.

| Platform | Push service | Who keeps the connection |
|---|---|---|
| iOS / iPadOS / macOS | **APNs** (Apple Push Notification service) | The OS |
| Android | **FCM** (Firebase Cloud Messaging) | Google Play services |
| Browsers | **Web Push** (each browser vendor runs a push service; Chrome uses FCM) | The browser, delivered to your **Service Worker** |

## The flow, end to end

```
1. App starts ─▶ asks OS for permission ─▶ OS returns a DEVICE TOKEN (opaque, per app per device)
2. App ─▶ POST /devices {token, platform, user_id, app_version} ─▶ your backend stores it
3. Something happens (new message) ─▶ your notification service
4. Notification service ─▶ APNs (HTTP/2, JWT-signed) or FCM (HTTP v1 API, OAuth) with {token, payload}
5. APNs/FCM ─▶ the shared OS connection ─▶ phone ─▶ shows banner / wakes app
6. User taps ─▶ app opens ─▶ app SYNCS from your server (the push was only a hint)
```

Things worth knowing about each step:

- **Tokens aren't user IDs.** One user has several devices; one device can have several users over time. Store `user_id → [tokens]`, and expect tokens to **change** (reinstall, restore, OS refresh). The app re-sends its token on each launch.
- **Dead tokens:** APNs responds `410 Unregistered` and FCM responds `UNREGISTERED` when an app was uninstalled. Delete those tokens, or your send volume and costs fill up with garbage.
- **Payloads are small:** about **4 KB** on both APNs and FCM. Send an ID and a short preview, not the data itself.
- **Two kinds of message:** *notification* messages (the OS displays them, even if the app is dead) and *data/silent* messages (wake the app to run code). Silent pushes are **throttled** by the OS and may be delayed or dropped, so don't rely on them for real-time sync.

### Web Push specifics

The user must grant permission in the browser. The page's **Service Worker** subscribes and gets an endpoint URL plus keys. Your server signs requests with **VAPID** keys and encrypts the payload for that subscription. The Service Worker receives the push even when the tab is closed, and shows the notification.

## What push does **not** guarantee

| Assumption | Reality |
|---|---|
| Every push is delivered | **Best-effort.** APNs keeps only the latest notification per app for an offline device; FCM keeps a limited number and collapses messages with the same collapse key. |
| Delivered in order | Not guaranteed |
| Delivered immediately | Usually seconds, but low-priority messages are batched to save battery, and Doze mode delays them |
| The user sees it | Users can disable notifications per app or per channel, or have Focus/Do Not Disturb on |

**The design rule that follows:** **push is a hint; your server is the source of truth.** Store every notification in a server-side inbox. When the app opens, it syncs from that inbox, so nothing is lost even if pushes are.

## Designing a notification service

A common interview question ("design a notification system"), and a building block inside most other designs.

```
 Services (chat, orders, social) ──events──▶ Kafka "notification-requests"
                                                  │
                                    ┌─────────────▼──────────────┐
                                    │ Notification service        │
                                    │ 1. dedupe (idempotency key) │
                                    │ 2. user prefs & opt-outs    │
                                    │ 3. rate limit / aggregate   │
                                    │ 4. quiet hours / timezone   │
                                    │ 5. template + localise      │
                                    │ 6. choose channels          │
                                    │ 7. write to inbox DB        │
                                    └──┬────────┬────────┬────────┘
                                       ▼        ▼        ▼
                                 push queue  email q.  SMS q.     (separate queues per channel)
                                       ▼        ▼        ▼
                                 APNs/FCM   SES/SendGrid  Twilio   (workers with retries + backoff)
                                       └────── delivery status / receipts ─▶ analytics
```

Why each piece exists:

| Piece | Problem it solves |
|---|---|
| **Kafka in front** | Producers don't wait for slow providers. Spikes (a match ending, a flash sale) are absorbed and drained at a steady rate. Events can be replayed after a bug. See [message queues](/fundamentals/message-queues-and-kafka). |
| **Idempotency key per notification** | Retries and duplicate events mustn't send "your order shipped" three times |
| **Preferences & opt-outs** | Legal (unsubscribe, consent) and user trust. Users disable apps that spam them. |
| **Aggregation** | "Riya and 12 others liked your post" instead of 13 pushes. Hold a short window per user per type. |
| **Rate limits per user** | A cap like "no more than N marketing pushes a day" protects engagement |
| **Quiet hours / timezones** | Don't send non-urgent pushes at 3 a.m. local time |
| **Separate queue per channel** | A slow email provider mustn't delay pushes, and each channel can scale and retry on its own (bulkheads) |
| **Server-side inbox** | The bell icon, cross-device sync, and recovering pushes that never arrived |
| **Priority lanes** | OTPs and security alerts go on a fast lane, ahead of marketing |

### Broadcast fan-out at scale

Sending one announcement to 50M users means 50M+ provider calls. Shard the audience into batches, use provider batch APIs, respect provider rate limits, and **send in waves**. If everyone gets the push in the same second, everyone opens the app in the same second, and your API gets a thundering herd. Spread the send over minutes and pre-scale the backend.

### Choosing a channel

| Channel | Reach | Latency | Cost | Use for |
|---|---|---|---|---|
| **Push** | Users with the app installed and permission granted | Seconds | ~Free | Engagement, real-time alerts |
| **In-app (WebSocket/SSE)** | Users with the app open now | Milliseconds | Your infra | Live updates while active |
| **Email** | Everyone with an address | Seconds to minutes | Low | Receipts, digests, anything long or legally required |
| **SMS** | Any phone | Seconds | High per message | OTPs, critical alerts when push can't be relied on |

## Security and privacy

- Notification text can appear on the **lock screen**: never put OTPs for other services, full message bodies of private chats, or health and finance details there unless the user opts in.
- End-to-end encrypted messengers send an **empty or encrypted push** ("you have a new message"). The app wakes and fetches and decrypts the content itself, so Apple/Google never see it.
- Protect your APNs keys and FCM service-account credentials like any production secret. Anyone holding them can push to all your users.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Push guarantees delivery." | Best-effort, coalesced, sometimes dropped. Keep an inbox and sync on open. |
| "The device token identifies the user." | It identifies an app install on a device, and it changes. Map users to many tokens. |
| "Use silent push for real-time sync." | The OS throttles silent pushes. Use a WebSocket while the app is open and sync on open. |
| "My server connects to the phone." | Only Apple/Google/the browser vendor do. You call their API. |

## Interview questions

### Q: Why can't my server send a notification straight to the phone?
The phone's OS suspends background apps and only keeps one battery-optimised connection: to APNs on iOS or FCM on Android. So you send to the platform's push service with the device token, and it delivers over that shared connection.

### Q: Walk me through how a push notification reaches a device.
The app gets a device token from the OS and registers it with your backend against the user. When an event happens, your notification service checks preferences, builds the payload and calls APNs or FCM with the token. The platform delivers it over the OS connection, and when the user taps it, the app opens and syncs the real data from your server.

### Q: Design a notification system for an e-commerce app.
Services publish events to Kafka. A notification service dedupes by idempotency key, applies preferences, rate limits and quiet hours, aggregates where sensible, renders localised templates, stores an inbox entry, and routes to per-channel queues: push, email, SMS. Channel workers retry with backoff, remove dead tokens, and report delivery status for analytics. OTPs get a priority lane.

### Q: A push wasn't received. Was the message lost?
Not if push is treated as a hint. The notification lives in the server-side inbox, and the app syncs it when opened. Push can be dropped, coalesced or delayed by the platform, or blocked by user settings.

### Q: How do you send a notification to 50 million users?
Segment and batch the audience, use provider batch endpoints within their rate limits, and send in waves over minutes. Pre-scale the APIs the notification links to, because a simultaneous send causes a simultaneous app-open spike.

### Q: How do end-to-end encrypted apps use push without exposing messages?
They send a push with no readable content (or content encrypted for the device). The app wakes, fetches the encrypted message from its own servers, and decrypts it locally. Apple and Google only see that *something* arrived.

## Interview soundbites

- "Push is a hint, not a delivery guarantee. The server-side inbox is the source of truth, and the app syncs on open."
- "Tokens map to installs, not users, and dead tokens are pruned on 410/UNREGISTERED."
- "Kafka in front of the notification service, separate queues per channel, so a slow email provider never delays pushes."
- "Broadcasts go out in waves, or the push itself becomes a thundering herd on our own API."

## Further reading

- Apple developer documentation: APNs. Firebase documentation: FCM. web.dev: Web Push.
- Alex Xu, *System Design Interview* vol. 1: the notification system chapter (compare the trade-offs, don't copy the diagram).
- Related: [Mobile clients](/fundamentals/mobile-clients), [Real-time communication](/fundamentals/real-time-communication), [Message queues](/fundamentals/message-queues-and-kafka), [Rate limiting](/fundamentals/rate-limiting).
