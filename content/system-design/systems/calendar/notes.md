# Calendar & Scheduling (Google Calendar)

> **The hard parts:** (1) **recurring events** — "every weekday at 10:00 Asia/Kolkata, except holidays, but this Thursday moved to 11:00" must be stored compactly, queried by time range, and stay correct across time zones and DST; (2) **invites** — one meeting appears in many people's calendars, and an edit by the organizer must reach every copy (including people on Outlook) without drift; (3) **reminders** — billions of notifications that must fire *on time*, and they all bunch up at :00 and :30.

Practise first: open the **Practice** tab, start the timer and design it yourself. Then come back here.

The reference diagram is the *finished* design. In the interview, grow it from a simple v0 (section 21) and name its weak spots yourself (section 22) — that's what keeps it from sounding memorised.

## 1. Clarify requirements

### Questions to ask the interviewer

- Mobile, web, or both? → *both, plus desktop clients over CalDAV/ICS. Mobile means offline edits and push notifications.*
- What content do we store? → *small structured events; long descriptions; attachments are links to a file store (out of scope).*
- Consumer or workplace? → *both: personal calendars and an organisation with shared calendars.*
- Recurring events? → *yes, with exceptions ("move just this one") and "this and following" edits.*
- Guests outside our system? → *yes — invite by email, they reply from Outlook/Apple Calendar.*
- Find-a-time / free-busy for others? → *yes, within an organisation and for people who shared their calendar.*
- Meeting rooms and resources? → *mention only; out of scope for the deep dive.*
- Reminders: which channels? → *push and email; configurable minutes before.*

### Functional requirements (in scope)

1. Create, edit and delete **events**, including **recurring** ones and single-occurrence exceptions.
2. View a **day / week / month** range quickly, across all my calendars.
3. **Invite** guests; they **RSVP** (yes / no / maybe); organizer's edits update every guest's view.
4. **Free/busy**: see when a group is available and suggest a slot.
5. **Reminders** via push and email before an event.
6. **Sync** across devices, including offline edits on mobile.

### Out of scope (say it!)

Video conferencing, tasks, attachments storage, room/resource booking details, natural-language event creation, admin console.

### Non-functional requirements

| Requirement | Target | Why it matters |
|---|---|---|
| Scale | ~1B users, ~300M DAU | Sets sharding and fan-out costs |
| Read latency | Week view p99 < 200 ms | Opening the calendar is the most frequent action |
| Read : write | ~50 : 1 | Read path deserves caches and precomputed instances |
| Reminder timeliness | Delivered within 30 s of the due time, p99 | A late reminder is a missed meeting |
| Consistency | Read-your-writes for your own edits; guests converge within seconds | Seeing your edit vanish is the worst bug; a guest seeing it 2s later is fine |
| Durability | No lost events, ever | People plan their lives on it |
| Availability | 99.99% reads; writes may degrade briefly | Viewing must work even when editing doesn't |
| Correctness | Times correct across time zones and DST | "The meeting was an hour off" destroys trust |

## 2. Back-of-the-envelope estimates

| Quantity | Estimate |
|---|---|
| New events | 1B users × ~3 events/week ≈ 430M/day ≈ **5k writes/s**, ~15k/s peak |
| Attendee copies | average 3 guests → ~1.3B attendee rows/day |
| Calendar views | 300M DAU × 10 opens ≈ 3B/day ≈ **35k reads/s**, ~100k/s peak |
| Free/busy queries | ~200M/day, each over 5–10 people ≈ 2–3k/s, fanning out to ~20k user lookups/s |
| Reminders | ~1.3B/day ≈ 15k/s average, but **~70% fire at :00 / :30** → bursts of **~300k/s** for a few seconds |
| Storage | event ~1 KB, attendee row ~150 B → ~0.6 TB/day, ~1 PB over 5 years (before replication) |
| Sync | ~1B devices; push "something changed" tickles, not full payloads |

**Decisions these numbers drive:**

- 35k reads/s on time ranges → precompute **event instances** for a rolling window; never expand recurrence rules on every read.
- 300k/s reminder bursts → a **time-bucketed scheduler** with pre-loaded buckets, not a DB scan at 09:59:59.
- 1 PB → **shard by calendar owner**; one user's week view hits one shard.
- 1B devices → **delta sync with sync tokens** plus push tickles; never poll full calendars.

