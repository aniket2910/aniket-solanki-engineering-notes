---
title: Mobile Clients — Designing for Phones You Can't Redeploy
summary: What makes iOS and Android apps a different kind of client (old versions live forever, flaky networks, battery, background limits), native vs cross-platform, offline-first sync, API versioning for mobile, and how this shapes the backend.
category: Clients & Edge
order: 21
---

## Why mobile is a different kind of client

From a backend's point of view a web app and a mobile app both send HTTP requests. But five constraints make mobile change the *backend* design:

| Constraint | What it means | What it forces on the backend |
|---|---|---|
| **You can't redeploy the client** | A fix goes through app store review (hours to days), and users update whenever they feel like it. Versions from two years ago are still in use. | APIs must stay backward compatible for years, plus a forced-upgrade mechanism and server-side kill switches |
| **The network is unreliable** | Lifts, tunnels, 2G in rural areas, Wi-Fi ↔ 4G switches mid-request | Idempotent writes, retries, resumable uploads, offline-first sync |
| **Battery** | Every network request wakes the cellular radio, which then stays in a high-power state for several seconds | Batch requests, avoid chatty APIs, use push instead of polling |
| **The OS controls the background** | iOS and Android suspend background apps within seconds and kill their sockets. Background work is rationed. | [Push notifications](/fundamentals/push-notifications) to reach the user; sync when the app opens |
| **Limited, varied devices** | Cheap Android phones with little RAM, many screen sizes and densities | Smaller payloads, server-resized images per screen, pagination |

The web has the opposite properties on the first point: a deploy updates every user on their next page load. That's why web developers moving to mobile get caught out by versioning.

## Native vs cross-platform

| Approach | Languages / tools | Pros | Cons | Pick when |
|---|---|---|---|---|
| **Native** | Swift/SwiftUI (iOS), Kotlin/Jetpack Compose (Android) | Best performance, full platform APIs on day one, platform-native feel | Two codebases, two teams | Platform-heavy apps (camera, AR, heavy animation), very large teams |
| **React Native** | JavaScript/TypeScript + React; renders real native views | Web teams can contribute, one codebase, over-the-air JS updates possible (within store rules) | A bridge layer, native modules still needed for some features | Teams with React skills, content/commerce apps |
| **Flutter** | Dart; draws its own UI | Consistent UI on both platforms, good performance | Dart ecosystem; doesn't look exactly native unless you work at it | New teams wanting one codebase with custom UI |
| **Web view / PWA** | HTML/JS in a web view or installed web app | Max reuse of web code | Weaker performance, limited OS integration (push on iOS only for installed web apps) | Simple or internal apps |

For system design interviews, the choice rarely matters. The constraints above matter no matter which one you pick.

## Inside a well-built mobile client

```
 UI (screens) ─▶ ViewModel / state ─▶ Repository
                                        ├─▶ Local DB (SQLite / Room / Core Data)  ← UI reads from here
                                        └─▶ Network (REST/GraphQL/WebSocket) ─▶ sync into local DB
                                        └─▶ Outbox of pending writes (retry until acked)
```

**Offline-first:** the UI always reads from the **local database**. The network's job is to keep that database in sync. The app opens instantly with the last known data, works in a tunnel, and gracefully catches up. WhatsApp, Gmail and Google Maps behave this way.

## Sync: the heart of mobile backend design

| Piece | How it works |
|---|---|
| **Delta sync** | Client sends "I have everything up to cursor/version 8812". Server returns only changes since then (including deletes, as *tombstones*). Never re-download everything. |
| **Outbox of local writes** | Each change is saved locally first, with a client-generated ID and an **idempotency key**, then sent. If the response is lost, a resend doesn't create duplicates. |
| **Conflict resolution** | Two devices edit the same thing offline. The rule might be last-write-wins (simple, loses data), server-wins, field-level merge, or CRDTs for collaborative data. Pick a rule *per data type*. |
| **Background sync** | Android WorkManager / iOS BGTaskScheduler run sync when the OS allows it (charging, on Wi-Fi). Timing isn't guaranteed. |
| **Client-generated IDs** | UUIDs or ULIDs created on the device, so an object can be created offline and referenced before the server knows about it. See [ID generation](/fundamentals/unique-id-generation). |

## API design for clients you can't update

- **Additive changes only.** Add fields, never rename or remove them, never change a field's meaning. Old apps ignore new fields and break on missing ones.
- **Version deliberately:** `/v1`, `/v2` for real breaks, and keep v1 alive until its traffic is negligible. Log the app version on every request (`User-Agent` or `X-App-Version`) so you know who's still on what.
- **Minimum supported version:** a `GET /config` at startup returns `min_version`. Below it the app shows "please update" (forced upgrade). Above a "soft" threshold it nudges. This is your escape hatch for security bugs.
- **Remote config and feature flags:** turn features on and off without a release, roll out by percentage, and **kill switch** a broken feature immediately. You can't roll back a binary that's already on phones.
- **Server-driven UI** (used by large apps): the server sends a description of the screen layout, so layouts change without an app release. The cost is complexity, and a generic renderer is less polished.
- **Fewer, coarser calls:** a screen should need one or two requests, not ten (see BFF in [web clients](/fundamentals/web-clients)). Every round trip is ~100–300 ms on mobile networks and wakes the radio.

