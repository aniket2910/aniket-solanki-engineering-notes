---
title: Time, Clocks & Ordering — NTP, Lamport, Vector Clocks, HLC & TrueTime
summary: Why "which happened first?" is hard across machines, how physical clocks drift and jump, monotonic vs time-of-day clocks, how skew silently loses writes and breaks leases, and the tools that order events safely — Lamport timestamps, vector clocks, hybrid logical clocks, Spanner's TrueTime, sequencers and per-key logs.
category: Distributed Systems
order: 85
---

## The problem: there is no single "now"

On one machine, ordering is free. Every event goes through one CPU and one clock, so "A happened before B" just means A's timestamp is smaller. Across machines that stops being true, because **each machine has its own clock, and no two clocks agree exactly.**

That would be a curiosity if systems didn't lean on time for correctness. They do, constantly:

| Use of time | What breaks when clocks disagree |
|---|---|
| **Last-write-wins (LWW)** conflict resolution | The write with the higher timestamp wins, so a node with a fast clock beats a genuinely newer write from a node with a slow clock |
| **Leases and locks** ("you're leader for 10 s") | The holder and the issuer measure the 10 s differently; two nodes can both believe they hold it |
| **Time-ordered IDs** (Snowflake, UUIDv7) | A clock that steps backwards can produce duplicate or out-of-order IDs ([unique IDs](/fundamentals/unique-id-generation)) |
| **Log and trace correlation** | Service B's log line appears "before" the request from service A that caused it |
| **Expiry** (tokens, caches, TTLs) | A token is rejected as expired, or accepted after it should have expired ([OAuth & JWT](/fundamentals/oauth-oidc-jwt)) |
| **Snapshot reads in distributed databases** | A read at "time T" misses a write that committed before T on a node whose clock was behind |

Leslie Lamport's 1978 paper *Time, Clocks, and the Ordering of Events in a Distributed System* reframed the question. In most cases you don't need to know *when* something happened; you need to know **what could have influenced what**. That idea, causality instead of wall time, runs through the rest of this page.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Time-of-day clock** (wall clock) | Seconds since an epoch, e.g. `Date.now()`, `clock_gettime(CLOCK_REALTIME)`. Can be stepped forwards or **backwards** by NTP or an operator. | Not safe for measuring durations. |
| **Monotonic clock** | A counter that only ever moves forwards, e.g. `performance.now()`, `CLOCK_MONOTONIC`. Meaningful only as a difference on one machine. | Not comparable across machines, and not a date. |
| **Clock skew** (offset) | The difference between two clocks' readings at the same instant | Not drift. Skew is a gap; drift is the rate at which a gap grows. |
| **Clock drift** | How fast a clock gains or loses relative to true time, in parts per million (ppm) | |
| **Happens-before** (→) | A → B if A and B are on the same process and A came first, or A is a send and B the matching receive, or by transitivity | Not "earlier in wall time". Two events can be ordered in wall time yet causally unrelated. |
| **Concurrent** (‖) | Neither A → B nor B → A: neither could have known about the other | Not "simultaneous". They might be seconds apart. |
| **Logical clock** | A counter that respects happens-before, with no link to real time | Not a physical clock substitute for TTLs or "within 5 minutes" |
| **Total order** | Every pair of events is ordered, and every node agrees on that order | Not necessarily causal or real-time, unless built that way |

## Physical clocks: how wrong they get

### Drift

Commodity servers keep time with a quartz oscillator whose frequency varies with temperature and manufacturing. Google's Spanner paper assumes a worst-case drift of **200 µs per second (200 ppm)** when bounding uncertainty. That works out to:

```
200 × 10⁻⁶ × 86,400 s/day ≈ 17 s per day
```

Typical drift is far smaller, but the point stands: an unsynchronised clock can be seconds off within a day, and you can't know how far without checking against something better.

### Synchronisation with NTP

**NTP** (Network Time Protocol) periodically asks a time server for the time and corrects for network delay by assuming the request and reply took equal time. Because that assumption is never exact, accuracy depends on the network:

| Setting | Typical accuracy |
|---|---|
| Inside a data centre, good local servers | About a millisecond or better |
| Over the public internet | Tens of milliseconds, worse on congested or asymmetric paths |
| PTP / hardware-timestamped cloud time services | Microseconds, where offered |
| A phone or laptop | Unknown. Users change clocks; devices sleep and resync late. |

NTP corrects a clock in two ways: **slewing** (running it slightly fast or slow until it converges) for small errors, and **stepping** (jumping it) for large ones. A step can move time **backwards**. A VM resumed after a pause, or a host that boots with a bad hardware clock, can jump by seconds or more.

### Leap seconds

Occasionally a leap second is inserted to keep UTC aligned with the Earth's rotation, giving a minute with 61 seconds. Systems that step the clock see the same second twice. The 2012 leap second triggered a Linux kernel bug that sent Java and MySQL processes into CPU spins across many companies. Google and AWS now **smear** the extra second, slowing their clocks slightly over 24 hours so time never repeats; the catch is that a smeared clock disagrees with a non-smeared one by up to half a second during the smear, so you mustn't mix the two. The international timekeeping bodies voted in 2022 to stop adding leap seconds by 2035.

## Time-of-day vs monotonic clocks

The rule is simple: **durations and timeouts use the monotonic clock; timestamps that leave the machine use the wall clock.**

| Task | Use | Node.js | Why |
|---|---|---|---|
| "Has this request taken over 2 s?" | Monotonic | `performance.now()`, `process.hrtime.bigint()` | An NTP step mid-request would give a negative or huge duration |
| Retry back-off, rate-limiter windows, lease countdowns | Monotonic | same | Same reason |
| `created_at` stored in the database | Wall clock, in **UTC** | `Date.now()`, `new Date().toISOString()` | Must be meaningful to other machines and people |
| Ordering events across machines | **Neither** on its own | Use a logical clock, version or sequencer | Wall clocks skew; monotonic clocks aren't comparable across machines |

Real incident shape: at the leap second at the end of 2016, Cloudflare's DNS service computed a duration by subtracting two wall-clock readings. Time went backwards, the duration came out negative, and code that assumed it couldn't be negative failed, taking down part of their DNS resolution. A monotonic clock would have made the bug impossible.

## Two dangers, worked through

### 1. Last-write-wins drops the newer write

Two replicas resolve conflicts by highest timestamp. Node A's clock is **150 ms fast**.

```
real time   Node A (clock +150 ms)               Node B (clock correct)
10:00:00.000  write x = "red"   stamped 10:00:00.150
10:00:00.100                                      write x = "blue"  stamped 10:00:00.100
replicate → both see two versions → keep the highest stamp → x = "red"
```

"blue" was written 100 ms *later* in real time, yet it's silently discarded. No error, no log line, just a lost update. Any database that uses timestamps for LWW (Cassandra's per-cell timestamps, for example) inherits this risk; it's why the [replication](/fundamentals/replication) page warns against blind LWW for data you care about. Fixes: avoid concurrent writers per key, use version vectors to detect concurrency, or use CRDTs that merge rather than pick.

### 2. A lease plus a pause

```
t = 0 s     Worker W1 acquires a 10 s lease on "nightly-payout"
t = 1 s     W1 checks: lease valid (9 s left), starts to write…
t = 1–15 s  W1 freezes in a 14 s garbage-collection pause
t = 10 s    Lease expires; W2 acquires it and starts writing
t = 15 s    W1 resumes mid-write, still believing its check from t = 1 s → two writers
```

No clock fix helps: even perfect clocks can't stop a process from pausing between "check" and "act". The fix is a **fencing token**, a number that increases with each lease grant, checked by the storage layer ([consensus & leader election](/fundamentals/consensus-and-leader-election)). Clock skew makes this worse in a second way: if W1's clock runs slow, it believes its lease lasts longer than the issuer does. Lease holders should therefore give up **early** by a safety margin, measured on their monotonic clock.

## Logical clocks: ordering without trusting time

### Lamport timestamps

Every process keeps one integer counter `C`.

1. Before each local event, `C = C + 1`.
2. When sending a message, attach `C`.
3. On receiving a message stamped `t`, set `C = max(C, t) + 1`.

Ties are broken by process ID, giving pairs like `(5, B)`.