## 3. API design

```http
# Events  (all writes accept Idempotency-Key; updates require If-Match: <etag>)
POST   /v1/calendars/{calId}/events                 { title, start:{dateTime,timeZone}, end, recurrence:["RRULE:FREQ=WEEKLY;BYDAY=MO,WE"], attendees:[...], reminders:[...] }
PATCH  /v1/calendars/{calId}/events/{eventId}       ?scope=this|following|all & originalStart=...
DELETE /v1/calendars/{calId}/events/{eventId}       ?scope=this|following|all
GET    /v1/calendars/{calId}/events?timeMin=&timeMax=&singleEvents=true&pageToken=

# RSVP
POST   /v1/calendars/{calId}/events/{eventId}/rsvp  { response: "accepted" | "declined" | "tentative" }

# Free/busy
POST   /v1/freebusy                                 { timeMin, timeMax, users:[...] }  → busy intervals only

# Sync
GET    /v1/calendars/{calId}/events?syncToken=...   → changed + deleted since token, nextSyncToken
                                                    → 410 Gone if token too old → client does a full resync

# Push channel
wss://rt.example.com/v1/stream                      { type: "calendar.changed", v:1, calId }   (tickle only)
```

- **ETags + `If-Match`** give optimistic concurrency: a stale offline edit gets `412 Precondition Failed` instead of overwriting.
- **Idempotency-Key** on create — a retried "Save" on a flaky network must not create two meetings.
- **Cursor pagination** (`pageToken`) for ranges and sync; offsets break while events change.
- **Free/busy returns intervals only**, never titles — a privacy boundary in the API itself.

## 4. Data model & database choices

### Core entities

```
calendars        (calendar_id PK, owner_id, time_zone, acl_version)
events           (calendar_id, event_id, PK(calendar_id, event_id),
                  organizer_id, title, description,
                  start_local, end_local, time_zone,          -- wall-clock + zone, not just UTC
                  rrule, exdates[], series_id, version, etag, sequence, updated_at, deleted)
event_overrides  (calendar_id, event_id, original_start, fields_json)   -- "move just this one"
attendees        (calendar_id, event_id, attendee_email, user_id?, response, is_organizer)
event_instances  (calendar_id, start_utc, end_utc, event_id, original_start, busy)   -- materialised window
change_log       (calendar_id, seq, event_id, op)                     -- drives sync tokens
reminders        (fire_bucket_minute, reminder_id, user_id, event_id, instance_start, channel)
```

**Store the wall-clock time and the zone**, not only UTC. "10:00 every Monday in Asia/Kolkata" must stay 10:00 if the zone's rules change; UTC is *derived* for each instance.

### Why each store (and why not the alternatives)

| Data | Choice | Why | Rejected alternative & why |
|---|---|---|---|
| Events, overrides, attendees | Sharded relational DB (Spanner / sharded PostgreSQL), sharded by `calendar_id` | Transactions across event + overrides + attendees + outbox; conditional updates on `etag` | Document store — workable, but multi-row edits ("this and following" splits a series) want transactions |
| Event instances | Same shard, separate table indexed on `(calendar_id, start_utc)` | Range scans for week views are one index seek per calendar | Expanding RRULEs at read time — CPU on every view; no index on time |
| Free/busy | Redis: per-user busy intervals for the next ~8 weeks | Microsecond lookups for 10 users at once | Querying instance tables on every "find a time" — fans out across shards on the hot path |
| Change log | Per-calendar sequence in the DB, published via outbox → Kafka | Sync tokens are just "seq I've seen"; Kafka feeds expander, invites, reminders, search | Timestamps as sync tokens — clock skew loses changes |
| Reminders | Time-bucketed table/KV keyed by minute bucket | A worker reads "everything due in 10:00" in one scan | One timer per reminder in memory — lost on restart |
| Search | Search index (Elasticsearch) with ACL filtering | Full-text over titles/descriptions | `LIKE` queries on the primary DB |

## 5. High-level architecture

Open the **Reference design** tab to click through each component and step through the request flows.

