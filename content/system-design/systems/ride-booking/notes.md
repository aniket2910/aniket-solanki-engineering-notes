# Ride Booking System (Uber / Ola / Rapido)

> **The hard parts:** (1) ingesting a firehose of driver GPS updates and answering "who is near me?" in milliseconds, (2) matching a rider to exactly one driver — never double-assigning — within seconds, and (3) a trip lifecycle that touches money, so it must be correct under retries and failures.

Practise first: open the **Practice** tab, start the timer and design it yourself. Then come back here.

The reference diagram is the *finished* design. In the interview, grow it from a simple v0 (section 22) and name its weak spots yourself (section 23) — that's what keeps it from sounding memorised.

## 1. Clarify requirements

### Questions to ask the interviewer

- Mobile, web, or both? → *native apps for riders and drivers, plus a web console for operations. Mobile means flaky networks, push notifications and old app versions we must keep supporting.*
- What content do we store? → *mostly small structured data; media is limited to profile photos and driver documents (object storage).*
- Which vehicle types? (Rapido: bike/auto; Ola/Uber: cab tiers; shared rides?) → *assume bike, auto, cab; no pooling.*
- Scheduled rides or only on-demand? → *on-demand only.*
- Payments: cards/wallets/UPI and cash? → *both; cash is common in India.*
- Do we build maps/routing or use a provider? → *provider (Google Maps / Mapbox / OSRM), wrapped by our ETA service.*
- Global or one country? → *multi-city, one country first; design for multiple regions.*

### Functional requirements (in scope)

1. Rider gets a **fare estimate and pickup ETA** for each vehicle type.
2. Rider **requests** a ride; system **matches** a nearby available driver.
3. Driver **accepts/declines**; a driver is never on two trips.
4. Both sides see **live location** and trip status (arriving, started, completed).
5. Trip ends → **final fare, payment**, ratings.

### Out of scope (say it!)

Ride pooling, scheduled rides, driver onboarding/KYC, support tooling, promotions engine, fraud details (mention briefly).

### Non-functional requirements

| Requirement | Target | Why it matters for design |
|---|---|---|
| Scale | 20M rides/day, 1M concurrent online drivers at peak | Location ingestion dominates load |
| Match latency | p99 < 10 s from request to driver assigned | Matching must be in-memory, city-local |
| Location freshness | < 2 s from driver phone to rider screen | Push (WebSocket), not polling |
| Availability | 99.99% for request + match | No SPOFs; degrade (e.g. no surge) rather than fail |
| Consistency | **Strong** for driver assignment + payments; **eventual** for locations, ETAs, surge | Different stores for different guarantees (see [CAP](/fundamentals/cap-pacelc-consistency)) |
| Durability | Trips & payments never lost | ACID DB + replication; locations are disposable |

## 2. Back-of-the-envelope estimates

| Quantity | Calculation | Result |
|---|---|---|
| Ride requests | 20M/day ÷ 10⁵ s | ~200/s avg, **~1k/s peak** |
| Fare estimates | ~5 per ride | ~1k/s avg, **~5k/s peak** |
| Driver location writes | 1M drivers ÷ every 4 s | **~250k/s** |
| Location payload | 250k/s × ~100 B | ~25 MB/s ingress |
| Concurrent trips (peak) | 20M × 20 min avg, peaky | **~500k** active trips |
| Push to riders on trip | 500k trips ÷ 4 s | ~125k msgs/s |
| Persistent connections | 1M drivers + ~1M riders | **~2M WebSockets** → ~40 gateway nodes at 50k each |
| Current-location state | 1M × ~100 B | **~100 MB** → fits in RAM |
| Trip storage | 20M × ~2 KB | ~40 GB/day, ~15 TB/year |
| Location history (if kept) | 250k/s × 100 B × 86,400 | ~2 TB/day raw → cold storage |

**Decisions these numbers drive:**
- 250k writes/s of *ephemeral* data → **not** the relational DB. In-memory geo index + a stream.
- Trips at ~1k writes/s peak → a relational DB handles it; shard by city for growth and locality.
- 2M long-lived connections → a dedicated, horizontally scaled **WebSocket gateway** tier with a connection registry.

## 3. API design

Rider/driver apps use REST for commands and a WebSocket for real-time events. (See [API design](/fundamentals/api-design).)

