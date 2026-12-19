---
title: CAP Theorem, PACELC & Consistency Models
summary: Why partitions are unavoidable, what a node actually sees during one, why that forces a choice between consistency and availability, and how PACELC, consistency levels and quorums turn that into design decisions.
category: Distributed Systems
order: 80
---

## The problem that came before CAP

Until the late 1990s most applications had **one database server**. One machine means one copy of the data, so "is this read up to date?" never comes up. The latest write is simply the value on disk.

Then web-scale systems arrived (Amazon, Google, Yahoo). One machine couldn't hold the traffic, and one machine is a single point of failure. So data got **copied onto several machines, often in several data centres**. That is replication. Copies bring a new question that a single server never had:

> If two copies of the data can't talk to each other, and a client writes to one of them, what should the other one say when someone reads from it?

Eric Brewer stated the answer as a conjecture in 2000. Gilbert and Lynch proved it formally in 2002. That result is the **CAP theorem**.

## The three letters, defined precisely

Most confusion about CAP comes from loose definitions. These are the definitions from the proof:

| Letter | Precise meaning | What it is *not* |
|---|---|---|
| **C**: Consistency | **Linearizability**: the system behaves as if there is a single copy. Once a write completes, every later read, on any node, returns that value or a newer one. | Not the "C" in ACID. ACID's C means your constraints (balance ≥ 0, foreign keys) hold. |
| **A**: Availability | **Every request to a node that hasn't crashed gets a non-error response.** No timeouts and no "try later". | Not "99.99% uptime". It's a much stricter, all-or-nothing property. |
| **P**: Partition tolerance | The system keeps working (by its own rules) even when the network **drops or delays messages between nodes** for an arbitrary time. | Not "nodes crash". A crashed node is a different (and easier) failure. |

**The theorem:** when a partition happens, a replicated system cannot give both C and A. It must give up one of them until the partition heals.

## What a network partition physically is

A partition means **nodes that are both alive can't exchange messages**, while clients can still reach some of them. It isn't theoretical. Each of these happens in real systems:

| Cause | What happens |
|---|---|
| **Switch or router failure** | A top-of-rack switch dies. The servers in that rack are healthy but cut off from the rest of the cluster. |
| **Cut or congested link between data centres / AZs** | Region A and region B each keep serving their local users but can't replicate to each other. |
| **Misconfigured firewall, security group or route table** | A deploy changes a rule, and node-to-node traffic on the replication port is silently dropped. |
| **BGP / cloud network incidents** | Whole regions lose connectivity to each other for minutes. Every major cloud has had at least one. |
| **Long GC pause or VM freeze** | A node stops for 30 s. To everyone else that is indistinguishable from a partition. When it wakes, it still believes it's the leader. |
| **Asymmetric partition** | A can send to B, but B's replies never reach A. Each side has a different view of who is alive. |

### Why the system can't just "detect" a partition

A node only knows the world through messages. When node A sends to node B and hears nothing back, A **cannot tell** whether:

1. B crashed,
2. B is alive but the network dropped the message,
3. B is alive but very slow (GC pause, overloaded disk),
4. B replied, and the reply was lost.

All A can do is wait for a **timeout** and then guess. Timeouts make partitions and slowness look the same, and that is why every distributed system has to have a plan for them.

## Why P is not optional

People sometimes say "pick two of three" and then choose **CA**: consistent and available, without partition tolerance. Here's why that option doesn't exist for a distributed system:

1. **Partitions aren't a feature you opt into. They are something the network does to you.** You can make them rarer (redundant switches, multiple links) but never impossible. Even one long GC pause counts as one.
2. **So "not partition tolerant" doesn't mean "partitions don't happen".** It means "when a partition happens, my system breaks its own guarantees." Typically both sides keep accepting writes, diverge and lose data, so you end up with neither C nor A in any useful sense.
3. **Therefore P is a fact about the environment, not a choice.** The only real decision is *what each node does while a partition is in progress*:
   - **CP**: refuse requests that might return stale data or create a conflict. You lose A.
   - **AP**: answer anyway, possibly with stale data, and reconcile later. You lose C.

The only true "CA" system is a **single node**. With no network between copies there is nothing to partition. That's why single-node Postgres is often called CA. But once you add a replica and fail over to it, you're back to choosing CP or AP.

## A worked example: two replicas, one partition

Account balance = ₹100, stored on replica **N1** (Mumbai) and replica **N2** (Delhi). The link between them breaks.

```
   Client X                         Client Y
      │ write balance = 50              │ read balance
      ▼                                 ▼
   ┌──────┐     ✗ link down ✗      ┌──────┐
   │  N1  │ ─────────────────────  │  N2  │
   │ 100  │                        │ 100  │
   └──────┘                        └──────┘
```