```
Web / mobile ──▶ LB ──▶ API Gateway ──▶ Event service ──▶ Events DB (events, overrides, attendees, instances, outbox)
                           │                │                        └─CDC─▶ Kafka (event changes)
                           │                └──▶ (read) instances                    │
                           ├──▶ Free/busy service ──▶ Redis busy intervals           ├─▶ Recurrence expander ─▶ instances, busy cache
                           └──▶ Sync service ──▶ change_log                          ├─▶ Invite service ─▶ guest copies / email (iMIP)
Web ◀──WS── Push gateway ◀── tickles ◀───────────────────────────────────────────────├─▶ Reminder scheduler ─▶ push / email
CalDAV / Outlook ──▶ LB ──▶ CalDAV adapter (same services)                           └─▶ Search indexer
```

### Services

| Service | Responsibility | Scaling note |
|---|---|---|
| API Gateway | Auth (OAuth tokens), rate limits, routing, request IDs | Stateless |
| Event service | CRUD, recurrence edits (this / following / all), ETag checks, outbox | Stateless; DB sharded by calendar |
| Recurrence expander | Turns RRULE + exceptions into instances for a rolling window; refreshes busy cache | Kafka consumer; also a nightly job that extends the horizon |
| Invite service | Fans organizer changes out to guest calendars; RSVPs back to organizer; iMIP email for external guests | Kafka consumer; big events handled specially |
| Free/busy service | Merge busy intervals for N people; suggest slots inside working hours | Read-only; cache heavy |
| Sync service | Delta sync by sync token; CalDAV adapter | Read-heavy, by calendar shard |
| Reminder scheduler | Pre-loads the next minutes' buckets; hands due reminders to delivery workers | Partitioned by bucket and user hash |
| Push gateway | Holds WebSockets for web; mobile goes through APNs/FCM | Stateful; connection registry |

## 6. Deep dive: recurring events

The tempting design is to store one row per occurrence. A daily stand-up with no end date makes that infinite, and "change the time of all future stand-ups" becomes millions of writes.

| Option | How | Pros | Cons |
|---|---|---|---|
| **Store rule only, expand on read** | Keep RRULE; compute instances for the requested range | Tiny storage; edits are one row | CPU on every read; can't index by time; free/busy must expand everything |
| **Store every instance** | Materialise all occurrences | Simple range queries | Infinite series; huge edits; exceptions are just rows but series edits are painful |
| **Rule as truth + materialised window (chosen)** | RRULE + overrides are the source of truth; an expander writes instances for, say, the next 1–2 years and extends nightly | Fast indexed range reads; edits rewrite only the window | Two representations to keep in sync; queries far beyond the window expand lazily |

**Edits:**

- **"Just this one"** → an override row keyed by `original_start`; the instance is rewritten.
- **"All events"** → update the master row; the expander regenerates the window.
- **"This and following"** → end the old series (`UNTIL = original_start − 1`) and create a new series with a shared `series_id`, in **one transaction**. Overrides after the split move to the new series.

**Time zones and DST.** Instances are computed from wall-clock time + IANA zone, so a 10:00 meeting stays 10:00 through a DST change. When the tz database itself changes (a government moves its DST date), the expander re-runs for affected zones — this is why we store local time, not UTC.

### Q: Why store recurring events as a rule rather than as rows?
Open-ended series would be infinite rows, and "change all future occurrences" would rewrite millions of them. The rule plus overrides is the source of truth; a materialised window of instances exists only to make range reads fast.

## 7. Deep dive: invites — one meeting, many calendars

| Option | How | Pros | Cons |
|---|---|---|---|
| **Single shared event (fan-out on read)** | Guests' calendars reference the organizer's event | No copies; edits instantly consistent | Every guest's week view reads from many shards (the organizers'); an organizer's shard becomes hot for a 10k-person all-hands |
| **Copy per guest (fan-out on write, chosen)** | Invite service writes a copy into each guest's calendar | Week view reads one shard; guests can set their own reminders/colour; works for external guests the same way (email copy) | Write amplification; copies can drift; edits propagate asynchronously |
| **Hybrid** | Copies for normal meetings; reference for huge events | Bounds the write amplification | Two code paths |

**Keeping copies honest:**

