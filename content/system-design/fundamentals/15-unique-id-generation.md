---
title: Unique ID Generation
summary: Why IDs get hard once you shard, and how each scheme works and fails — auto-increment, cached sequences and hi-lo blocks, ticket servers, UUIDv4 vs UUIDv7 and ULID, Snowflake, and Instagram-style IDs — plus index locality, enumeration risks and clock skew.
category: Distributed Systems
order: 86
---

## The problem: IDs are easy until you have more than one database

On a single database, IDs are a non-problem. `id BIGSERIAL PRIMARY KEY` gives 1, 2, 3, … : unique, compact, and in insertion order. The database is the single authority, so it can't hand the same number out twice.

Things break when you outgrow that single authority:

| Change | What goes wrong |
|---|---|
| **Sharding** | Shard 1 and shard 2 both issue `id = 42`. Two different orders now have the same ID, and anything that merges data (analytics, search, cross-shard queries) gets confused. |
| **Multi-region writes** | Each region's leader can't wait for a central counter 150 ms away on every insert |
| **IDs needed before the insert** | A mobile client creating a draft offline, or a service publishing an event before the row lands, needs the ID up front |
| **Very high write rates** | A single counter becomes a hot spot: every insert in the company contends on one row or one sequence |
| **Public URLs** | `/orders/1043` tells a competitor you've had about a thousand orders, and invites someone to try `/orders/1042` |

So in a distributed system an ID scheme has to answer: **who guarantees uniqueness, without a global round trip on every insert?** Every option below is a different answer: one central counter handing out blocks, randomness so large that collisions are negligible, or a structured number where each generator owns its own slice of the space.

## Requirements to clarify

| Question | Why it matters |
|---|---|
| **Unique where?** Per table, per tenant, or globally? | Global uniqueness rules out per-shard auto-increment |
| **Sortable by time?** | Feeds, pagination and "newest first" queries get cheap if IDs sort by creation time |
| **Size?** 64-bit or 128-bit? | 64-bit fits a `BIGINT`, halves index size and is friendlier to caches and joins |
| **Coordination allowed?** | Can the generator call a central service, or must it work offline? |
| **Guessable?** | Public-facing IDs shouldn't reveal volume or invite enumeration |
| **Throughput?** | Thousands per second is easy; millions per second rules out a single central counter |

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Unique** | No two entities ever get the same ID within the chosen scope | Not "unlikely to collide" unless you accept a probabilistic guarantee (UUIDv4) |
| **Monotonic** | Each new ID is greater than the previous one *from the same generator* | Not globally ordered across generators |
| **k-sortable (roughly time-ordered)** | IDs sort approximately by creation time, within the clock skew between generators | Not a strict global order |
| **Gapless** | Every integer is used, with no holes | Almost no scheme guarantees this, including database sequences |
| **Opaque** | The ID reveals nothing about time, volume or origin | Snowflake and UUIDv7 IDs are *not* opaque: both embed a timestamp |

## Option 1: database sequences, and making them scale

### Auto-increment

The database keeps a counter. Simple, compact, ordered, and fine until one database can't take all the writes. Two facts surprise people:

- **Sequences have gaps.** A rolled-back transaction doesn't return its number, and PostgreSQL sequences with `CACHE` lose the unused cached values on a crash. Never use an ID as a count of rows or a gapless invoice number.
- **Order of IDs isn't commit order.** Transaction A takes id 100, transaction B takes 101 and commits first. A reader polling `WHERE id > last_seen` can skip 100 forever. Use a commit-ordered log ([CDC](/fundamentals/change-data-capture)) for that.

### Step per shard

Give shard k the numbers k, k + N, k + 2N, … (MySQL `auto_increment_increment` and `auto_increment_offset`). No coordination, but adding a shard means renumbering the step, and IDs aren't time-ordered across shards.

### Ticket servers