```http
# Rider
POST /v1/fare-estimates            { pickup, dropoff, vehicle_types[] }
     → { estimates: [{ estimate_id, vehicle_type, fare, pickup_eta_s, surge, expires_at }] }

POST /v1/rides                     Idempotency-Key: <uuid>
     { estimate_id, payment_method_id }
     → 201 { ride_id, status: "MATCHING" }

GET  /v1/rides/{ride_id}           → { status, driver, vehicle, driver_location, eta_s, otp }
POST /v1/rides/{ride_id}/cancel    → 200 { cancellation_fee }
POST /v1/rides/{ride_id}/rating    { stars, comment }

# Driver
POST /v1/drivers/me/status         { status: "ONLINE" | "OFFLINE" }
POST /v1/offers/{offer_id}/accept  → 200 { ride_id } | 409 (offer expired / taken)
POST /v1/offers/{offer_id}/decline
POST /v1/rides/{ride_id}/arrived | /start { otp } | /complete

# WebSocket  wss://rt.example.com/v1/stream
driver → server : { type: "loc", lat, lng, heading, speed, ts }          every ~4s
server → driver : { type: "offer", offer_id, pickup, fare, expires_in_s }
server → rider  : { type: "driver_loc", lat, lng, eta_s } | { type: "ride_status", status }
```

Why an **estimate_id**: the quoted (upfront) fare and surge are locked for ~5 minutes, so the rider pays what they saw and the server doesn't trust a client-supplied price.

Why an **Idempotency-Key** on `POST /rides`: mobile retries on flaky networks must not create two rides.

## 4. Data model & database choices

### Core entities

```sql
-- Relational (PostgreSQL), sharded by city_id
riders   (rider_id PK, name, phone, rating, default_payment_id, created_at)
drivers  (driver_id PK, city_id, name, phone, vehicle_id, rating,
          status  -- OFFLINE | AVAILABLE | OFFERED | ON_TRIP
         )
vehicles (vehicle_id PK, driver_id, type /*BIKE|AUTO|CAB*/, plate, model)

trips    (trip_id PK /*snowflake*/, city_id, rider_id, driver_id NULL,
          vehicle_type, status, pickup_geo, dropoff_geo,
          estimate_id, quoted_fare, final_fare, surge_multiplier,
          requested_at, assigned_at, started_at, completed_at,
          version INT)                       -- optimistic concurrency
trip_events (trip_id, seq, type, payload, created_at)   -- audit trail
outbox   (id, aggregate_id, event_type, payload, created_at, published_at)

-- Payments (separate PostgreSQL, separate service)
payments (payment_id PK, trip_id UNIQUE, rider_id, amount, currency, method,
          status, psp_reference, idempotency_key UNIQUE)
ledger_entries (entry_id, payment_id, account /*rider, driver, platform, tax*/, debit, credit)
```

```text
-- In-memory (Redis), partitioned by city
driver:loc:{driver_id}   → { lat, lng, heading, ts, status, vehicle_type }   TTL 30s
cell:{h3_res9}:{type}    → SET of driver_ids (or Redis GEO sorted set per city)
offer:{driver_id}        → trip_id   (SET NX EX 15)   -- one outstanding offer per driver
surge:{h3_res7}          → multiplier                     TTL 2 min
estimate:{estimate_id}   → quoted fare snapshot           TTL 5 min
conn:{user_id}           → ws gateway node id
```

### Why each store (and why not the alternatives)

| Data | Choice | Why | Rejected alternative & why |
|---|---|---|---|
| Trips, drivers, riders | **PostgreSQL**, sharded by `city_id` (Citus/Vitess-style or app-level) | State machine + assignment need ACID transactions and conditional updates; ~1k writes/s is modest; rich querying for support/ops | **Cassandra**: no multi-row transactions; "assign driver only if still available" becomes painful. **MongoDB**: possible, but we gain nothing over Postgres here |
| Current driver locations | **Redis** (GEO sets or H3-cell sets), per-city shards, replicas | 250k updates/s, data is ephemeral and tiny (100 MB), sub-ms nearby queries; TTL auto-removes offline drivers | **PostGIS**: great spatial queries but cannot absorb 250k updates/s with WAL + vacuum. **Cassandra**: durable writes we don't need; no native nearby search |
| Location history | **Kafka → object storage (Parquet) / Cassandra** | Append-only, huge, needed for disputes, ETA model training, analytics; not on the hot path | Keeping it in the trips DB would bloat the OLTP database |
| Events between services | **Kafka** | High throughput, partition by `driver_id`/`trip_id` keeps order, many consumers (tracking, surge, analytics, payments), replay | **RabbitMQ/SQS**: no replay, weaker fan-out to many independent consumers ([details](/fundamentals/message-queues-and-kafka)) |
| Payments & ledger | **PostgreSQL** (isolated) | Money: ACID, uniqueness constraints for idempotency, double-entry ledger, auditability | Any eventually-consistent store |
| Surge, estimates, offers, connection registry | **Redis** | Short-lived, high-QPS, TTL-native, atomic `SET NX` | DB round trips would add latency for no durability benefit |