- The organizer's event is the **source of truth**; each copy stores `(organizer_event_id, sequence)`.
- Every organizer edit bumps `sequence`; the invite service applies it to copies **idempotently** — a copy only accepts a higher sequence, so retries and reordering are harmless.
- RSVPs flow back the other way and update only the organizer's attendee row.
- **External guests** get an iCalendar (iMIP) email with the same UID and sequence; their reply email is parsed back into an RSVP.
- A periodic **repair job** compares copies against the source for recently changed events — drift is expected to be rare, not impossible.

## 8. Deep dive: free/busy and "find a time"

Finding a slot for 8 people over two weeks means reading 8 calendars, possibly on 8 shards, in under a second.

- **Busy intervals cache**: the expander keeps a compact per-user list `[(start_utc, end_utc)]` for the next ~8 weeks in Redis. No titles — free/busy is a separate privacy level.
- **Query**: fetch N lists in parallel, merge (a sweep over sorted intervals), intersect with each person's **working hours in their own zone**, and rank gaps (prefer times inside everyone's working hours, avoid lunch, respect focus time).
- **Beyond 8 weeks** → fall back to the instance tables (slower, rare).
- **ACL**: the service checks that the caller may see free/busy for each user; otherwise that person is returned as "unknown", not "free".

| Option | Pros | Cons |
|---|---|---|
| Query each user's instances on demand | Always exact | N cross-shard queries per request on a hot path |
| **Precomputed busy cache (chosen)** | Fast, small, privacy-friendly | Seconds of staleness after an edit |
| Global availability index | Cross-user queries in one place | Huge, hard to keep consistent, privacy risk |

Staleness is acceptable for *suggesting* a time; it is **not** acceptable for booking a room — that needs a conditional write on the room's calendar (section 22).

## 9. Deep dive: reminders at :00

Most meetings start on the hour or half hour, so reminders arrive in sharp spikes.

1. When an event changes, the **reminder scheduler** (Kafka consumer) upserts reminder rows keyed by `fire_bucket_minute` (e.g. `2026-11-24T09:50`).
2. A few minutes ahead, scheduler workers **pre-load** the upcoming buckets into memory, partitioned by user hash.
3. At the due second, workers hand reminders to **delivery queues** per channel (push, email). Delivery workers autoscale ahead of the known :00/:30 peaks.
4. Before sending, a worker re-checks that the event still exists and the user hasn't declined — edits between scheduling and firing are common.
5. Each reminder has an ID; delivery is **at-least-once with dedup** on `(user, event, instance_start, channel)`.

| Option | Pros | Cons |
|---|---|---|
| DB poll "due now" | Simple | Thundering scan at :00; late under load |
| Per-reminder delayed messages in a queue | No polling | Hard to cancel/reschedule on edits; queue limits on delay length |
| **Time-bucketed scheduler (chosen)** | Cheap scans, easy reschedule, preloads before the spike | Bucket granularity bounds precision (fine at 1 minute) |

### Q: How do you make reminders fire on time when everything is due at 10:00?
Store reminders in minute buckets, pre-load the next buckets a few minutes early, and pre-scale the delivery workers before :00 and :30. Re-check the event before sending, and dedup on (user, event, instance, channel) so retries don't double-notify.

## 10. Sync across devices

- Each calendar has a monotonically increasing `seq` in `change_log`. A client's **sync token** encodes the last seq it saw.
- **Delta sync**: `GET events?syncToken=…` returns changes since then, including deletes (tombstones).
- **Push tickles**: on any change, the push gateway sends "calendar X changed" over WebSocket or APNs/FCM; the client then pulls the delta. Payload-free tickles keep data off push providers and survive missed messages.
- **Expired token** (tombstones compacted) → `410 Gone` → full resync.
- **Offline edits**: the client sends `If-Match: etag`; on `412` it refetches and either merges non-conflicting fields or asks the user.

## 11. Scaling, sharding & multi-region

| Concern | Approach |
|---|---|
| Shard key | `calendar_id` (≈ owner). A user's week view across their own calendars hits few shards |
| Hot shards | Shared org calendars and huge events → special handling: reference instead of copies, more replicas |
| Read scaling | Read replicas for week views; read-your-writes by routing a user's reads to the primary for a few seconds after they write |
| Global users | Home region per user/org; cross-region invites go through Kafka mirroring; free/busy for remote users reads their region's cache |
| Global IDs | Event IDs generated in-service ([unique IDs](/fundamentals/unique-id-generation)); iCalendar UID kept for external interop |