```
A:  (1,A) ──send──────────────┐            (2,A)
B:            (1,B)           └─recv→ (3,B) ──send──┐
C:                                                  └─recv→ (4,C)
```

**What you get:** if A → B then `L(A) < L(B)`. Sorting all events by `(counter, process id)` gives a **total order that respects causality**, which is enough for things like a total order of lock requests.

**What you don't get:** the converse. `L(A) < L(B)` does **not** mean A happened before B; they may be concurrent. Lamport timestamps can't tell you "these two writes conflict". They also don't track real time, so they can't answer "did this happen before 10:00?".

### Vector clocks (and version vectors)

Each process keeps a **vector** with one counter per process.

1. On a local event, increment your own entry.
2. Send the whole vector with each message.
3. On receive, take the element-wise maximum, then increment your own entry.

Compare two vectors V and W:

| Relationship | Condition | Meaning |
|---|---|---|
| V → W | Every entry of V ≤ W, and at least one is < | V happened before W: W can overwrite V |
| W → V | The reverse | |
| V ‖ W | Some entries bigger in V, some bigger in W | **Concurrent**: a real conflict, keep both (siblings) |

Example: A writes the cart `[A:1, B:0]`; B, without seeing it, writes `[A:0, B:1]`. Neither dominates, so the store keeps both and the application merges them. That's exactly what Amazon's Dynamo did for shopping carts.

**The cost:** the vector grows with the number of writers. Databases bound it by keeping one entry per **replica** rather than per client (a *version vector*), and prune old entries, which risks false conflicts.

### Hybrid logical clocks (HLC)

An HLC timestamp is a pair: **(physical time, logical counter)**. Each node uses the larger of its own wall clock and the highest timestamp it has seen, and bumps the counter when physical time hasn't moved on. Result:

- It **respects causality** like a Lamport clock: a reply always gets a bigger timestamp than the request.
- It **stays close to wall time** (within the clock skew), so "read as of 10:00:00" means roughly what people expect.
- It fits in 64 bits, unlike a vector.

**CockroachDB** uses HLCs for transaction timestamps. It runs with a configured **maximum clock offset** (500 ms by default). A read at time T that finds a value stamped slightly after T, within that uncertainty window, can't tell whether the write really came first, so it restarts at a higher timestamp. Nodes that detect they've drifted beyond the bound relative to their peers shut themselves down rather than risk anomalies. MongoDB uses a similar hybrid "cluster time" for causal sessions.

## TrueTime: making uncertainty explicit

Google's Spanner takes a different approach: instead of pretending the clock is exact, the clock API **returns an interval.**

```
TT.now() → [earliest, latest]     true time is guaranteed to lie inside
uncertainty ε = half the width, typically a few milliseconds
```

Each data centre has time masters with **GPS receivers and atomic clocks**; machines poll them frequently and widen ε between polls by the assumed worst-case drift.

**Commit wait** turns that interval into a correctness guarantee:

1. A transaction picks commit timestamp `s = TT.now().latest`.
2. It **waits until `TT.now().earliest > s`**, which is roughly 2ε, so a few milliseconds.
3. Only then does it make the commit visible and reply.

After the wait, `s` is definitely in the past on every machine. So any transaction that starts after this one finishes will get a larger timestamp. That's **external consistency**: commit order by timestamp matches real-time order, which is linearizability for transactions ([CAP & consistency](/fundamentals/cap-pacelc-consistency)). The price is that every write waits out the uncertainty, which is why Google invested in hardware to keep ε small. (Commit wait overlaps with Paxos replication, so much of it is hidden.)

## Ordering strategies in practice

Most systems don't need clocks for ordering at all. They create order in one place:

| Strategy | How | Pros | Cons |
|---|---|---|---|
| **Single sequencer** | One node assigns increasing numbers (a DB sequence, a leader's log index) | Simple, total order | Throughput and availability bounded by one node, unless it's replicated by consensus |
| **Per-key ordering** | All events for a key go to one partition or owner (Kafka partitions, an actor per user) | Scales horizontally; order where it matters | No order across keys ([Kafka](/fundamentals/message-queues-and-kafka)) |
| **Total-order broadcast** | Every node delivers the same messages in the same order | Replicas stay identical (state-machine replication) | Equivalent to consensus: majority round trips ([consensus](/fundamentals/consensus-and-leader-election)) |
| **Database versions** | Each row carries a version or the commit's log position; writes compare-and-set on it | Exact and local | Only orders changes to that row |
| **Lamport / HLC timestamps** | Attach to every message | Cheap, causal | Lamport: no concurrency detection; HLC: still assumes bounded skew |
| **Vector clocks** | Attach a vector per object | Detect true conflicts | Size grows with writers |
| **TrueTime** | Bounded-uncertainty clock + commit wait | Global real-time order | Needs special hardware and pays the wait |

## Where it sits

- **In the storage layer:** sequence numbers, log positions, HLC or TrueTime commit timestamps, version vectors on replicated keys.
- **In the messaging layer:** partition offsets give per-key order; consumers use them for idempotency and deduplication ([change data capture](/fundamentals/change-data-capture)).
- **In services:** monotonic clocks for every timeout, retry and rate-limit window; UTC wall time only for display and audit fields.
- **At the edge:** client clocks are treated as **untrusted input**.

## When you reach for what

- **You need to measure a duration** → monotonic clock. Always.
- **Two writes to the same key might race** → a version column with compare-and-set, or a single owner per key. Not LWW by wall clock.
- **Replicas accept concurrent writes and you must not lose any** → version vectors or CRDTs.
- **Events must be processed in order per entity** → partition by entity ID.
- **You need global, real-time order across shards** → a database that provides it (Spanner, CockroachDB) and accept the latency, or a single sequencer if throughput allows.
- **You just want logs to line up** → propagate a trace ID and parent span; don't rely on timestamps across services ([observability](/fundamentals/reliability-and-observability)).

## Practical rules

1. **Never trust wall clocks across machines for correctness.** Use them for display, audits and rough TTLs, with margins.
2. **Let the database version things.** A `version` column incremented on every update, or the commit log position, is exact.
3. **Store UTC**, convert to the user's zone only at display time.
4. **Mobile and browser clocks are unreliable.** Users set them wrong, and offline devices sync late. Record **both** `client_time` (what the user saw, useful for their own timeline) and `server_received_at` (trusted for ordering, rate limits and fraud checks) ([mobile clients](/fundamentals/mobile-clients)).
5. **Monitor clock offset** on every server and alert well before it nears the bound your systems assume.
6. **Add safety margins to leases and token expiry**, and pair leases with fencing tokens.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "NTP keeps all our servers in sync." | It keeps them *close*, typically within milliseconds in one data centre, with no hard guarantee. A misconfigured or partitioned node can drift far further. |
| "Timestamps tell us which write happened first." | Only if the skew is smaller than the gap between the writes. Within that window, LWW can keep the older write. |
| "Time never goes backwards." | Wall clocks are stepped back by NTP, leap seconds and VM migrations. Only monotonic clocks are guaranteed not to. |
| "Lamport timestamps detect conflicts." | They give a total order consistent with causality but can't distinguish "before" from "concurrent". Vector clocks can. |
| "Spanner has perfectly synchronised clocks." | It has clocks with a **known bound** on error, and it waits out that bound on every commit. |
| "Logical clocks replace wall clocks." | They order events but know nothing about real time, so they can't implement "expire after 5 minutes". |
| "Use `Date.now()` to time a request." | Use `performance.now()` or `process.hrtime`. A clock step during the request corrupts the measurement. |

## Where it's used

| Feature | Technique |
|---|---|
| Cross-shard transactions with real-time order | TrueTime + commit wait (Spanner) |
| Distributed SQL snapshot reads | HLC with an uncertainty window (CockroachDB); hybrid cluster time (MongoDB) |
| Shopping cart that never loses an item | Version vectors and sibling merge (Dynamo, Riak) |
| Per-cell conflict resolution | Wall-clock LWW timestamps (Cassandra), with its skew caveat |
| Ordered events per user or order | Kafka partition keyed by entity ID |
| Replicated state machines | Raft log index and term as the order |
| Time-sortable IDs | Snowflake / UUIDv7, with backwards-clock detection |
| Collaborative editing | Lamport-style counters inside CRDT sequence types |

## Interview questions

### Q: Why can't you just use timestamps to order events across servers?
Each server's clock is off by some unknown skew, typically milliseconds but sometimes far more, and clocks can jump backwards. If two events are closer together than the skew, their timestamps may be in the wrong order. Use a sequencer, per-key ordering, version numbers or a logical clock when order affects correctness.

### Q: Why, from first principles, do Lamport timestamps respect causality but not detect concurrency?
Every message carries the sender's counter, and the receiver jumps past it, so anything causally after an event must have a bigger number. But the counter is one integer squeezed from a partial order into a total one: two unrelated events still get different numbers, and the number alone can't say whether one could have seen the other. Detecting that needs per-process information, which is what a vector clock stores.

### Q: Walk me through how last-write-wins can lose a newer write.
Node A's clock runs 150 ms fast. A writes "red" at real time 0 and stamps it +150 ms. Node B writes "blue" 100 ms later and stamps it +100 ms. When the replicas merge, "red" has the higher timestamp and wins, so the later write is silently discarded.

### Q: What's the difference between a monotonic and a time-of-day clock, and when do you use each?
A time-of-day clock gives a date and can be stepped backwards or forwards; a monotonic clock only moves forwards but is meaningful only as a difference on one machine. Use monotonic for timeouts, durations and lease countdowns, and the wall clock, in UTC, for timestamps you store or show.

### Q: How does Spanner achieve external consistency?
TrueTime returns an interval guaranteed to contain the true time, with uncertainty of a few milliseconds from GPS and atomic clock references. A transaction takes the interval's latest bound as its commit timestamp and waits until that moment has definitely passed before acknowledging. So any transaction that starts afterwards gets a larger timestamp, and timestamp order matches real-time order.

### Q: What's a hybrid logical clock, and why does CockroachDB use one?
It combines the wall clock with a logical counter: it never goes below the largest timestamp seen and increments the counter when wall time hasn't advanced. It preserves causality like a Lamport clock while staying close to real time, without special hardware. CockroachDB pairs it with a maximum-offset bound and restarts reads that land in the uncertainty window.

### Q: A mobile app sends events with the phone's timestamp. What can go wrong, and what do you do?
Users can set the clock to anything, and offline devices upload hours later, so ordering, rate limits or "posted at" times based on it can be wrong or abused. Record both the client time, for the user's own timeline, and the server-received time, which is trusted for ordering, fraud checks and expiry.

### Q: A lease holder pauses for 15 s with a 10 s lease. How do you stay correct?
Nothing on the holder's side can prevent the pause, so the protected resource must enforce it: each lease comes with a monotonically increasing fencing token, and the storage rejects writes carrying a token older than the newest it has seen. The holder should also stop work early by a margin, measured on its monotonic clock.

## Interview soundbites

- "I never use wall-clock timestamps across machines for correctness. Ordering comes from the partition offset or a version column."
- "Timeouts use the monotonic clock. A wall clock can step backwards mid-request."
- "Last-write-wins by timestamp silently loses writes under skew, so for carts I'd use version vectors or a CRDT."
- "Spanner doesn't have perfect clocks. It has bounded uncertainty and waits it out on every commit."
- "Client timestamps are user input. We store them, but order by server-received time."

## Further reading

- Leslie Lamport, *Time, Clocks, and the Ordering of Events in a Distributed System* (CACM 1978).
- Colin Fidge (1988) and Friedemann Mattern (1989), the original papers on vector time.
- Kulkarni, Demirbas et al., *Logical Physical Clocks and Consistent Snapshots in Globally Distributed Databases* (2014): hybrid logical clocks.
- Corbett et al., *Spanner: Google's Globally-Distributed Database* (OSDI 2012): TrueTime and commit wait.
- David Mills, *Computer Network Time Synchronization: The Network Time Protocol* (book).
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 8 (Unreliable Clocks) and ch. 9 (Ordering Guarantees).
- Related: [Replication](/fundamentals/replication), [Consensus & leader election](/fundamentals/consensus-and-leader-election), [Distributed transactions](/fundamentals/distributed-transactions), [Unique IDs](/fundamentals/unique-id-generation).