## 5. High-level architecture

Open the **Reference design** tab to click through each component (with its *why / alternatives / trade-offs*) and step through the request flows.

```
Rider app ──REST──▶ API Gateway ──▶ Pricing ─▶ ETA/Routing ─▶ Maps provider
    │                    │            └─▶ Redis (surge, estimates)
    │                    ├──▶ Trip service ─▶ PostgreSQL (trips, outbox) ─CDC─▶ Kafka
    │                    │         └──▶ Matching ─▶ Redis geo index / offer locks
    │                    └──▶ Profiles                     └──▶ Notification ─▶ WS gateway / FCM
    └──WS──▶ WebSocket Gateway ◀── Notification (via conn registry + pub/sub)
Driver app ──WS──▶ WebSocket Gateway ──▶ Location service ─▶ Redis geo index
                                              └──▶ Kafka (driver-locations) ─▶ Surge (Flink), tracking, history
Kafka (trip events) ─▶ Payment service ─▶ PSP  /  Payments DB (ledger)
```

### Services

| Service | Responsibility | Scaling note |
|---|---|---|
| API Gateway | Auth (JWT), rate limiting, routing, request IDs | Stateless, autoscaled |
| WebSocket Gateway | Hold 2M connections; forward driver pings; push events | Stateful; least-connections LB; registry in Redis |
| Location service | Validate/filter GPS, update geo index, publish to Kafka | Partitioned by city; very high QPS, tiny CPU per msg |
| Pricing service | Fare estimate = route × rate card × surge; issues `estimate_id` | Cache-heavy; calls ETA service |
| ETA / Routing | Road-network distance & time; wraps external maps + ML correction | Cache by (cell→cell, time bucket) |
| Trip service | Trip state machine, the **source of truth**; outbox events | Sharded by city |
| Matching (dispatch) | Find candidates, rank, offer, handle timeouts | City-partitioned, in-memory, leader per city shard |
| Notification | Route a message to the right WS gateway or fall back to push/SMS | Stateless |
| Payment | Charges, refunds, ledger, driver payouts | Isolated (PCI scope), strongly consistent |
| Surge (stream job) | Demand/supply per H3 cell every ~1 min | Flink/Kafka Streams |

**Monolith or microservices?** In an interview present these as logical services. The ones with genuinely different scaling or risk — **location ingestion** (250k/s), **matching** (latency-critical, in-memory), **payments** (compliance) — are the strongest candidates to be separate deployables. See [monolith vs microservices](/fundamentals/microservices-vs-monolith).

## 6. Deep dive: location ingestion & nearby search

1. Driver app sends `{lat, lng, heading, speed, ts}` every ~4 s over the WebSocket (fewer handshakes than REST, and the same connection receives offers). Adaptive frequency: slower when stationary, faster when on a trip.
2. Gateway forwards to the **Location service** (partitioned by city).
3. Location service:
   - Drops out-of-order/implausible points (teleporting 5 km in 4 s).
   - Updates `driver:loc:{id}` and moves the driver between H3 cells if the cell changed (TTL 30 s — a driver who stops sending disappears automatically).
   - Publishes to Kafka topic `driver-locations`, **key = driver_id** (ordering per driver).
4. **Nearby query** for a rider at P: compute `h3(P, res 9)` (~170 m hexagons), take the **k-ring** (rings of neighbours) and read candidate drivers per cell; widen k until enough candidates are found. Filter by `status = AVAILABLE` and vehicle type.
5. **Rank by ETA, not distance** — a driver 500 m away across a river or on a flyover can be 10 minutes away. Call the ETA service for the top ~10–20 candidates.

**Why H3 / geohash cells instead of a quadtree?** Drivers move constantly; a quadtree would be rebalanced continuously. Fixed cells make an update an O(1) "remove from old cell, add to new cell". Hexagons give equal-distance neighbours, which keeps k-ring searches uniform. Redis GEO (`GEOSEARCH`) is a perfectly good simpler answer. Full comparison: [geospatial indexing](/fundamentals/geospatial-indexing).

**Why in memory and not durable?** If a Redis shard dies, its replica takes over; even with total loss, every online driver re-sends position within 4 s — the index **self-heals**. Paying for durable writes at 250k/s buys us nothing.

## 7. Deep dive: matching without double assignment