Client X sends `balance = 50` to N1. N1 can't forward it to N2. Now Client Y reads from N2. N2 has exactly two options:

| N2 does… | Result | You chose |
|---|---|---|
| Returns 100 | Y gets an answer, but it's stale. X's write "completed" but Y can't see it. | **AP**: available, not consistent |
| Returns an error or waits until the link heals | Y never sees a wrong value, but Y didn't get an answer. | **CP**: consistent, not available |

There's no third option. N2 can't return 50 because it has never heard of 50. **That's the whole proof in one picture.**

N1 faces the mirror-image choice on the write. If it accepts X's write locally (AP), N2 may accept a conflicting write at the same time, and the two must be merged later. If it refuses the write because it can't replicate it (CP), X sees an error.

## What CP and AP look like in real systems

### CP: majority wins, minority stops

CP systems usually use a **majority quorum**: an operation succeeds only if more than half of the replicas agree (Raft, Paxos, ZooKeeper's ZAB).

```
5 nodes, partition splits them 3 | 2

  [N1 N2 N3]  ✗  [N4 N5]
   majority       minority
   keeps serving  refuses writes (and linearizable reads)
```

- Two disjoint groups can never both hold a majority, so **two leaders can never both accept writes**. That's how split brain is avoided.
- The minority side returns errors or timeouts. Clients that can reach the majority side keep working.
- CP is not "down during partitions". It's **partly unavailable**: whoever is stuck on the wrong side.

Examples: ZooKeeper, etcd, Consul, Spanner, CockroachDB, HBase, MongoDB with `w: majority`, Postgres with synchronous replication.

### AP: everyone answers, reconcile later

AP systems let every replica accept reads and writes. While partitioned, the replicas **diverge**. When the partition heals, they must **converge** again:

| Reconciliation strategy | How it works | Cost |
|---|---|---|
| **Last-write-wins (LWW)** | Keep the value with the highest timestamp | Silently drops concurrent writes, and clock skew can drop the newer one |
| **Version vectors** | Detect that two writes were concurrent and keep both as "siblings" | The application (or user) must merge them. Amazon's Dynamo shopping cart did this. |
| **CRDTs** | Data types whose merge is mathematically guaranteed to converge (counters, sets, text) | Only works for operations that fit a CRDT. Used in collaborative editors. |

Examples: Cassandra, DynamoDB (default reads), Riak, CouchDB, DNS.

```widget
cap
```

### It's per feature, not per company

A ride-hailing app is:

- **AP** for driver locations. A position 2 seconds old is fine, and refusing to show drivers would be worse.
- **CP** for "assign this driver to exactly one trip" and for payments. Showing an error is better than double-booking a driver or charging twice.

In an interview, name the choice **for each data type**. "The system is AP" is the weaker answer.

## PACELC: what CAP leaves out

CAP only describes behaviour *during* a partition, which is a rare event. Daniel Abadi pointed out that the trade-off you pay **every day** is between latency and consistency:

> **If P**artition → choose **A** or **C**. **E**lse (normal operation) → choose **L**atency or **C**onsistency.

Why there's a cost even without failures: to guarantee a read sees the latest write, the system must either wait for replicas to confirm each write (synchronous replication) or ask several replicas on each read. Both add network round trips, and across regions a round trip is 50–150 ms.

| System | During partition | Else | Meaning |
|---|---|---|---|
| DynamoDB / Cassandra (default) | PA | EL | Fast and available, eventually consistent |
| Spanner / CockroachDB | PC | EC | Always consistent and pays latency for it (Spanner waits out clock uncertainty with TrueTime) |
| MongoDB (`w: majority`) | PC | EC | |
| Postgres primary + async replicas | PC on primary | EL for replica reads | Replica reads are fast but can lag |

## Consistency models: the levels between "strong" and "eventual"

"Strong vs eventual" is too coarse. Interviewers like it when you pick the **weakest model that's still correct**, because weaker means cheaper and faster.

| Model | Guarantee | How it's implemented | Typical use |
|---|---|---|---|
| **Linearizable** (strong) | Acts like one copy. Reads see the latest completed write in real time. | Single leader + consensus, or quorum reads with read-repair | Locks, balances, unique usernames, leader election |
| **Sequential** | Everyone sees operations in the same order, but not necessarily in real time | Total-order broadcast | Rare in practice |
| **Causal** | If B was caused by A (a reply to a post), everyone sees A before B | Track dependencies with vector clocks | Comments, chat threads |
| **Read-your-writes** | You always see your own updates | Read from the leader for N seconds after a write, or pass a version token | Profile edits, "my post appears after I submit" |
| **Monotonic reads** | You never see time go backwards | Stick each user to one replica | Feeds, timelines |
| **Eventual** | If writes stop, all replicas eventually agree | Async replication + anti-entropy | Like counts, view counts, analytics, search index |

Practical trick: **read-your-writes on top of eventual consistency.** After a user writes, read from the primary for a few seconds (or pass the write's log position and only read from a replica that has caught up). After that, fall back to cheap replica reads.

## Quorums: tuning C vs A in leaderless systems

With **N** replicas, a write waits for **W** acknowledgements and a read queries **R** replicas.

- If **R + W > N**, every read set overlaps every write set in at least one replica. So at least one replica you read from has the latest write.
- N=3, W=2, R=2: survives 1 node down for both reads and writes. The common default.
- W=1, R=3: fast writes, slow reads, and reads fail if any node is down.
- W=3, R=1: fast reads, and writes fail if any node is down.

Caveat: **quorums aren't automatically linearizable.** With sloppy quorums (writing to a stand-in node during failures) or concurrent writes, R + W > N can still return stale data. It's a strong tendency, not a proof.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Pick any 2 of 3." | P isn't a choice. The decision is CP or AP during a partition. |
| "CP systems go down during partitions." | Only the minority side stops. The majority keeps serving. |
| "AP means inconsistent all the time." | Without a partition, AP systems are usually consistent within milliseconds. |
| "CAP availability = high availability." | CAP-A means *every* live node answers. A CP system can still have 99.99% uptime. |
| "MongoDB/Cassandra *is* CP/AP." | Most databases are configurable per query (write concern, consistency level). |

## Interview questions

### Q: Is CAP about choosing two of three?
No. Partitions are something the network does to you, so P is given. The real decision is what each node does during a partition: refuse requests to stay linearizable (CP) or keep answering with possibly stale data (AP). With no partition you can have both, and PACELC covers the latency you pay for consistency then.

### Q: Why exactly is partition tolerance mandatory? Can't we just buy a reliable network?
You can make partitions rarer, not impossible. Switches fail, links get cut, firewalls get misconfigured, and a 30-second GC pause looks exactly like a partition to the other nodes. Since a node can't tell "dead" from "slow" from "unreachable", it has to decide what to do on a timeout. Not planning for that doesn't avoid the problem. It means both sides keep writing and corrupt the data.

### Q: Walk me through what a replica does during a partition.
Replica N2 gets a read but can't reach N1, which may hold a newer write. It can return its local value (available, possibly stale: AP) or return an error or wait (consistent, unavailable: CP). It can't return the new value because it never received it. That two-way choice is the whole theorem.

### Q: How does a CP system avoid split brain?
It requires a majority (quorum) for every write and for electing a leader. Two disjoint groups can't both have a majority, so at most one side can make progress. The old leader on the minority side can't get its writes acknowledged and steps down. Fencing tokens stop a paused ex-leader from writing after it wakes up.

### Q: Is a single-node PostgreSQL CP or AP?
CAP describes replicated systems. A single node has no internal network to partition, so it's effectively CA, but it's also a single point of failure. Add synchronous replication with failover and it behaves CP. Reads from async replicas are effectively AP for those reads.

### Q: With N=5 replicas, what W and R give strong reads?
Any W + R > 5, for example W=3 and R=3. That tolerates two failed nodes for both reads and writes.

### Q: How do you give users read-your-writes on an eventually consistent store?
Route a user's reads to the primary for a short window after they write, or pass the write's version or log position and only read from a replica that has caught up to it, or keep the user sticky to one replica.

### Q: Which parts of a ride-hailing app are CP and which are AP?
Driver assignment and payments are CP: failing is better than double-booking or double-charging. Locations, ETAs, surge and ratings are AP: brief staleness is fine, and showing nothing would be worse.

## Interview soundbites

- "Partitions are a property of the network, not a design choice, so the real question is CP or AP per feature."
- "For booking I'm choosing CP: the minority side rejects writes, because rejecting a booking is better than double-booking."
- "Driver locations are AP and eventually consistent. A 2-second-old position is fine."
- "A node can't tell a dead peer from a slow one, so everything hinges on what we do on timeout."
- "PACELC reminds us that strong consistency costs latency even on a good day, so I only pay for it where correctness needs it."

## Further reading

- Gilbert & Lynch, *Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services* (2002): the formal proof.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 5 (Replication) and ch. 9 (Consistency and Consensus).
- Daniel Abadi, *Consistency Tradeoffs in Modern Distributed Database System Design* (2012): PACELC.
- Isolation levels and write skew are covered in [Concurrency control](/fundamentals/concurrency-control).