## Network and battery efficiency

| Technique | Why |
|---|---|
| **Batch and coalesce** | One request with 20 analytics events instead of 20 requests. The radio wakes once. |
| **Compression** (gzip/brotli; Protobuf for chatty APIs) | Smaller payloads mean less time with the radio on and less of the user's data plan |
| **Image resizing at the CDN** | Ask for `?w=360&dpr=3` instead of a 4000 px original |
| **Pagination + prefetch** | Load what's on screen plus the next page |
| **Push over polling** | Polling every minute keeps waking the radio. A push costs nothing until there's news. |
| **HTTP/3 (QUIC)** | Connections survive Wi-Fi ↔ cellular switches, with no head-of-line blocking on lossy links |
| **Adaptive location frequency** | A ride app sends GPS every ~4 s during a trip, rarely when idle, and uses significant-change APIs in the background |

## Auth and security on mobile

- **OAuth 2.0 with PKCE** for login. A mobile app can't keep a client secret, because anything shipped in the binary can be extracted. See [OAuth & JWT](/fundamentals/oauth-oidc-jwt).
- **Store tokens in the Keychain (iOS) / Keystore (Android)**, never in plain preferences.
- Short-lived access token + refresh token. Refresh silently when the app opens.
- **Certificate pinning** stops interception but makes certificate rotation dangerous. Pin to several backup keys ([TLS](/fundamentals/tls-and-https)).
- Assume the client is hostile: modified apps can call your API directly. **Validate everything on the server.** App attestation (Play Integrity, App Attest) raises the bar for abuse.

## Releasing safely

| Practice | Why |
|---|---|
| **Staged rollouts** (Play Console percentages; App Store phased release over 7 days) | Catch crashes on 1% of users before 100% |
| **Crash reporting and analytics** (Crashlytics, Sentry) | You can't SSH into a user's phone |
| **Feature flags default OFF** for risky features | Ship the code dark, enable it remotely, disable it instantly |
| **Backend changes deployed before the app needs them** | The new app version must find its API already live |

## Where the mobile client sits

```
Phone app ─HTTPS/HTTP3─▶ CDN (images, video, config) ─▶ API gateway ─▶ BFF / services ─▶ DBs
    │  ◀── WebSocket while in foreground (chat, live location)
    ◀── APNs / FCM push while backgrounded ◀── notification service
```

## Common misconceptions

| Misconception | Reality |
|---|---|
| "We'll fix it in the next release." | Old versions stay in use for years. The fix only helps users who update. |
| "The app will keep a socket open for notifications." | The OS suspends background apps. Only APNs/FCM can wake them. |
| "Hide the API key in the app." | Anything in the binary can be extracted. Use per-user tokens and server-side checks. |
| "Mobile is just a smaller web client." | Version skew, offline, battery and the OS's background rules make it a distinct design problem. |

## Interview questions

### Q: How do you change an API when old app versions can't be updated?
Make changes additive, version only for true breaking changes, and keep old versions running until their traffic disappears. Track app versions in request headers, and keep a minimum-supported-version config so you can force upgrades for security issues.

### Q: Design offline support for a notes app.
The UI reads and writes a local database. Each edit goes into an outbox with a client-generated ID and idempotency key, and is synced when online. The server returns deltas since the client's last cursor, including tombstones for deletes. Conflicts use a defined rule: last-write-wins per field, or CRDTs if real-time collaboration matters.

### Q: How would a ride-hailing driver app send location without draining the battery?
Send GPS every few seconds only during an active trip or while available, batch points when the connection is poor, and use OS significant-change APIs when idle. Use one persistent connection rather than a request per update. The backend treats locations as latest-wins, so dropped points don't matter.

### Q: A release has a crash in a new feature. What do you do?
Turn the feature off with its remote flag, which takes effect within minutes for every version that has the flag. Halt the staged rollout, fix it, ship a new build. If it's a security issue in an old version, raise the minimum supported version.

### Q: Why use push notifications instead of polling on mobile?
Polling wakes the cellular radio repeatedly and drains the battery, and it doesn't work at all when the OS suspends the app. Push uses the OS's single shared connection to APNs/FCM, so it costs nothing until there's something to deliver.

### Q: Native or React Native?
It depends on the team and the product, not on the system design. React Native suits teams with React skills building content and commerce apps. Native suits apps that are platform-heavy or need maximum performance. Either way the backend contract, sync and versioning concerns are the same.

## Interview soundbites

- "Old app versions live for years, so every API change is additive and we keep a forced-upgrade lever."
- "The app is offline-first: the UI reads the local DB, and sync is delta-based with idempotent outbox writes."
- "Kill switches via remote config, because you can't roll back a binary that's on users' phones."
- "One coarse request per screen. Every round trip on mobile costs latency and battery."

## Further reading

- Android developer guides: app architecture, WorkManager, Doze and App Standby.
- Apple developer documentation: background execution and BackgroundTasks.
- Related: [Push notifications](/fundamentals/push-notifications), [Web clients](/fundamentals/web-clients), [API design](/fundamentals/api-design).