Flickr's well-known 2010 design: two dedicated MySQL servers whose only job is to hand out IDs, one issuing odd numbers and one even, with clients alternating between them. Simple and numeric, but every insert needs a network call to the ticket server unless you batch.

### Hi-lo and block allocation

Instead of asking for one ID at a time, ask for a **block**:

```
App server boots → asks the central sequence for the next block → gets block 7
Block size 1,000 → this server owns IDs 7,000 … 7,999
Hands them out from memory; at 7,999 it fetches a new block
```

One central round trip per 1,000 IDs instead of per ID, and the central counter only needs to be durable, not fast. Hibernate's `hilo` and `pooled` optimisers and PostgreSQL's sequence `CACHE` option work the same way. Trade-offs: IDs are only roughly ordered (server A may still be using block 7 while server B is on block 9), and a crash wastes the rest of a block.

## Option 2: UUIDs and ULIDs

A **UUID** is 128 bits. RFC 4122 (2005) defined the classic versions, and **RFC 9562** (2024) added time-ordered versions 6, 7 and 8.

### UUIDv4: random

```
xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx      122 random bits + 6 version/variant bits
```

No coordination at all: any process, phone or browser can generate one. Collisions are negligible in practice: you'd need about **2.7 × 10¹⁸** UUIDs for a 50% chance of a single collision (the birthday bound for 122 bits), provided the random number generator is cryptographically sound. Weak or badly seeded generators, for example in cloned VMs, are the real collision risk.

The costs are size (16 bytes, twice a `BIGINT`, and 36 characters as text) and **randomness in the index**, explained below.

### UUIDv7: time-ordered

```
| 48 bits Unix time in ms | 4 bits version (7) | 12 bits random | 2 bits variant | 62 bits random |
```

The leading timestamp means newer IDs sort after older ones, so inserts go to the end of the index. Still no coordination, and still 74 random bits per millisecond, so collisions remain negligible. This is the default choice today for a 128-bit primary key, and PostgreSQL 18 added a built-in `uuidv7()` function.

### ULID

```
| 48 bits time in ms | 80 bits random |   → 26 characters of Crockford base32, e.g. 01HV3K8Q2Z…
```

A ULID predates UUIDv7 and has the same idea: a time prefix plus randomness, 128 bits, lexicographically sortable as a string, and more compact as text than a hyphenated UUID. Choose UUIDv7 if your database has a native UUID type; ULID is convenient when IDs are mainly strings (URLs, logs, object keys).

## Option 3: Snowflake, step by step

Twitter announced **Snowflake** in 2010, when moving from MySQL to a sharded store and needing 64-bit, roughly time-sorted IDs at tens of thousands per second without a central counter.

### Snowflake layout

```
| 1 bit sign | 41 bits timestamp (ms since custom epoch) | 10 bits machine/worker id | 12 bits sequence |
```

- 41 bits of ms ≈ 69 years. 10 bits = 1024 workers. 12 bits = 4096 IDs per ms per worker.
- **Clock going backwards** (NTP) → wait until the clock catches up or refuse.
- Worker IDs assigned via config or a coordination service (ZooKeeper/etcd).

### The generation algorithm

```
now = current ms − EPOCH
if now < last_ms:            clock went backwards → wait until now ≥ last_ms, or fail and alert
if now == last_ms:           seq = (seq + 1) & 4095
                             if seq == 0: spin until the next millisecond   (4,096 used this ms)
else:                        seq = 0
last_ms = now
id = (now << 22) | (worker_id << 12) | seq
```

### A worked example

Epoch = 1 January 2024. An ID generated 1,000,000,000 ms (about 11.6 days) later, by worker 5, as the 8th ID in that millisecond (seq 7):

```
1,000,000,000 << 22  = 4,194,304,000,000,000
5 << 12              =                20,480
seq                  =                     7
id                   = 4,194,304,000,020,487
```