```
Rider requests ─▶ Trip(status=MATCHING) ─▶ Matching:
  candidates = nearby(AVAILABLE, vehicle_type) ranked by ETA
  for driver in candidates:
      if SET offer:{driver} trip NX EX 15:      # atomic: driver has no other offer
          push offer to driver; wait ≤ 15 s
          if accepted and assign(trip, driver) succeeds: done
          else: DEL offer:{driver}; continue
  expand radius / retry; after ~60 s → NO_DRIVERS_FOUND
```

**The assignment itself is a single ACID transaction with conditional updates** (the source of truth is Postgres, not Redis):

```sql
BEGIN;
UPDATE drivers SET status = 'ON_TRIP'
 WHERE driver_id = $d AND status IN ('AVAILABLE','OFFERED');      -- 1 row or abort
UPDATE trips SET driver_id = $d, status = 'DRIVER_ASSIGNED', assigned_at = now(), version = version + 1
 WHERE trip_id = $t AND status = 'MATCHING';                       -- 1 row or abort
INSERT INTO outbox (...) VALUES (... 'DriverAssigned' ...);
COMMIT;
```

If either update touches 0 rows (driver took another trip, rider cancelled), roll back and return **409** to the driver app. This is optimistic concurrency — no long-held locks, and correctness doesn't depend on the Redis lock (which only prevents *wasted* concurrent offers).

Keep driver + trip for the same city on the **same shard** (shard by `city_id`) so this is a single-shard transaction — no 2PC.

### Matching strategies (trade-offs)

| Strategy | How | Pros | Cons |
|---|---|---|---|
| **Greedy nearest (sequential offers)** | Offer to best candidate, then next | Simple, fast for the rider | Locally optimal; one slow decliner adds 15 s |
| **Parallel offers (broadcast to top N)** | First to accept wins | Faster acceptance | Drivers see offers vanish → bad driver UX; more contention |
| **Batched global matching** | Collect requests for ~2 s per city, solve assignment (min total ETA, bipartite matching) | Better global efficiency, fewer long pickups | Adds a small fixed delay; more complex; used by large platforms at scale |

Good interview answer: start greedy with short offer timeouts; mention batching as the scale optimisation.

### Why is matching city-partitioned?

Trips never cross cities at the matching step, so each city (or sub-region of a mega-city) is an independent shard with its own in-memory state and leader. That gives locality, failure isolation (Mumbai's outage doesn't affect Pune), and linear scaling by adding shards.

## 8. Trip lifecycle (state machine)

```
REQUESTED → MATCHING → DRIVER_ASSIGNED → DRIVER_ARRIVED → IN_PROGRESS → COMPLETED → PAID
                │              │                │
                ▼              ▼                ▼
        NO_DRIVERS_FOUND   CANCELLED_BY_RIDER / CANCELLED_BY_DRIVER
```

- Every transition is a **conditional update** (`WHERE status = <expected>`), so duplicate or out-of-order requests are harmless (idempotent).
- Each transition writes an **outbox** row in the same transaction; a CDC relay publishes it to Kafka `trip-events` (key = `trip_id`). This avoids the dual-write problem.
- **Start-of-trip OTP** (common in India): rider shares a 4-digit PIN, driver enters it to move to `IN_PROGRESS` — prevents the wrong person getting in.
- A **sweeper job** handles stuck states (e.g. `MATCHING` older than 2 min → `NO_DRIVERS_FOUND`, notify rider).

## 9. Deep dive: live tracking & notifications

- While a trip is active, the location stream consumer looks up `active_trip:{driver_id}` → rider_id and pushes `driver_loc` to the rider.
- **Routing a push to the right socket:** `conn:{user_id} → gateway node` in Redis; publish to that node's channel (Redis Pub/Sub or a per-gateway Kafka topic). The gateway writes to the socket.
- Rider offline/backgrounded → **APNs/FCM push**; critical messages (driver arrived) can fall back to **SMS**.
- Clients reconnect with exponential backoff + jitter; on reconnect they fetch `GET /rides/{id}` to resync (the WebSocket is a *hint* channel, the REST API is the source of truth).
- Clients can **interpolate** (dead-reckoning with heading/speed) between 4 s updates for smooth car movement.

**Why WebSocket and not polling / SSE?** Drivers both send (locations) and receive (offers), so we want bidirectional; polling 2M clients every 2 s is ~1M req/s of mostly empty responses. SSE would work for riders (server → client only) — a reasonable simplification. See [real-time options](/fundamentals/networking-osi).

## 10. Pricing & surge

```
fare = max(min_fare, base + per_km × route_km + per_min × route_min) × surge(cell, time) + taxes/fees
```

