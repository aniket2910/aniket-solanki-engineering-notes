---
title: Normalisation, Normal Forms & Denormalisation
summary: Functional dependencies, 1NF through BCNF with examples, the anomalies normalisation prevents — and when to denormalise on purpose for scale.
category: Storing Data
order: 59
---

## The problem normalisation solves

Imagine the first version of a ride-booking app. Someone creates one wide table because it mirrors the trip screen:

```
trips_flat
trip_id | rider_id | rider_phone | driver_id | driver_name | driver_phone | city_id | city_name | fare
--------+----------+-------------+-----------+-------------+--------------+---------+-----------+-----
   1001 |       7  | 98xx-111    |       42  | Asha        | 99xx-222     |      1  | Bengaluru |  250
   1002 |       9  | 97xx-333    |       42  | Asha        | 99xx-222     |      1  | Bengaluru |  180
   1003 |       7  | 98xx-111    |       55  | Ravi        | 96xx-444     |      2  | Pune      |  320
```

It works for a month. Then the same fact (Asha's phone, Bengaluru's name) sits in thousands of rows, and three kinds of bug appear. Codd named them **anomalies** in the early 1970s, when he introduced the first normal forms as part of the relational model ([ER model & relational schema](/fundamentals/er-model-and-relational-schema)):

| Anomaly | What goes wrong in `trips_flat` | Root cause |
|---|---|---|
| **Update** | Asha changes her phone. An `UPDATE` touches 3,000 rows; a bug or a concurrent write misses some, and the table now says she has two numbers. | One fact stored many times |
| **Insert** | A newly onboarded driver can't be recorded until they complete a trip, because `trip_id` is the key and can't be NULL. | Facts about different things share a key |
| **Delete** | Ravi's only trip is deleted for a refund; Ravi himself disappears from the database. | Same |

Normalisation is the discipline of **storing each fact exactly once**, by splitting tables along the dependencies between columns. It isn't a style preference: every anomaly above is a correctness bug.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Functional dependency (FD)** `X → Y` | In every valid instance of the table, two rows that agree on X also agree on Y | Not something you infer from today's data. It's a rule of the domain ("a driver has one phone"). |
| **Trivial FD** | `X → Y` where Y ⊆ X | Not useful; always true |
| **Partial dependency** | A non-key column depends on *part* of a composite key | Not an issue for single-column keys |
| **Transitive dependency** | `A → B → C` where B is not a key, so C depends on the key only via B | Not the same as a chain through keys |
| **Closure X⁺** | Every attribute determined by X, applying the FDs repeatedly | Not a key unless it covers all attributes |
| **Normal form** | A rule a schema meets that rules out a class of anomalies | Not a performance tuning level |
| **Denormalisation** | Deliberately storing a fact more than once, to make reads cheaper | Not "never having normalised". It starts from a normalised source of truth. |

## Functional dependencies (FDs)

`X → Y` means: if two rows agree on X, they must agree on Y. Example: `driver_id → driver_name, driver_phone`.

- **Trivial FD:** Y ⊆ X.
- **Partial dependency:** a non-key column depends on *part* of a composite key.
- **Transitive dependency:** `A → B → C` where B isn't a key.
- **Closure (X⁺):** all attributes determined by X — used to find candidate keys.

### Worked example: finding the key with closures

For `trips_flat`, the domain rules are:

```
trip_id   → rider_id, driver_id, city_id, fare
rider_id  → rider_phone
driver_id → driver_name, driver_phone
city_id   → city_name
```

Compute `{trip_id}⁺`: start with `trip_id`; the first FD adds `rider_id, driver_id, city_id, fare`; those add `rider_phone`, `driver_name, driver_phone`, `city_name`. The closure is every column, so `trip_id` is a super key, and as a single column it is minimal: the candidate key. A shortcut: an attribute that never appears on the right of any FD (here only `trip_id`) must be in **every** key.

## The normal forms

| Form | Rule | Fixes |
|---|---|---|
| **1NF** | Atomic values; no repeating groups or lists in a cell | `languages = "hi, en"` → separate table |
| **2NF** | 1NF + no partial dependency on a composite key | In `(trip_id, item_id) → item_name`, `item_name` depends only on `item_id` → move it out |
| **3NF** | 2NF + no transitive dependency (non-key → non-key) | `trip → driver_id → driver_phone` → driver columns into `drivers` |
| **BCNF** | For every non-trivial FD X → Y, X is a super key | Edge cases where 3NF still allows anomalies with overlapping candidate keys |
| **4NF** | No multi-valued dependencies | Driver's languages and vehicles stored in one table produce a cross product |
| **5NF** | No join dependencies | Rare in practice |

**Practical target:** 3NF (or BCNF) for transactional data. A memorable summary of 3NF: every non-key column depends on *the key, the whole key, and nothing but the key*.