Decoding is the reverse: `id >> 22` gives the time, `(id >> 12) & 1023` the worker, `id & 4095` the sequence. That's why you can tell from a Snowflake ID roughly when something was created.

Capacity: one worker can issue 4,096 IDs per ms, about **4 million per second**; 1,024 workers about 4 billion per second. Many companies re-divide the 22 low bits (Discord, for instance, splits the worker field into datacentre and process IDs) to suit their fleet.

### Assigning worker IDs

Worker IDs must be unique among *running* generators, or two machines will produce identical IDs in the same millisecond.

| Method | How | Risk |
|---|---|---|
| Static config | Each host has `WORKER_ID` in its config | Human error when cloning config |
| Kubernetes StatefulSet ordinal | Pod `id-gen-3` uses worker 3 | Only for stable, numbered pods |
| Coordination service | Each generator claims a free ID in etcd or ZooKeeper with a lease or an ephemeral node | If the lease lapses (a long GC pause), another process may claim the same ID; the old one must stop generating ([consensus](/fundamentals/consensus-and-leader-election)) |

## Option 4: Instagram-style IDs inside Postgres

Instagram described (in 2012) a Snowflake variant that needs **no separate service**: the ID is generated by a PL/pgSQL function inside each logical shard of PostgreSQL.

```
| 41 bits ms since custom epoch | 13 bits logical shard ID | 10 bits (per-shard sequence mod 1024) |
```

- They ran thousands of **logical shards** (Postgres schemas) mapped onto a few physical servers, so 13 bits covers 8,192 shards.
- The low 10 bits come from an ordinary Postgres sequence in that schema, so each shard issues up to 1,024 IDs per millisecond.
- **The shard ID is embedded in the ID.** Given any photo ID, the application can compute which shard holds it without a lookup table. Moving a logical shard to another server just updates the shard-to-server map.

## Why time-ordered IDs make B-tree indexes faster

Most relational primary keys live in a **B+tree** whose leaf pages are kept in key order ([file organisation & indexing](/fundamentals/file-organization-and-indexing)).

```
Sequential IDs (Snowflake, UUIDv7):     Random IDs (UUIDv4):
 [1..100][101..200][201..300][301.. ←    [a3..][1f..][c9..][7e..][05..]
         all inserts hit the rightmost      each insert lands on a random leaf
         page, which is always in memory     anywhere in the index
```

| Effect | Sequential keys | Random keys |
|---|---|---|
| Pages touched by inserts | The last leaf, always cached | Any leaf: the **whole index** must fit in memory to avoid disk reads |
| Page splits | Rare; full pages are left behind densely packed | Frequent; splits leave pages around half to two-thirds full, so the index grows larger |
| Write amplification | Low | Higher; in PostgreSQL, the first change to each page after a checkpoint writes a full page image to the WAL, and random inserts touch many pages |
| Secondary benefits | `ORDER BY id` ≈ creation order, cheap keyset pagination | None |

At small scale you won't notice. Once the index outgrows RAM, random-key insert throughput can drop sharply, which is why "don't use UUIDv4 as a clustered primary key" is common advice.

**The twist in distributed databases:** in range-partitioned stores (Spanner, Bigtable, CockroachDB, HBase), sequential keys are *bad*, because every insert goes to the last range, one node. Spanner's guidance is to use UUIDv4 or bit-reversed sequences for primary keys. **Sequential keys help a single B-tree and hurt a range-partitioned cluster.** Know which one you're designing for.

## Security: what IDs reveal

