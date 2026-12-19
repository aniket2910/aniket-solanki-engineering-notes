---
title: Consensus & Leader Election — Raft, ZooKeeper & etcd
summary: Why getting machines to agree is the hardest problem in distributed systems (partial failure, the fallacies, FLP), how Raft elects a leader and replicates a log step by step, majority quorums and why clusters have 3 or 5 nodes, leases and fencing tokens, what etcd/ZooKeeper are used for, and what consensus costs.
category: Distributed Systems
order: 83
---

## The problem: agreement when anything can fail

Many system design needs boil down to **several machines agreeing on one thing**:

- **Who is the leader?** Only one database primary, one Kafka controller, one scheduler may act.
- **Who holds the lock?** Only one worker should run the nightly payout.
- **What's the order of operations?** Every replica must apply writes in the same order.
- **What's the configuration?** Every node must see the same cluster membership.
- **Is this username taken?** Exactly one person gets "riya".

On one machine this is trivial. Across machines, it's hard because of **partial failure**: some parts work while others don't, and you often can't tell which.

### Why it's hard: the fallacies of distributed computing

Engineers at Sun Microsystems (Peter Deutsch and others) listed the false assumptions newcomers make. The ones that matter most for agreement:

| Fallacy | Reality |
|---|---|
| The network is reliable | Messages are lost, duplicated, delayed and reordered |
| Latency is zero | A message can take 1 ms or 30 s, and you can't tell "slow" from "lost" |
| The topology doesn't change | Nodes join, leave, move and get new IPs |
| (Implied) Clocks agree | Clocks drift and jump ([clocks](/fundamentals/time-clocks-and-ordering)) |
| (Implied) A paused process knows it paused | A 30 s GC pause looks like death to others, and the process wakes up believing nothing happened |

**The FLP result** (Fischer, Lynch, Paterson, 1985) proves that in a fully asynchronous network, where messages can be arbitrarily delayed, **no algorithm can guarantee consensus will finish** if even one node may crash. Real systems get around this with **timeouts**: they assume the network is *usually* timely. When that assumption holds they make progress; when it doesn't, they stall rather than give wrong answers. That's the key property: **consensus algorithms sacrifice availability, never safety.**

### Why naive leader election fails

"Every node pings the leader. If it stops answering for 5 s, the node with the lowest ID becomes leader."

```
[A leader] ✗ network partition ✗ [B, C]
B and C stop hearing A → B becomes leader.
A is alive, can still reach some clients, still thinks it's leader → TWO LEADERS (split brain)
Both accept writes → divergent, corrupted data.
```

The fix is the core idea of every consensus algorithm: **a decision requires a majority (quorum).**

## Majority quorums

With **N = 2f + 1** nodes, any decision needs **f + 1** votes.

- **Two majorities always overlap in at least one node.** So two conflicting decisions (two leaders in the same term, two different values for the same log slot) can't both get a majority.
- The cluster tolerates **f** failed or partitioned nodes and keeps working on the majority side. The minority side stops, which is the CP choice in [CAP](/fundamentals/cap-pacelc-consistency).

| Cluster size | Majority | Failures tolerated | Note |
|---|---|---|---|
| 1 | 1 | 0 | No fault tolerance |
| 3 | 2 | **1** | Common minimum for production |
| 4 | 3 | 1 | No better than 3, and slower: **avoid even numbers** |
| 5 | 3 | **2** | Common for critical control planes |
| 7 | 4 | 3 | Rarely worth it: every write waits for 4 nodes |

More nodes mean more fault tolerance but **slower writes**, since each must reach a larger majority. That's why etcd and ZooKeeper clusters are almost always 3 or 5 nodes.

## Raft, step by step

**Raft** (Ongaro & Ousterhout, 2014) was designed explicitly to be **understandable**, unlike its predecessor Paxos, which is famously hard to implement. It's used by etcd, Consul, CockroachDB, TiKV, Kafka's KRaft mode and many others.

Raft makes a cluster behave like one reliable machine by agreeing on a **replicated log** of commands. Each node applies the same commands in the same order to its own state machine (a key-value store, for example), so all nodes reach the same state.

### Roles and terms

- Each node is a **follower**, **candidate** or **leader**.
- Time is divided into numbered **terms**. Each term has at most one leader. Terms act as a logical clock: a message from an older term is rejected.

### Leader election