- **Route km/min** come from the ETA/routing service (cached by origin-cell → destination-cell → time-of-day bucket).
- **Surge**: a stream job (Flink / Kafka Streams) consumes `ride-requests` (demand) and `driver-locations` (supply), aggregates per H3 cell (res ~7, ~5 km²) over sliding 2–5 min windows, and writes multipliers to Redis. Smooth across neighbouring cells and over time to avoid flapping.
- **Upfront price** is snapshotted into `estimate:{id}` (TTL 5 min) and copied to the trip on request — the final fare only changes if the route changes materially.
- **Degradation:** if surge data is missing, use multiplier 1.0 (or last known) — never block ride requests on surge.

## 11. Payments

- On request: optionally **pre-authorise** (hold) the estimated amount on card/wallet.
- On `TripCompleted` event, the **Payment service** captures the final amount with the PSP using **idempotency key = trip_id**, so retries or duplicate events never double-charge.
- Record a **double-entry ledger**: rider debit; driver earnings, platform commission, tax credits. Ledgers are append-only and auditable.
- PSP down? The trip is still completed; payment is retried asynchronously with backoff; rider sees "payment pending". This is a **saga** — compensations include releasing holds on cancellation. ([Saga pattern](/fundamentals/message-queues-and-kafka))
- **Cash rides** (Rapido/Ola): no PSP call; driver owes commission → reconciled against payouts.
- Driver **payouts** are a daily/weekly batch from the ledger.

## 12. Scaling, sharding & multi-region

| Concern | Approach |
|---|---|
| Location writes 250k/s | Partition by city; Redis cluster per region; Kafka with many partitions keyed by driver_id |
| Trips DB growth | Shard by `city_id` (big cities sub-sharded by H3 region); keep driver+trip co-located; archive completed trips > 90 days to cold storage |
| Read traffic (trip status) | Read replicas + Redis cache; WebSocket pushes reduce polling |
| WebSocket connections | 40+ gateway nodes, least-connections LB, graceful drain on deploy |
| Multi-region | Cell-based architecture: each region serves its own cities end-to-end; users routed by GeoDNS; profiles replicated globally, trips stay in-region |
| Hot spots | Airports/stadiums: smaller H3 resolution, dedicated queueing (airport FIFO lots), pre-scaled shards for events |
| Global IDs | Snowflake-style `trip_id` generated in-service ([unique IDs](/fundamentals/unique-id-generation)) |

## 13. Failure scenarios

| Failure | Impact | Mitigation |
|---|---|---|
| Redis geo shard dies | Nearby search for one city briefly degraded | Replica promotion; index self-heals within one ping interval |
| WebSocket gateway node dies | ~50k clients disconnected | Clients reconnect to other nodes; registry updated; REST resync |
| Matching instance crashes mid-offer | Trip stuck in MATCHING | Offer lock TTL expires; sweeper re-enqueues; idempotent assignment |
| Driver accepts after timeout | Possible double booking | Conditional update returns 409; driver sees "offer expired" |
| Rider retries "Request ride" | Duplicate trips | Idempotency key on POST /rides |
| Kafka consumer lag | Stale tracking/surge | Autoscale consumers to partition count; alert on lag; surge falls back to last value |
| Maps provider down / slow | No ETA/fare | Cached route estimates; straight-line × city factor fallback; circuit breaker |
| PSP outage | Payments fail | Async retry with idempotency key; trip still completes |
| Region outage | City cluster down | Failover to standby region (async replicated trips DB: small RPO) |

## 14. API versioning & contracts

Mobile apps can't be force-updated overnight; a driver on a two-year-old app still needs to complete trips. So the API is a **contract**.

| Practice | How we apply it | Why |
|---|---|---|
| **URL versioning** | `/v1/rides`, later `/v2/rides` | Explicit, cacheable, easy to route at the gateway. Header versioning (`Accept: application/vnd.rides.v2+json`) is cleaner but harder to debug and cache |
| **Additive changes only** within a version | New *optional* fields; never rename, remove or change the meaning of a field | Old clients ignore fields they don't know |
| **Breaking change → new version** | Run v1 and v2 side by side; the gateway routes by path | Old apps keep working while new ones migrate |
| **Deprecation policy** | `Deprecation` and `Sunset` headers, per-version usage metrics, force-upgrade screen only below a minimum version | Retire versions with data, not guesses |
| **Versioned events** | WebSocket and Kafka messages carry `{ type, v, payload }`; schemas live in a registry (Avro/Protobuf) with compatibility checks | Producers and consumers deploy independently |
| **Idempotency keys** | Required on `POST /rides`, payment captures keyed by `trip_id` | Retries on flaky networks never duplicate side effects |
| **Pagination** | Cursor-based for trip history | Stable under inserts, uses the index |