## 12. Failure scenarios

| Failure | Impact | Mitigation |
|---|---|---|
| Events DB shard primary fails | Writes fail for those calendars | Automatic failover to sync standby; reads continue from replicas |
| Kafka consumer lag | Guests see edits late; instances/busy stale | Alert on lag; autoscale consumers; owner's own view reads the primary so they never see staleness |
| Expander bug writes wrong instances | Wrong times shown | Instances are derived — rebuild from rules; canary the expander by zone |
| Reminder worker crash mid-bucket | Missed reminders | Bucket claimed with a lease; another worker picks it up; dedup prevents doubles |
| APNs/FCM degraded | Push reminders late | Fall back to email for events within N minutes; retry with backoff |
| External guest's mail server rejects iMIP | Guest never sees the update | Bounce tracking; show "couldn't notify" to organizer |
| Client retries "Save" | Duplicate event | Idempotency-Key |
| Two devices edit offline | Lost update | ETag `If-Match` → 412 → field-level merge or prompt |

## 13. API versioning & contracts

| Practice | How we apply it | Why |
|---|---|---|
| **URL versioning** | `/v1/...`; v2 only for breaking changes | Old mobile apps and third-party integrations live for years |
| **Additive changes only** | New optional fields (e.g. `focusTime`) | Old clients ignore them |
| **Standards for interop** | iCalendar (RFC 5545) for event format, CalDAV for sync, iMIP for email invites | Other calendar apps already speak these |
| **Versioned events** | Kafka messages `{ type, v, payload }` with a schema registry | Expander, invites, reminders deploy independently |
| **ETags / If-Match** | On every update | Concurrency safety is part of the contract |
| **Idempotency keys** | On create and RSVP | Retries are safe |
| **Sync token semantics** | Documented: opaque, may expire → 410 | Clients know how to recover |

## 14. Resilience playbook

| Technique | Where | What it prevents |
|---|---|---|
| Timeouts + retries with jitter | All service calls, push providers, SMTP | Hung threads, retry storms |
| Circuit breaker + fallback | Push provider → email; search → "search unavailable" while calendar still works | Cascading failure |
| Bulkheads | Separate pools for reminder delivery vs API traffic | :00 reminder burst slowing week views |
| Idempotent consumers + DLQ | Expander, invite, reminder consumers | Duplicate copies, poison messages |
| Leases | Reminder buckets, nightly horizon extension | Crashed workers leaving work undone |
| Repair jobs | Guest-copy drift, instance window gaps | Silent inconsistency |
| Graceful degradation | Free/busy cache down → read instances (slower); expander lagging → show master + overrides directly | Total outage when a helper fails |
| Load shedding | Gateway sheds search and free/busy before event reads | Core view survives overload |

## 15. Observability & automation

- **Metrics** — RED per service, plus product metrics: reminder lateness p99, edit-to-guest propagation delay, instance window coverage, sync 410 rate, ETag conflict rate, iMIP bounce rate.
- **Logs & traces** — request ID from the gateway through Kafka headers to the expander and invite service: "why didn't Priya see the update?" becomes one trace.
- **Alerts** — on SLO burn: reminders > 30s late, propagation > 60s, week-view p99 > 200 ms.
- **Automation** — pre-scale delivery workers before :00/:30 and Monday mornings; canary releases per region; auto-rebuild instances for zones when the tz database updates.

## 16. Security & privacy

- OAuth 2.0 for first- and third-party apps with narrow scopes (`calendar.readonly`, `freebusy`) — see [OAuth & OIDC](/fundamentals/oauth-oidc-jwt).
- ACLs per calendar: owner, editor, reader, free/busy-only. Enforced in services, not just the UI; search filters by ACL.
- Private event details hidden even from people who can see your free/busy.
- Encryption in transit and at rest; descriptions can contain meeting links and phone PINs.
- **Invite spam**: rate-limit invites per sender, only auto-add invitations from known senders, report-spam feedback loop.

## 17. Scaling checklist, applied

Open the **Design** tab and pick **Design checklist** to see each item highlighted on the diagram.