```
1. Followers expect heartbeats from the leader. Each has a RANDOMISED election timeout (e.g. 150–300 ms).
2. A follower whose timeout fires becomes a CANDIDATE: term += 1, votes for itself, asks others for votes.
3. Each node grants at most ONE vote per term, and only to a candidate whose log is at least as up to date as its own.
4. A candidate with votes from a MAJORITY becomes LEADER and starts sending heartbeats.
5. Split vote? Nobody wins; timeouts fire again (randomised, so usually one node goes first next time).
```

- **Randomised timeouts** make it unlikely that two followers start elections at the same moment.
- **"Log at least as up to date"** guarantees the new leader has every committed entry, so committed data is never lost in a leader change.

### Log replication

```
Client: SET x=5 ──▶ Leader appends entry #7 (term 3) to its log
Leader ──AppendEntries(#7)──▶ followers append it, reply OK
Once a MAJORITY have stored #7 → it is COMMITTED → leader applies it, replies to client
Followers learn the commit index in the next heartbeat and apply #7 too
```

- An entry is **committed** once a majority has stored it. After that, it will survive any future leader change.
- A follower whose log diverged (it was a stale leader) has its conflicting entries **overwritten** by the current leader's log.
- Reads that must be linearizable go through the leader, which first confirms it's still leader (a heartbeat round or a lease), so a deposed leader can't serve stale data.

### A leader failure, end to end (5 nodes)

1. Leader A crashes. Followers B–E stop receiving heartbeats.
2. C's randomised timeout fires first. It starts term 8 and requests votes.
3. B, D and E have logs no newer than C's and grant their votes: 4 of 5, a majority. C becomes leader for term 8.
4. Any entries A had **committed** are on a majority, so C (which has an up-to-date log) has them. Entries A had only *appended* but not committed may be discarded. Those writes were never acknowledged to clients, so nothing promised is lost.
5. A restarts, sees term 8 > its term 7, and becomes a follower.

Typical failover time is a few hundred milliseconds to a few seconds.

### Paxos and ZAB

**Paxos** (Lamport) is the original proven consensus algorithm, used inside Google's Chubby and Spanner. Multi-Paxos is in practice similar to Raft (a stable leader replicating a log). **ZAB** is ZooKeeper's protocol, with the same majority and epoch ideas. In interviews, explaining Raft well covers the concepts.

## Coordination services: consensus as a product

Most teams never implement Raft. They use a service built on it:

| Service | Built on | Used by / for |
|---|---|---|
| **etcd** | Raft | **Kubernetes stores its entire cluster state here**. Also config and service discovery. |
| **ZooKeeper** | ZAB | Kafka (before KRaft), HBase, Hadoop, older service discovery |
| **Consul** | Raft | Service discovery, health checks, key-value config |
| **Chubby** (Google internal) | Paxos | Locks and leader election for Bigtable and GFS |

What they offer:

| Primitive | Used for |
|---|---|
| **Linearizable key-value with compare-and-set** | "Set leader = me only if the current value is empty"; unique names |
| **Leases / ephemeral keys** | A key that disappears when its owner stops renewing it, so a crashed leader's claim vanishes automatically |
| **Watches** | Get notified when the leader key or config changes |
| **Monotonic revision numbers** | Every change gets a higher number: perfect **fencing tokens** |

### Leader election with a lease

```
Each candidate: PUT /election/scheduler = me  IF key doesn't exist, attached to a 10 s LEASE
Winner keeps renewing the lease every 3 s; others WATCH the key
Winner crashes or is partitioned → lease expires → key deleted → watchers race to create it
```

### Fencing tokens: protecting against zombie leaders

A leader pauses (GC, a VM freeze) longer than its lease. The lease expires, a new leader is elected, and then **the old leader wakes up and keeps writing**, still believing it's in charge. No lease or timeout can prevent this, because the paused process doesn't know it paused.