> Say it: *"We version under /v1 and only make additive changes. A breaking change becomes /v2 while v1 keeps serving old apps, and we retire v1 when usage metrics say it's safe."*

## 15. Resilience playbook (what happens when things fail)

| Technique | Where | What it prevents |
|---|---|---|
| **Timeouts** on every network call | All service-to-service calls, maps, PSP | One slow dependency holding all threads |
| **Retries with exponential backoff + jitter** | Idempotent calls only; clients, consumers | Synchronised retry storms |
| **Circuit breaker + fallback** | ETA/maps (cached ETA), surge (1.0×), payments (pending state) | Cascading failure from a sick dependency |
| **Bulkheads** | Separate connection pools per dependency | Maps outage starving trip DB connections |
| **Idempotent consumers + DLQ** | Kafka consumers, payment capture | Duplicates from at-least-once delivery; poison messages blocking a partition |
| **Lease/TTL recovery** | Offer locks (15 s), connection registry, geo index entries | Crashed processes leaving stuck state |
| **Sweepers** | Trips stuck in MATCHING / payments stuck PENDING | Silent stuck workflows |
| **Graceful degradation** | No surge data → 1.0×; no ETA → estimate; no push → SMS | Total outage when a non-critical part fails |
| **Load shedding** | Gateway returns 429/503 early under overload | Collapse under a spike |

## 16. Observability & automation

- **Metrics** — RED per service (rate, errors, duration) plus product metrics: match rate, p99 time-to-match, offer acceptance rate, location lag, payment failure rate, Kafka consumer lag, WebSocket connection count.
- **Logs** — structured JSON with a request ID from the gateway, centralised, PII scrubbed.
- **Traces** — OpenTelemetry spans from gateway → trip → matching → notification show where a slow match spent its time.
- **Alerts** — on SLO burn (p99 match > 10 s, match failures > 2%) rather than CPU spikes.
- **Automation** — CI/CD with canary releases and automatic rollback, infrastructure as code, autoscaling on real signals (request rate, connection count, consumer lag), scheduled pre-scaling for known peaks (rush hour, festivals), and regular failover drills.

## 17. Security

- TLS at the edge, mTLS between services; JWTs validated once at the gateway.
- Least-privilege service accounts; secrets in a vault, never in code.
- PII (phones, documents) encrypted at rest; masked phone numbers for rider–driver calls.
- Card data never touches our servers — the PSP tokenises it, keeping PCI scope small.
- Fraud and abuse: rate limits, device attestation, GPS-spoofing checks, anomaly detection on cancellations and payouts.

## 18. Scaling checklist, applied

Open the **Design** tab and pick **Design checklist** to see each item highlighted on the diagram.

| Principle | In this design |
|---|---|
| Stateless web tier | Gateways and services hold no session state; WebSocket gateways are the explicit exception with a registry |
| Load balancers | L7 for REST, L4 least-connections for WebSockets |
| Redundancy at every tier | Three zones, DB standby, Kafka RF=3, Redis replicas, standby matching leader per city |
| Database replication | Sync standby + async read replicas; read-your-writes for authors |
| Cache tier | Surge, estimates, profiles, live locations, offer locks |
| CDN | Map tiles, images, app bundles |
| Multiple data centres | Cell-based regions, GeoDNS, async DR replica |
| Message queue | Kafka for locations and trip events; consumers scale independently |
| Shard the data tier | Trips by city; geo index and matching by city |
| Resharding / hot keys | Logical shards; airports & stadiums get finer cells and queues |
| Joins & denormalisation | Trip row copies driver/vehicle fields; analytics joins in the warehouse |
| Split into services | Location, matching and payments separate; the rest can start together |
| Monitor & automate | RED + product metrics, traces, SLO alerts, canaries with auto-rollback |

## 19. Trade-off summary

| Decision | Chosen | Alternative | Why chosen |
|---|---|---|---|
| Location store | In-memory Redis/H3, TTL | PostGIS / Cassandra | 250k ephemeral writes/s; self-healing; sub-ms queries |
| Trip store | PostgreSQL sharded by city | Cassandra / DynamoDB | ACID conditional updates for assignment & state machine |
| Assignment safety | Conditional UPDATE in one transaction (+ Redis offer lock for efficiency) | Distributed lock only | DB is source of truth; locks can expire/split-brain |
| Real-time channel | WebSocket | Polling / SSE | Bidirectional; avoids ~1M empty polls/s |
| Service comms | Sync for request path; Kafka events + outbox for side effects | All sync / dual writes | Decoupled consumers, replay, no lost events |
| Matching | Greedy with short offer timeouts → batched at scale | Broadcast offers | Driver UX + simplicity; batching improves efficiency later |
| Consistency | CP for assignment/payments, AP for locations/surge/ETA | One model everywhere | Pay for consistency only where correctness needs it |
| Partitioning | By city / region (cell-based) | Hash by trip_id | Matching locality, single-shard transactions, blast-radius isolation |