| Principle | In this design |
|---|---|
| Stateless web tier | Gateway and services; push gateway is the stateful exception |
| Load balancers | L7 for REST/CalDAV, L4 for WebSockets |
| Redundancy | Multi-zone services, DB standby, Kafka RF=3, Redis replicas |
| Replication | Sync standby + read replicas for week views |
| Cache | Busy intervals, hot week views |
| CDN | Web app bundles and static assets |
| Multiple data centres | Home region per user/org, cross-region mirroring |
| Message queue | Kafka for change events feeding four consumers |
| Async heavy writes | Guest copies, instance expansion, reminders, search indexing |
| Sharding | By `calendar_id` |
| Hot keys | Huge events by reference, shared org calendars replicated |
| Denormalisation | Guest copies; materialised instances |
| Service split | Expander, invites, reminders, free/busy scale differently |

## 18. Trade-off summary

| Decision | Chosen | Alternative | Why chosen |
|---|---|---|---|
| Recurrence storage | Rule + overrides as truth, materialised window | Expand on read / store all rows | Fast indexed reads without infinite rows |
| Time representation | Wall-clock + IANA zone; UTC derived | UTC only | Survives DST and tz rule changes |
| Invites | Copy per guest (fan-out on write) | Shared event (fan-out on read) | Week view reads one shard; per-guest settings; same model for external guests |
| Copy consistency | Sequence numbers + idempotent apply + repair job | Distributed transaction across guests | Guests can lag seconds; no cross-shard 2PC |
| Free/busy | Precomputed busy intervals in cache | Query calendars on demand | Low latency, privacy-friendly; staleness OK for suggestions |
| Reminders | Time-bucketed scheduler with preload | DB poll / delayed queue | Handles :00 spikes and reschedules cheaply |
| Sync | Sync tokens + payload-free push tickles | Polling / full payload pushes | Cheap, robust to missed pushes, keeps data off push providers |
| Concurrency | ETag optimistic locking | Locks | Offline clients can't hold locks |

## 19. Follow-up questions to prepare