The fix: every lease or lock grant comes with a **monotonically increasing token** (etcd's revision, ZooKeeper's zxid, Raft's term). The leader sends the token with every write, and **the storage system rejects writes with a token lower than the highest it has seen.**

```
Leader A gets token 33 → pauses → lease expires → Leader B gets token 34 → writes with 34
A wakes, writes with 33 → storage: 33 < 34 → REJECTED
```

That's the same reason Redis-based locks need fencing for correctness ([Redis](/fundamentals/redis)).

## The cost of consensus, and what not to put in it

- **Every write waits for a majority round trip,** so in one data centre that's milliseconds; across regions, tens to hundreds of ms.
- **Throughput is bounded by one leader** per consensus group. Systems like CockroachDB and TiKV run **thousands of Raft groups** (one per data range) to scale.
- So etcd and ZooKeeper hold **small, critical metadata**: leaders, config, membership, locks. **Not** user data or high-volume writes. Overloading etcd is a classic way to break a Kubernetes cluster.
- **Byzantine** consensus (tolerating nodes that *lie*) is needed for blockchains among untrusted parties, not inside your own data centre, where nodes crash but don't lie.

## Where consensus hides in systems you know

| System | What's agreed on |
|---|---|
| Kubernetes | All cluster state, in etcd |
| Kafka (KRaft) | Cluster metadata and the controller. (Partition data replication uses ISR, not full consensus.) |
| CockroachDB, TiDB, YugabyteDB, Spanner | Each data range's writes, via Raft or Paxos |
| MongoDB replica sets | Primary election (a Raft-like protocol) |
| Redis Sentinel | Agreement that the primary is down before promoting (a simpler quorum vote) |
| Patroni (Postgres HA) | Leader key in etcd or Consul decides which node is primary |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Heartbeats are enough for leader election." | Without majority quorums, a partition creates two leaders. |
| "More nodes = more reliable and faster." | More fault tolerance, but slower writes. Even sizes add no tolerance. |
| "A lease guarantees only one leader acts." | A paused ex-leader can still act after its lease expires. You need fencing tokens. |
| "Use etcd/ZooKeeper as a general database." | They're for small, critical coordination data. High write volume degrades the whole control plane. |
| "Consensus means the system is always available." | It stays *correct*. Without a majority it stops accepting writes. |

## Interview questions

### Q: Why can't you just elect the node with the lowest ID when the leader stops responding?
Because nodes can't tell a dead leader from a partitioned or paused one. The old leader may still be alive and serving, so you get two leaders writing conflicting data. Requiring a majority vote means two disjoint groups can't both elect a leader.

### Q: Walk me through a Raft leader election.
Followers wait for heartbeats with randomised timeouts. The first to time out increments the term, votes for itself and requests votes. Nodes grant one vote per term, only to candidates whose log is at least as up to date as theirs. Whoever collects a majority becomes leader and starts heartbeating, and a split vote just retries with new random timeouts.

### Q: When is a write committed in Raft?
When the leader has replicated the log entry to a majority of nodes. From then on, any future leader must have it, because elections require an up-to-date log and majorities overlap. Only then does the leader apply it and respond to the client.

### Q: Why do etcd and ZooKeeper clusters have 3 or 5 nodes?
A cluster of 2f+1 tolerates f failures. Three tolerates one and five tolerates two. Even sizes add a node without adding tolerance, and larger clusters slow every write, since each must reach a bigger majority.

### Q: What's a fencing token, and why do you need it?
A monotonically increasing number issued with each lock or lease grant. The protected resource rejects requests carrying an older token. It protects against a leader that paused past its lease and wakes up still acting, which timeouts alone can't prevent.

### Q: Why does Kubernetes need etcd?
The control plane must agree on the cluster's desired and actual state (which pods exist and where, which node is healthy) even when control-plane nodes fail. etcd gives it a consistent, fault-tolerant store with watches, so every controller sees the same state and reacts to changes.

### Q: What does the FLP impossibility result mean in practice?
In a purely asynchronous network, no consensus algorithm can guarantee it always terminates if a node may crash. Practical algorithms use timeouts and stay safe always, but may stall (lose availability) while the network misbehaves.

## Interview soundbites

- "Leader election goes through etcd with a lease. Writes carry the lease's revision as a fencing token, so a zombie leader gets rejected."
- "A five-node Raft group tolerates two failures. We don't use four, it's slower and no safer."
- "Consensus stays safe and gives up availability: the minority side of a partition simply stops."
- "etcd holds coordination metadata, not user data. Every write is a majority round trip."

## Further reading

- Ongaro & Ousterhout, *In Search of an Understandable Consensus Algorithm (Raft)* (USENIX ATC 2014), and the visual guide at raft.github.io.
- Fischer, Lynch & Paterson, *Impossibility of Distributed Consensus with One Faulty Process* (1985).
- Burrows, *The Chubby Lock Service for Loosely-Coupled Distributed Systems* (OSDI 2006).
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 8 (The Trouble with Distributed Systems) and ch. 9 (Consistency and Consensus).
- Related: [Replication](/fundamentals/replication), [CAP](/fundamentals/cap-pacelc-consistency), [Kubernetes](/fundamentals/kubernetes-essentials).