### Worked example

Start: `trip(trip_id, rider_id, rider_phone, driver_id, driver_name, city_id, city_name, fare)`

- `rider_id → rider_phone`, `driver_id → driver_name`, `city_id → city_name` are transitive dependencies.
- 3NF result: `trips(trip_id, rider_id, driver_id, city_id, fare)`, `riders(rider_id, phone)`, `drivers(driver_id, name)`, `cities(city_id, name)`.

Check the anomalies again: Asha's phone now lives in one row of `drivers`, so the update touches one row; a new driver is an insert into `drivers` with no trip; deleting a trip leaves the driver intact.

### When 3NF isn't enough: a BCNF example

Rule set for driver shifts at depots: *each driver works at one depot per city*, and *each depot is in exactly one city*. Table `assignments(driver_id, city, depot)`:

```
(driver_id, city) → depot      -- candidate key
depot             → city       -- depot is not a super key
```

This is in 3NF (`city` is part of a candidate key, which 3NF allows) but not BCNF. The anomaly: "depot D7 is in Pune" is repeated for every driver at D7, so moving a depot means updating many rows. The BCNF decomposition is `depots(depot, city)` and `driver_depots(driver_id, depot)`, but now the rule "one depot per city per driver" spans two tables and can't be enforced by a single unique constraint. That is the classic 3NF vs BCNF trade: BCNF removes more redundancy, 3NF always preserves dependencies.

**Decomposition must be:**
- **Lossless-join** — joining the pieces gives back exactly the original (the common attribute is a key in one of them).
- **Dependency-preserving** — every FD can still be checked within one table (BCNF sometimes can't guarantee this; 3NF always can).

A lossy decomposition is easy to create by accident: split `trips_flat` into `(trip_id, city_name)` and `(city_name, fare)` and the join invents trips that never happened, because `city_name` is a key of neither piece.

## Where it sits

Normalisation is applied right after the ER model, when turning entities into tables, and it governs the **source of truth**: the OLTP database a service owns. Denormalisation appears further along the path, in caches ([caching](/fundamentals/caching)), search indexes, read models fed by events or [change data capture](/fundamentals/change-data-capture), and the columnar warehouse (where star schemas are denormalised on purpose).

```
writes → normalised OLTP tables (source of truth)
             │ events / CDC
             ├─► denormalised read model (trip history screen)
             ├─► cache entry (driver card)
             └─► warehouse fact + dimension tables (analytics)
```

## When you reach for it (and when you don't)

- **Normalise** any data that is written by the application and must stay correct: accounts, orders, payments, inventory, permissions.
- **Stop at 3NF/BCNF.** 4NF and 5NF problems are rare; recognise them, don't hunt for them.
- **Don't split for the sake of it.** A value that never changes independently (a trip's pickup address *as it was at booking time*) is a fact about the trip, not a copy of the rider's address. Snapshotting it is correct modelling, not denormalisation.
- **Denormalise** when a measured hot read needs several joins, when the joined data lives on different shards or services, or when the read store is a key-value or wide-column database that can't join at all ([NoSQL families](/fundamentals/nosql-deep-dive)).

## Denormalisation — on purpose

Normalised schemas need joins. At scale, joins become the bottleneck, and across shards they may be impossible. So systems **deliberately duplicate** data for read performance:

| Technique | Example | Pros | Cons | Use when |
|---|---|---|---|---|
| Copy read-together fields | Trip row stores `driver_name`, `vehicle_plate` for the trip screen | One-row reads | Copies go stale when the source changes | The copied fact rarely changes, or a snapshot is what you want |
| Precomputed counters | `post.like_count` instead of `COUNT(*)` on likes | O(1) reads | Hot-row contention on popular posts; drift if increments are lost | Counts are read far more than written |
| Materialised views / read models | A "rider trip history" table built from events (CQRS) | Read shape matches the screen exactly | Eventual consistency; a rebuild path is needed | Different read and write shapes, high read volume |
| Wide-column tables per query | `messages_by_conversation` in Cassandra | Single-partition reads at huge scale | Every write fans out to every table | The store can't join ([database scaling](/fundamentals/database-scaling)) |
| Postgres `MATERIALIZED VIEW` | Daily revenue per city | Built into the database | Stale until `REFRESH`; refresh costs a full recompute | Reports that tolerate minutes or hours of lag |

**Cost:** you own consistency. Keep the copies in sync through events or triggers, accept brief staleness, and keep the **source of truth normalised**.

> **Say:** *"The source of truth stays in 3NF; the read path uses denormalised copies kept in sync by events, because joins across shards aren't an option."*

## Failure modes in production

