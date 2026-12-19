---
title: Consistent Hashing
summary: Why `hash(key) % N` breaks when servers change, how the hash ring and virtual nodes fix it, bounded-load consistent hashing for load balancers, the alternatives (rendezvous, jump hash, fixed slots), and where it's used (caches, Cassandra, Dynamo, load balancers, CDNs).
category: Distributed Systems
order: 82
---

## The problem before consistent hashing

In the mid-1990s the web was growing faster than any single server could keep up with. Popular pages caused **hot spots**: one origin server swamped while others sat idle. The obvious answer was a fleet of caches in front of the origins. That raised a question that sounds trivial: **which cache should hold which URL?**

You want every client to pick the *same* cache for the same URL (otherwise each cache fetches and stores its own copy), and you want it without a central directory that every request has to consult.

In 1997, David Karger, Tom Leighton, Danny Lewin and colleagues at MIT published *Consistent Hashing and Random Trees* to answer exactly this for distributed web caching. Leighton and Lewin went on to found **Akamai** in 1998, and consistent hashing became one of the ideas the early content delivery network was built on. The same technique later turned up in Amazon's Dynamo, Cassandra, Memcached clients and load balancers.

## The problem with modulo hashing

To spread keys across N cache/DB nodes, the naïve approach is `server = hash(key) % N`.

When N changes (a node dies or you add one), **almost every key maps to a different server**.

### The remapping maths

A key keeps its server when going from N to N + 1 only if `h % N == h % (N + 1)`. For uniformly distributed hashes, that's true for only about **1 in N + 1** keys. So roughly **N / (N + 1)** of all keys move:

| Change | Keys that move with `% N` | Keys that move with consistent hashing |
|---|---|---|
| 4 → 5 nodes | ~80% | ~20% (only the new node's share) |
| 10 → 11 nodes | ~91% | ~9% |
| 100 → 99 nodes (one dies) | ~99% | ~1% (only the dead node's share) |

Modulo gets *worse* as the cluster grows, which is backwards. For a cache, 90% of keys moving means a sudden miss storm hitting the database at the worst moment: right after a node failed. For a datastore, it means copying nearly all the data across the network.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Consistent hashing** | A mapping of keys to nodes where adding or removing one node moves only about K/N keys (K keys, N nodes), and only to or from the changed node | Not a hash function. It's a placement scheme built on top of an ordinary hash (MD5, Murmur3, xxHash). |
| **Hash ring** | The hash output space (e.g. 0 … 2³² − 1) treated as a circle, with both keys and nodes placed on it | Not a physical network ring |
| **Token** | A node's position on the ring | |
| **Virtual node (vnode)** | One of many tokens owned by the same physical node | Not a separate machine or process |
| **Monotonicity** | When a node is added, keys only move *to* the new node, never between old nodes | |
| **Hot key** | A single key with far more traffic than average | Not fixed by any placement scheme, since one key always lands on one owner |

## The hash ring

1. Hash both **servers** and **keys** onto the same circular space (e.g. 0 … 2³² − 1).
2. A key belongs to the **first server clockwise** from its position.
3. Adding a server only takes keys from its clockwise neighbour; removing one only gives its keys to the next server.

**Result:** on average only **K / N** keys move when a node joins or leaves (K = total keys).

```
        0
   S3 ●     ● S1
  k4 ·         · k1   → k1 goes to S1 (next clockwise)
  S2 ●   · k2 → S2
        ...
```

### A worked example

Ring of size 100 (real rings are 2³² or 2⁶⁴, but small numbers are easier to follow). Servers hash to positions S1 = 20, S2 = 50, S3 = 80.

| Key | Hash | Owner (next clockwise) |
|---|---|---|
| user:1 | 12 | S1 (20) |
| user:2 | 35 | S2 (50) |
| user:3 | 61 | S3 (80) |
| user:4 | 93 | S1 (wraps past 0 to 20) |

**Add S4 at position 65.** Only keys in the arc (50, 65] change owner, because S4 is now the first server clockwise for them. user:3 at 61 is in that arc, so it moves from S3 to S4. user:1, user:2 and user:4 don't move. One key in four moved, and only to the new node.

**Remove S2 (50).** Its range (20, 50] now belongs to the next server clockwise, S4. Only user:2 moves.

```widget
hash-ring
```

## Where it sits

Consistent hashing is a **routing decision**: "which node owns this key?" It runs wherever that decision is made:

```
Client ─▶ LB / proxy ──(consistent hash on user or URL)──▶ app or cache server
App ─────(client library hashes key)──▶ Memcached / Redis node
Coordinator node ──(token ring)──▶ replicas holding the partition (Cassandra)
```

| Location | Who computes the hash | Example |
|---|---|---|
| **Client library** | The application, using a ring built from the server list | Memcached clients (ketama), client-side Redis sharding |
| **Proxy / load balancer** | The proxy, for sticky or cache-affine routing | Envoy `ring_hash` and `maglev`, Nginx `hash … consistent`, HAProxy `hash-type consistent` |
| **Inside the database** | Any node, since every node knows the ring (via gossip) | Cassandra, ScyllaDB, Riak |
| **Edge / CDN** | Edge servers choosing which peer caches an object | Akamai-style CDNs |

## Virtual nodes (vnodes)

With few physical servers, ring segments are uneven → some nodes get much more data (hot spots). With one random token per node, the largest segment is typically several times the average. Fix: give each physical server **many positions** (e.g. 16–256 virtual nodes).

| Benefit | Why |
|---|---|
| Even distribution | Many small segments average out |
| Weighted capacity | Bigger machine → more vnodes |
| Smoother rebalancing | A leaving node's load spreads across *all* others, not just one neighbour |

Cost: a bigger ring map (fine — it's metadata), slower lookups (a binary search over N × vnodes tokens, still microseconds) and more complex rebalancing and repair. Cassandra reduced its default from 256 vnodes to 16 in version 4.0, using a smarter token allocation algorithm instead of sheer numbers, because very high vnode counts made repairs and availability calculations worse.

## Replication on the ring

For replication factor 3, store the key on the first 3 **distinct physical** nodes clockwise (Dynamo/Cassandra style). Placement can be made **rack/AZ-aware** so replicas don't share a failure domain. Skipping repeated physical nodes matters: with vnodes, the next three tokens clockwise could easily belong to the same machine.

## Bounded-load consistent hashing

Plain consistent hashing balances **keys**, not **load**. In a load balancer, a few popular keys (a viral video, a big tenant) can push one server far past the average while others idle.

**Consistent hashing with bounded loads** (Mirrokni, Thorup and Zadimoghaddam, Google, 2016) adds a cap:

1. Set each server's capacity to `ceil((1 + ε) × average load)`, for example ε = 0.25, so no server takes more than 125% of the average.
2. Hash the request onto the ring as usual.
3. If the owner is at capacity, **walk clockwise to the next server with room**.

Requests for the same key still mostly land on the same server (good cache affinity), but no server can be overloaded. The paper shows a key's assignment only changes a little when servers come and go. HAProxy implements it (`hash-balance-factor`), and Vimeo described using it to spread video segment requests across cache servers. It's the right answer to "consistent hashing for a load balancer, but traffic is skewed".

## When you reach for it

- **Caches with many nodes that scale up and down:** you can't afford a miss storm on every resize.
- **Sticky routing without session state:** route all of a user's or chat room's requests to the same server (cache affinity, in-memory state such as WebSocket rooms).
- **Decentralised data placement:** every node can compute ownership without a metadata service.

When **not** to:

- **You need range scans** (all orders for a day): hashing destroys key order; use range partitioning.
- **You already have a metadata service:** a table of fixed partitions (Kafka, Redis Cluster slots) is simpler to reason about and rebalance explicitly.
- **Node count is small and fixed:** modulo, or a static table, is fine.

## Alternatives & trade-offs

| Approach | Pros | Cons | Use when |
|---|---|---|---|
| Modulo hashing | Trivial | Mass remapping on resize | Node count never changes |
| **Consistent hashing + vnodes** | Minimal movement, decentralised | Range queries impossible (hash destroys order); hot keys still hot | Caches, Dynamo-style stores |
| **Bounded-load consistent hashing** | Cache affinity *and* a load cap | Some keys spill to a second server | Load balancers with skewed traffic |
| Range partitioning (HBase, Bigtable, Spanner) | Range scans efficient | Needs a coordinator / split logic; sequential keys create hot spots | Time-series, ordered access |
| Fixed number of partitions (Kafka, Elasticsearch, Redis Cluster's 16,384 slots) | Simple: move whole partitions between nodes | Must choose partition count up front | You have a metadata service anyway |
| Rendezvous (HRW) hashing | Simple, no ring, even | O(N) per lookup (fine for small N) | Tens of nodes, e.g. picking a cache peer |
| Jump consistent hash (Google, 2014) | Tiny, fast, perfect balance, no memory | Servers must be numbered 0…N−1; can only add or remove at the end | Sharding storage with numbered buckets |
| Maglev hashing (Google, 2016) | Fast table lookup, near-perfect balance | Slightly more keys move than with a ring | Software L4 load balancers |

**Hot keys are not solved by consistent hashing.** A celebrity's profile still lands on one node. Mitigate with key splitting (`key#1..#10`), local caching, or read replicas.

## Failure modes

| Failure | What happens | Mitigation |
|---|---|---|
| **Clients disagree on membership** | Two app servers have different server lists, so the same key goes to two caches: duplicate data, stale reads after invalidation | Distribute membership from one source (service discovery, gossip), and version the ring |
| **Flapping node** | A node repeatedly leaves and rejoins; its keys bounce, and each bounce is a burst of misses | Health-check hysteresis; don't remove a node on a single failed probe |
| **Cascading overload** | A dead node's whole range goes to its single clockwise neighbour, which then falls over, and so on | Vnodes spread the load; bounded-load caps; capacity headroom |
| **Few tokens, uneven load** | One node owns a much bigger arc and runs hot | More vnodes or a balanced token allocator |
| **Hot key** | One shard saturates regardless of balance | Split the key, replicate it, or cache it closer to the client |
| **Different hash functions or orderings across clients** | Clients route the same key differently | Standardise the library and hash function (e.g. ketama everywhere) |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Consistent hashing balances load." | It balances *keys*, and only roughly without vnodes. Load depends on traffic per key; bounded-load variants address that. |
| "Only K/N keys move, so rebalancing is cheap." | K/N keys of a 10 TB dataset on 10 nodes is still 1 TB to stream. It's minimal, not free. |
| "More vnodes is always better." | Past a point they slow repair and lookups, and raise the chance that any two node failures hit a shared range. Cassandra cut its default from 256 to 16. |
| "DynamoDB uses a hash ring." | The 2007 Dynamo paper did. The DynamoDB service hashes partition keys into partitions tracked by a metadata service, closer to fixed partitions with splitting. |
| "Redis Cluster uses consistent hashing." | It uses 16,384 fixed hash slots (CRC16 of the key mod 16384) assigned to nodes: fixed partitioning, not a ring. |
| "Consistent hashing removes the need for replication." | It decides placement. Surviving failures still needs replicas on distinct nodes. |

## Where it's used

| System | Use |
|---|---|
| Cassandra, ScyllaDB, Riak, the original Dynamo | Partition data across nodes |
| Memcached clients (ketama), Redis client-side sharding | Pick cache node |
| Envoy / Nginx / HAProxy / Maglev | Consistent-hash load balancing for cache affinity / sticky routing |
| CDNs | Map URLs to edge cache servers |
| Discord, chat systems | Route a channel/user to the same server |

## Interview questions

### Q: Why not use hash(key) % N?
When N changes, almost every key maps to a new server — about N/(N+1) of them — so a cache becomes empty and a datastore has to move nearly all data. Consistent hashing moves only about K/N keys, and only to or from the node that changed.

### Q: Why, from first principles, does consistent hashing move only K/N keys?
Each node owns the arc of the ring between its predecessor and itself. Adding a node splits exactly one arc, so only keys in that arc change owner, and with balanced arcs that's 1/N of the keys. Every other key's "next server clockwise" is unchanged, because nothing was inserted between it and its owner.

### Q: Walk me through what happens when a cache node dies in a consistent-hashing cluster.
Membership updates (via health checks or service discovery) and every client removes the node's tokens from its ring. Keys in the dead node's arcs now resolve to the next node clockwise; with vnodes those arcs are spread across all survivors. Those keys miss once and are refetched from the database, while every other key keeps hitting its existing node.

### Q: What problem do virtual nodes solve?
With few servers, ring segments are uneven, so some servers get far more keys. Many virtual points per server even out the load, let bigger machines take more, and spread a leaving node's keys across all others.

### Q: Does consistent hashing fix hot keys?
No — a hot key still lands on one node. You need key splitting, replication of hot keys, or local caching.

### Q: How does Cassandra place replicas?
On the next N distinct physical nodes clockwise from the key's position, optionally rack- or zone-aware so replicas don't share a failure domain.

### Q: You're using consistent hashing in a load balancer and one server is overloaded. What do you do?
Use consistent hashing with bounded loads: cap each server at (1 + ε) times the average and send overflow to the next server clockwise. You keep most of the cache affinity while guaranteeing no server exceeds the cap. If one key alone exceeds a server's capacity, it needs replication or splitting.

### Q: When would you choose fixed hash slots instead of a ring?
When a metadata service already tracks ownership, as in Redis Cluster or Kafka. Moving whole slots is explicit and easy to reason about, and the slot count bounds the metadata. The catch is choosing enough slots up front.

## Interview soundbites

- "Modulo hashing would remap most keys on every scale event; consistent hashing moves only ~1/N."
- "I'd use virtual nodes to avoid uneven load and to weight bigger machines."
- "Consistent hashing kills range queries, so for time-range access I'd prefer range partitioning by (entity, time)."
- "For the load balancer I'd use bounded-load consistent hashing: cache affinity, but nobody goes above 125% of average."
- "Consistent hashing balances keys, not traffic, so hot keys still need their own fix."

## Further reading

- Karger, Lehman, Leighton, Panigrahy, Levine & Lewin, *Consistent Hashing and Random Trees* (STOC 1997).
- DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store* (SOSP 2007): vnodes and ring replication.
- Mirrokni, Thorup & Zadimoghaddam, *Consistent Hashing with Bounded Loads* (2016).
- Lamping & Veach, *A Fast, Minimal Memory, Consistent Hash Algorithm* (2014): jump consistent hash.
- Eisenbud et al., *Maglev: A Fast and Reliable Software Network Load Balancer* (NSDI 2016).
- Thaler & Ravishankar, *Using Name-Based Mappings to Increase Hit Rates* (1998): rendezvous hashing.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 6: Partitioning.
- Related: [Database scaling](/fundamentals/database-scaling), [Caching](/fundamentals/caching), [Replication](/fundamentals/replication), [Load balancing](/fundamentals/scaling-and-load-balancing).