## 20. Follow-up questions to prepare

- How would you add **ride pooling**? (Matching becomes a routing/insertion problem; trip ↔ multiple riders.)
- How do you **prevent GPS spoofing**? (Plausibility checks, device attestation, server-side map matching.)
- How do you compute an **accurate ETA**? (Road graph + live traffic + ML correction trained on location history.)
- How would you handle a **stadium event** with 50k simultaneous requests? (Pre-scale, queue requests, pickup zones, surge.)
- How do drivers get **heat maps** of demand? (Aggregated surge/demand per H3 cell pushed to drivers.)
- What metrics would you alert on? (Match rate, p99 time-to-match, offer acceptance rate, location lag, WS connection count, payment failure rate.)

## 21. India-specific notes (Rapido / Ola)

- **Bike taxis and autos**: different rate cards, smaller pickup radius, helmet/OTP flows.
- **Cash-heavy**: commission reconciliation and driver wallet balances.
- **Low-end devices & patchy networks**: tiny payloads, adaptive location frequency, HTTP/3 or aggressive reconnects, offline queueing of driver actions with idempotency keys.
- **Regulation**: data residency (keep data in-country region), surge caps in some states — surge service must enforce per-city caps.

## 22. Don't present the final picture — grow it

The reference diagram is where a **good 45 minutes ends**, not where it starts. If you open with Kafka, H3, Flink and an outbox, it sounds rehearsed — and the interviewer can't see you *reason*. Draw it in three passes and say out loud why each pass is needed:

| Pass | What's on the board | What breaks, so you move on |
|---|---|---|
| **v0 — works for one city** | Apps → API → one Trip service → PostgreSQL. Drivers `POST` location every 4s; "nearby" is a bounding-box SQL query; rider polls trip status. | 250k location writes/s and a geo query per request crush the DB; polling is ~1M empty requests/s. |
| **v1 — real-time** | Location moves to an in-memory geo index (Redis/H3) with TTL; WebSocket gateway for both apps; Matching becomes its own service; conditional `UPDATE` for assignment. | Side effects (notify, pay, analytics) are dual writes; one bad city hurts all cities. |
| **v2 — production** | Outbox → Kafka for trip events; Payments isolated; surge as a stream job; city-partitioned cells; observability. | This is the reference design — now point at its weak spots (next section). |

Phrases that make it sound like thinking, not recall:

- "Let me start with the simplest thing that works and break it with the numbers."
- "This is fine at 1k rides/day. At our estimate it falls over here — so I'll change *only* this box."
- "I'm choosing X; the cost is Y. If you tell me Y matters more, I'd switch to Z."

## 23. Where this design is weak (say it before they're asked)

Every real system has a list like this. Naming two or three — with a direction to fix them — is the "10%" that makes the other 90% believable. Don't fix them all; pick the ones the interviewer seems interested in.

| Gap | Why it hurts | Direction for v3 |
|---|---|---|
| **Greedy matching is locally optimal** | Giving rider A the nearest driver can leave rider B (30s later) with a 12-min pickup. City-wide wait time goes up at peak. | Batch requests for 2–5s in dense cells and solve a min-cost assignment; stay greedy in sparse areas where waiting is worse. |
| **Radius ≠ road distance** | The "nearest" driver is across a river, on a flyover, or facing the wrong way on a one-way. Quoted ETA is wrong from the first second. | Filter candidates by H3 ring, then re-rank the top N by road ETA. Cap the routing calls; it's the expensive step. |
| **Offers go to drivers who will decline** | Every decline burns the 10–15s offer timeout; the rider sees "finding a driver" loop. | Predict acceptance probability (history, destination, time of day) and rank by *expected* time-to-accept, not distance alone. |
| **Surge is reactive and oscillates** | Surge rises → drivers rush in → cell over-supplied → surge drops → they leave. Riders see prices jump minute to minute. | Smooth over a window, forecast demand (events, rain, office hours), and lock the quoted price for a few minutes. |
| **Geo index is one in-memory copy per city** | Lose the Redis primary and matching is blind until drivers ping again. | Replica + fast failover; the index self-heals within one ping interval, so say so — and alert on index size dropping. |
| **Driver goes offline mid-trip** | GPS gap → fare computed on half a route; rider disputes. | Fare = max(planned route, map-matched trace); flag gaps for reconciliation instead of charging blindly. |
| **Cash trips don't fit "pay after trip"** | Platform commission now sits with the driver; driver wallet goes negative. | Driver ledger with negative balance limits; auto-deduct from next online payouts; block new cash trips past a threshold. |
| **Trips that cross city shards** | Airport in another district: pickup and drop live in different partitions. | Trip is owned by the pickup city's cell; drop city only reads. Document it as a rule, don't solve it generically. |
| **Fraud is a footnote** | GPS spoofing, fake trips between a colluding rider and driver to farm incentives. | Plausibility checks on speed/teleports, device attestation, graph analysis of repeated rider–driver pairs. |