- **Silent drift.** A denormalised `driver_name` copy is updated by a consumer that crashed for an hour; trip screens show old names. Always have a reconciliation or rebuild job.
- **Dual writes.** Writing the source row and the copy from application code, in two systems, without a transaction: one succeeds, one fails. Use an outbox or CDC so the copy is derived from the committed change.
- **Counter hot spots.** A viral post's `like_count` row becomes a lock queue. Shard the counter or aggregate increments asynchronously.
- **Over-normalisation.** Splitting every attribute into its own table (EAV designs, "settings as rows") turns simple reads into seven joins and loses type checking.
- **JSON columns as an escape hatch.** A `jsonb` blob holding a list of driver languages is a 1NF violation in disguise: no foreign keys, no uniqueness, awkward indexing. Fine for genuinely schemaless attributes, wrong for relationships.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Normalisation is about saving disk space." | It's about **correctness**: removing update, insert and delete anomalies. Space savings are a side effect. |
| "Normalised schemas are slow." | Joins on indexed keys within one database are cheap. They get expensive across shards or services, or at very high read volume. |
| "Higher normal form is always better." | BCNF can make some rules unenforceable by a single constraint. 3NF is the usual target. |
| "Denormalisation means the schema was badly designed." | Deliberate denormalisation is a read-path optimisation layered on a normalised source of truth. |
| "NoSQL means you don't need to think about normalisation." | You still decide which copy is the truth and how the others are updated. You just enforce it in code rather than the database. |
| "Storing an address on an order is denormalisation." | If the order must remember the address *as of the order*, that's a separate fact. Copying it is correct. |

## Interview questions

### Q: What's the difference between 3NF and BCNF?
3NF allows a dependency X → Y where Y is part of a candidate key even if X isn't a super key; BCNF doesn't. BCNF removes more redundancy but a BCNF decomposition may not preserve all dependencies.

### Q: Why, from first principles, does storing a fact twice cause bugs?
Because the database can no longer enforce that the copies agree. Every change to that fact becomes a multi-row (or multi-system) update, and any crash, bug or concurrent write that touches only some copies leaves the data contradicting itself. Storing it once makes the contradiction impossible by construction.

### Q: Is denormalisation a bad practice?
No — it's a trade-off. It speeds up reads and avoids cross-shard joins at the cost of extra writes and consistency work. Do it deliberately, for measured hot paths, from a normalised source of truth.

### Q: Give an example of an update anomaly.
If driver phone numbers are copied into every trip row, changing a driver's number requires updating thousands of rows; miss one and the data contradicts itself.

### Q: How do you find the candidate keys of a relation?
Compute attribute closures: any attribute set whose closure contains all attributes is a super key; the minimal ones are candidate keys. Attributes never on the right side of any FD must be in every key.

### Q: Walk me through normalising a flat orders table to 3NF.
List the functional dependencies from the domain rules, find the key using closures, then remove partial dependencies (columns that depend on part of a composite key go to their own table) and transitive dependencies (customer details that hang off `customer_id` go to `customers`). Check each split is lossless (the shared column is a key on one side) and that every FD can still be enforced in one table.

### Q: How would you keep a denormalised `driver_name` on trips in sync?
Make the `drivers` table the source of truth and propagate changes asynchronously: an outbox row or CDC event on update, consumed by a job that rewrites the copies, plus a periodic reconciliation. Often the better answer is to decide whether the trip should show the name *at booking time*, in which case the copy is a snapshot and never needs updating.

### Q: When would you not normalise?
Analytical warehouses (star schemas favour wide fact tables and denormalised dimensions for scan speed), immutable event logs, and read models built for one screen. In each case there is either no update path, or a normalised source elsewhere that the copy is rebuilt from.

## Interview soundbites

- "Normalise to remove anomalies; denormalise to remove joins — and only on the read path."
- "Duplicated fields are owned by one service and propagated by events."
- "Normalisation is a correctness tool, not a disk-saving trick: one fact, one place."
- "I'd snapshot the price onto the order line, because the order must remember what the customer actually paid."

## Further reading

- E. F. Codd, *Further Normalization of the Data Base Relational Model* (1971/72): the original 2NF and 3NF.
- Silberschatz, Korth & Sudarshan, *Database System Concepts*: the chapter on relational database design (FDs, closures, BCNF and 3NF decomposition algorithms).
- Ramakrishnan & Gehrke, *Database Management Systems*: schema refinement and normal forms.
- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 2 (data models) and ch. 11–12 (derived data).
- Ralph Kimball, *The Data Warehouse Toolkit*: why analytical schemas denormalise on purpose.
- Related: [ER model & relational schema](/fundamentals/er-model-and-relational-schema), [Choosing a database](/fundamentals/choosing-a-database), [Change data capture](/fundamentals/change-data-capture), [Event-driven architecture](/fundamentals/event-driven-architecture).