| Risk | Example | Mitigation |
|---|---|---|
| **Enumeration / IDOR** | `/invoices/1042` works, so the attacker tries 1041, 1040, … and reads other customers' invoices | **Authorisation on every request** ("does this user own invoice 1041?"). Unguessable IDs reduce exposure but are never a substitute ([OAuth, OIDC & JWT](/fundamentals/oauth-oidc-jwt)). |
| **Volume leakage** | Two orders a week apart are #10,200 and #10,900, so you do ~100 orders a day | Use random or non-sequential public IDs |
| **Creation time leakage** | Snowflake and UUIDv7 embed the timestamp, so anyone can decode when an account was created | Usually acceptable; if not, expose a separate random public ID |
| **Infrastructure leakage** | Worker or shard bits hint at fleet size and topology | Expose an opaque ID externally |

A common pattern: a compact, time-ordered **internal** key (Snowflake or `BIGINT`) for joins and indexes, plus a random **public** ID (UUIDv4 or a random slug) in URLs and APIs.

## Clock skew and time-based IDs

Snowflake, Instagram IDs, UUIDv7 and ULID all trust the local wall clock. What goes wrong ([clocks & ordering](/fundamentals/time-clocks-and-ordering)):

| Problem | Effect | Handling |
|---|---|---|
| **Clock steps backwards** | The generator could reissue a timestamp it already used, producing duplicates (Snowflake) or out-of-order IDs | Remember `last_ms`; if `now < last_ms`, wait for small steps and refuse (and alert) for large ones |
| **Skew between generators** | IDs from a host that's 2 s behind sort before slightly older IDs from other hosts | Accept that ordering is approximate (k-sortable); don't use IDs to decide causality |
| **Process restarts after a backwards jump** | `last_ms` lived in memory and is lost | Persist a high-water mark periodically, or wait out the maximum plausible skew on startup |
| **Leap-second smearing or VM pauses** | Small jumps and stalls | Same "never go backwards" check |

UUIDv7 and ULID are more forgiving: a backwards step only hurts ordering, because 74 to 80 random bits still make duplicates negligible. RFC 9562 also allows keeping a per-generator counter in the random bits to stay monotonic within a millisecond.

## Options compared

| Option | Size | Sortable | Coordination | Guessable | Use when |
|---|---|---|---|---|---|
| DB auto-increment | 64-bit | Yes (per DB) | Every insert hits the DB | Yes | Single database, internal IDs |
| Step per shard | 64-bit | No (across shards) | None at runtime | Yes | A fixed shard count you won't change |
| Ticket server / hi-lo blocks | 64-bit | Roughly | One call per block | Yes | You want numeric IDs and already run a central DB |
| **UUIDv4** | 128-bit | No | None | No | Public IDs, client-generated IDs, range-partitioned DBs |
| **UUIDv7 / ULID** | 128-bit | Yes (ms) | None | Time is visible | Default primary key when 128 bits is acceptable |
| **Snowflake** | 64-bit | Yes (ms, k-sortable) | Worker ID assignment only | Time is visible | High-volume entities needing compact, sortable IDs |
| **Instagram-style** | 64-bit | Yes | None beyond each shard's sequence | Time is visible | Sharded Postgres; ID should encode its shard |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Auto-increment IDs are gapless." | Rollbacks, crashes with cached sequences and failed inserts all leave gaps. |
| "UUIDs can collide, so I need a uniqueness check." | With a good random source, UUIDv4 collisions are far less likely than hardware faults. Keep the primary-key constraint, but don't design around collisions. |
| "Random IDs make my API secure." | They hide volume and slow guessing. Authorisation checks are what stop someone reading another user's data. |
| "Snowflake IDs are globally ordered." | Only per worker. Across workers they're ordered to within the clock skew. |
| "Sequential keys are always better for performance." | For a single B-tree, yes. For range-partitioned distributed databases, they create a write hot spot on one node. |
| "A 64-bit ID is fine to send as a JSON number." | JavaScript numbers are exact only up to 2⁵³. Snowflake IDs exceed that within about 25 days of the epoch, so send them as strings (Twitter added `id_str` for this reason). |

## Where it's used