- How do you book **meeting rooms** without double-booking? (Room is a calendar; booking is a conditional insert on the room's instances, strongly consistent — unlike free/busy suggestions.)
- An all-hands with **50,000 guests** — what changes? (Reference instead of copies; RSVPs counted asynchronously; reminders sharded.)
- A country **changes its DST rules** next month — what happens? (tz database update → re-expand affected zones; wall-clock events keep their local time.)
- How would you build **"find the best time"** with ML? (Learn acceptance from past scheduling; rank candidate slots.)
- How do you support **CalDAV** clients? (Adapter mapping CalDAV REPORT/PUT to the same services; ETags map directly.)
- How do you **migrate** from expand-on-read to a materialised window? (Dual-read, backfill instances per shard, compare, cut over.)

## 20. India-specific notes

- Many users are on low-end Android phones: small sync payloads, aggressive local caching, reminders that work offline (schedule local notifications on the device as a backup to server push).
- Single time zone (IST) for most users makes cross-zone bugs rare in testing — test with users abroad and with DST zones explicitly.

## 21. Don't present the final picture — grow it

| Pass | What's on the board | What breaks, so you move on |
|---|---|---|
| **v0 — works for a team** | Web app → API → one service → PostgreSQL with `events` and `attendees`. Recurrence expanded on read. Reminders: a cron job every minute queries "due now". Clients poll. | Week views expand every rule on every open; the cron query melts at :00; polling 1B devices. |
| **v1 — fast reads** | Materialised instance window; busy-interval cache; sync tokens + push tickles; ETags. | Organizer edits update guests synchronously inside the request — slow and fragile for big meetings. |
| **v2 — production** | Outbox → Kafka feeding expander, invite service, reminder scheduler, search; shard by calendar; multi-region. | This is the reference design — now point at its weak spots (next section). |

Phrases that make it sound like thinking:

- "I'll expand recurrence on read first — it's correct and simple. At 35k reads/s it's the bottleneck, so I'll materialise a window."
- "Guest copies make reads cheap but writes expensive. For a 50k-person all-hands I'd switch to a reference."

## 22. Where this design is weak (say it before they're asked)

| Gap | Why it hurts | Direction for v3 |
|---|---|---|
| **Fan-out on write for huge events** | A company all-hands means 50k copy writes per edit, and edits arrive in bursts as organizers fix typos. | Hybrid: copies below a threshold (say 500 guests), a shared reference above it. |
| **Guest copies can drift** | Async propagation plus external email clients means a guest can see an old time. | Sequence numbers already prevent going backwards; add a repair job and a visible "updated 2 min ago" marker. |
| **Free/busy cache is stale for seconds** | Two people book the same slot with the same person; fine for suggestions, wrong for rooms. | Rooms and resources use a conditional write on their own calendar — strong consistency where double booking matters. |
| **Materialised window has an edge** | Queries beyond the horizon (a 2030 conference) are slow and expanded lazily. | Extend window on demand and cache; most users never look that far. |
| **Whole-event ETag loses field edits** | You change the title offline, the organizer changes the time — one of you gets a 412 for no real conflict. | Field-level merge: conflicts only when the same field changed. |
| **Push reminders aren't guaranteed** | APNs/FCM can drop or delay; a missed reminder is a missed meeting. | Schedule a local notification on the device as a backup; server dedups. |
| **tz database updates are a batch job** | A sudden DST change leaves a window where future instances show the wrong UTC time. | Pre-compute affected zones as soon as the tz release is announced; alert on zones awaiting re-expansion. |
| **Invite spam is a footnote** | Attackers add phishing events directly into calendars. | Only auto-add from known senders; reputation scoring; one-click report. |

### Q: What's the weakest part of your calendar design?
Guest copies. They make week views cheap but turn one edit into N writes, and for a huge all-hands that's tens of thousands of writes per typo fix. I'd keep copies for normal meetings and switch to a shared reference above a guest-count threshold.

### Q: If you had another hour, what would you add?
Field-level merge for offline edits. Today a whole-event ETag means two people editing different fields still conflict; merging non-overlapping fields removes most 412s users would see.

## 23. The customer's view: pain points → system fixes

### Attendee / everyday user

| Pain point | Root cause in the system | Fix (and where it lives) |
|---|---|---|
| Spam events appear in my calendar | Invites from anyone are auto-added. | Auto-add only from contacts/org; others land as "pending invitation". *(Invite service, sender reputation)* |
| Meeting shows at the wrong time after I travel | Event stored or displayed with the wrong zone; "floating" vs zoned times confused. | Store wall-clock + zone; show both zones when they differ; let the user pick "keep local time" for personal habits. *(Event model, expander)* |
| "This and following" edits do surprising things | Splitting a series isn't visible to the user. | Model it explicitly as two linked series; show "changes apply from 24 Nov". *(Event service, series_id)* |
| Same reminder buzzes on phone, laptop and watch | Reminders delivered per device. | Deliver per user; dismissing on one device dismisses everywhere via a sync tickle. *(Reminder scheduler, push gateway)* |
| Outlook guests never see my updates | Email invite updates lose their sequence or bounce. | Proper iMIP sequence/UID; bounce tracking with "couldn't notify" shown to the organizer. *(Invite service)* |
| No time for real work — meeting overload | Calendar only records meetings, doesn't protect time. | Focus-time blocks that auto-decline conflicting invites; weekly meeting-load summary. *(Event service rules, analytics)* |

### Organizer (the other customer)

| Pain point | Fix |
|---|---|
| Finding a time for 8 people across 3 time zones | "Find a time" ranks slots inside everyone's working hours in *their* zone. *(Free/busy service)* |
| Room booked, nobody turns up | Require check-in within 10 minutes or auto-release the room. *(Room calendar + scheduler)* |
| Don't know who's actually coming | RSVP summary and nudges to non-responders a day before. *(Invite service, reminders)* |
| RSVP emails flood my inbox | Aggregate responses into one digest; show them in the event instead. *(Notification preferences)* |

> A calendar has two customers per meeting: the **organizer** trying to get people together, and the **attendee** protecting their time. Designing for both is the bonus point.

## Further reading

- RFC 5545 (iCalendar), RFC 4791 (CalDAV), RFC 6047 (iMIP) — the standards every calendar must interoperate with.
- IANA Time Zone Database documentation — why wall-clock + zone beats UTC for future events.
- *Designing Data-Intensive Applications* by Martin Kleppmann — fan-out, derived data, and change data capture.
- *System Design Interview – An Insider's Guide* by Alex Xu — the notification-system chapter maps to the reminder pipeline.