### Q: What's the weakest part of your design?
Matching is greedy, so it optimises one request at a time. At peak in a dense area it raises average wait for everyone. I'd batch requests for a few seconds in high-demand cells and solve an assignment over the batch, and keep greedy where supply is thin. The trade-off is a few seconds of added latency for better global wait times.

### Q: If you had another hour, what would you build next?
Acceptance-aware ranking. Today an offer to a driver who usually declines that kind of trip costs 10–15 seconds. Predicting acceptance and ranking by expected time-to-accept cuts the "finding a driver" loop — the most visible failure for a rider.

## 24. The customer's view: pain points → system fixes

You have used these apps. Saying "as a rider, this annoys me — and here's which box on my diagram would fix it" shows **product sense**, which most candidates skip. Keep it to one or two examples in the interview; the rest are for follow-ups.

### Rider side

| Pain point | Root cause in the system | Fix (and where it lives) |
|---|---|---|
| Driver accepts, calls "where are you going?", then cancels | Driver sees the destination late, so they cherry-pick after accepting. | Show destination and earnings *in the offer*; track post-accept cancellation rate per driver and lower their offer ranking. *(Matching, Trip events → driver quality score)* |
| "3 min away" stays 3 min for 10 minutes | Stale or spoofed locations; ETA from straight-line distance. | Mark a driver stale if no ping in 15s and drop them from candidates; road-based ETA; show "last updated" on the car. *(Location service TTL, ETA service)* |
| Final fare ≠ estimate | Route changed, waiting time, toll — or a deliberate detour. | Upfront locked fare; recompute only on rider-initiated changes; detect route deviation on the location stream and auto-adjust. *(Pricing, stream job on driver-locations)* |
| Endless "finding a driver…" | Offers time out one by one; radius too small. | Widen radius in steps, offer a different vehicle type, show an honest wait estimate instead of a spinner. *(Matching, Notification)* |
| Money debited, ride never happened / UPI stuck "pending" | Payment and trip state got out of sync; no reconciliation. | Idempotency keys on every charge, a reconciliation job against the PSP, automatic reversal within a fixed SLA. *(Payment service, ledger)* |
| Support is a bot loop; refunds take days | Every complaint needs a human to read the trip. | Auto-resolve common cases from telemetry — e.g. driver's GPS never reached pickup → refund cancellation fee instantly. *(Trip history + rules engine)* |
| Feeling unsafe at night | No one notices when the car leaves the route. | Route-deviation and long-stop alerts, one-tap SOS, live trip sharing with a contact. *(Stream job on locations → Notification)* |
| Driver asks for cash or extra money | Cash trips are invisible to the platform after pickup. | In-app fare is the only fare shown to both; one-tap report that feeds the driver score. *(Ratings/quality)* |

### Driver side (the other customer)

| Pain point | Fix |
|---|---|
| Long unpaid drive to a pickup | Pay a pickup-distance component above a threshold; never offer pickups beyond X minutes. |
| Commission and incentives feel opaque | Per-trip earnings breakdown from the ledger, shown before and after the trip. |
| Unfair low ratings | Ignore ratings from riders who rate everyone low; let drivers flag a trip for review. |
| Wants to head home at end of shift | "Destination mode": only offer trips that move them toward a chosen point. |

> A marketplace has **two** customers. Mentioning the driver side at all is a bonus point — most candidates only design for the rider.

## Further reading

- *System Design Interview – An Insider's Guide* (Vol 1 & 2) by Alex Xu — the proximity service and nearby-friends chapters are directly relevant.
- Uber Engineering blog posts on H3, real-time dispatch (DISCO) and Schemaless.
- *Designing Data-Intensive Applications* by Martin Kleppmann — replication, partitioning, transactions.