| Feature | Scheme |
|---|---|
| Tweets, Discord messages | Snowflake variants |
| Instagram photos and media | Postgres-generated IDs with an embedded shard ID |
| Flickr photos (historically) | MySQL ticket servers |
| Default primary keys in new Postgres apps | `BIGINT` identity, or UUIDv7 when IDs are generated outside the DB |
| Client-generated IDs (offline drafts, idempotency keys) | UUIDv4 or UUIDv7 |
| Object storage keys, log event IDs | ULID or UUIDv7 for sortable strings |
| Spanner and other range-partitioned stores | UUIDv4 or bit-reversed sequences to avoid hot spots |

## Interview questions

### Q: Why not use UUIDv4 as a primary key?
It's 128-bit and random, so inserts land on random B-tree pages — poor locality, more page splits and cache misses. Time-ordered IDs (UUIDv7, ULID, Snowflake) insert at the end of the index.

### Q: Why, from first principles, does a random key slow down inserts once the table is large?
Each insert must modify the leaf page where its key belongs. With random keys that page is anywhere in the index, so the working set is the whole index; once it exceeds memory, inserts start waiting on disk reads. Random inserts also split pages all over the tree, leaving them partly empty, so the index is larger than it needs to be.

### Q: What happens to Snowflake IDs if a server's clock goes backwards?
It could generate duplicates or out-of-order IDs. Implementations detect it and wait until the clock catches up, or refuse to issue IDs and alert.

### Q: How many IDs per second can one Snowflake worker generate?
4,096 per millisecond per worker (12-bit sequence) — about 4 million per second.

### Q: Walk me through generating an ID in a Snowflake service.
Read the current millisecond relative to the custom epoch and compare it with the last one used. If it's the same millisecond, increment the 12-bit sequence, and if that wraps, wait for the next millisecond; if it's a new millisecond, reset the sequence to 0; if the clock went backwards, wait or refuse. Then shift the timestamp left 22 bits and OR in the worker ID and sequence.

### Q: How do you assign worker IDs safely?
From config or a StatefulSet ordinal for a fixed fleet, or by claiming a free ID in etcd or ZooKeeper under a lease for dynamic fleets. The generator must stop issuing IDs if it loses its lease, otherwise a paused process and its replacement could both use the same worker ID.

### Q: How did Instagram generate IDs without a separate service?
A PL/pgSQL function in each logical shard combined milliseconds since a custom epoch, the 13-bit shard ID and a per-shard sequence modulo 1,024. The shard ID inside the ID tells the application where the row lives, with no lookup table.

### Q: Should public URLs use sequential IDs?
No. They leak business volume and make enumeration trivial. Use a random public ID or slug, keep a compact internal key for joins, and still check authorisation on every request.

## Interview soundbites

- "Trip IDs are Snowflake-style: time-sortable, 64-bit, generated locally in each service."
- "For public URLs I'd avoid sequential IDs so competitors can't infer volume."
- "I'd default to UUIDv7: no coordination, and it inserts at the end of the B-tree instead of scattering writes."
- "Unguessable IDs aren't access control. Every request still checks the caller owns the resource."
- "On Spanner I'd do the opposite and avoid monotonic keys, because they hot-spot the last range."

## Further reading

- RFC 9562, *Universally Unique IDentifiers (UUIDs)* (2024): UUIDv6, v7 and v8. RFC 4122 for the earlier versions.
- Twitter Engineering, *Announcing Snowflake* (2010), and the original Snowflake source on GitHub.
- Instagram Engineering, *Sharding & IDs at Instagram* (2012).
- Flickr Engineering, *Ticket Servers: Distributed Unique Primary Keys on the Cheap* (2010).
- The ULID specification (github.com/ulid/spec).
- Alex Petrov, *Database Internals* (2019), part 1: B-tree page splits and why key order matters.
- Related: [Database scaling](/fundamentals/database-scaling), [Time, clocks & ordering](/fundamentals/time-clocks-and-ordering), [API design](/fundamentals/api-design).
