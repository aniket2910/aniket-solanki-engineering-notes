---
title: ER Model, Relational Schema, Keys & Constraints
summary: How to go from requirements to entities and relationships, map them to tables, and protect the data with keys and constraints — the data-modelling step of every design.
category: Storing Data
order: 58
---

## The problem before the relational model

In the 1960s, databases were **navigational**. IBM's IMS stored records in a **hierarchy** (a customer owns orders, an order owns line items), and the CODASYL **network** model let records point to each other through named sets. To answer a question, a program walked the pointers: "go to this customer, follow the first order pointer, follow the next-order pointer, …".

That design had two painful consequences:

1. **Programs were welded to the physical layout.** If the database administrator reorganised the files or added an access path, application code that walked the old pointers broke.
2. **Every new question needed new code.** "Which customers ordered product X?" runs against the direction of the hierarchy, so someone had to write and optimise a new traversal by hand.

In 1970 Edgar F. Codd, at IBM, published *A Relational Model of Data for Large Shared Data Banks*. His idea: store data as plain **relations** (tables of values), connect them by **values** (keys) rather than pointers, and let users say **what** they want while the system works out **how**. That separation is called **data independence**, and every SQL database since is built on it.

The relational model told you how to *store* data, but not how to *decide what the tables should be*. In 1976 Peter Chen proposed the **Entity–Relationship (ER) model**: describe the real world as entities and relationships first, then translate that picture into tables mechanically. That is still the first step of any data design.

## Why model before you pick a database

The data model drives everything downstream: which database fits, what can be sharded, which queries are cheap. In an interview, sketching entities and relationships for two minutes prevents a diagram that can't actually answer the product's queries.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Relation** | A set of tuples that all share the same attributes. In SQL, a table. | Not a "relationship". The name comes from the mathematical relation, not from tables being related. |
| **Tuple** | One row: a value for every attribute | Not an object with identity. Two tuples with identical values are, in theory, the same tuple. |
| **Attribute** | A named column with a **domain** (the set of allowed values) | Not just a type. `fare_paise ≥ 0` narrows the domain beyond `INTEGER`. |
| **Schema** | The structure: table names, columns, types, constraints | Not the data. The data at a moment in time is the **instance**. |
| **Entity** (ER) | A real-world thing you keep facts about | Not automatically a table. Weak entities and multi-valued attributes become tables of their own. |
| **Relationship** (ER) | An association between entities, with a cardinality | Not always a foreign key. M:N relationships become a junction table. |

## The Entity–Relationship (ER) model

| Concept | Meaning | Ride-booking example |
|---|---|---|
| **Entity** | A thing you store facts about | Rider, Driver, Vehicle, Trip |
| **Attribute** | A fact about an entity | Trip.status, Trip.fare |
| **Key attribute** | Uniquely identifies an entity | trip_id |
| **Composite attribute** | Made of parts | address = street + city + pin |
| **Multi-valued attribute** | Many values | a driver's languages |
| **Derived attribute** | Computed from others | rating = avg(ratings) |
| **Weak entity** | Can't be identified without its owner | TripEvent (identified by trip_id + seq) |
| **Relationship** | Association between entities | Rider *books* Trip |

### Cardinality

| Cardinality | Example | Table design |
|---|---|---|
| **1 : 1** | Driver — current Vehicle | FK on either side (often merged) |
| **1 : N** | Rider — Trips | FK `rider_id` on the "many" side (trips) |
| **M : N** | Drivers — Languages | **Junction table** `driver_languages(driver_id, language_code)` |

**Participation:** *total* (every trip must have a rider → `NOT NULL` FK) vs *partial* (a trip may not have a driver yet → nullable FK).

## From ER to relational schema

1. Each strong entity → a table; key attribute → primary key.
2. Weak entity → table whose PK includes the owner's key.
3. 1:N → foreign key on the N side.
4. M:N → junction table with a composite PK of both FKs.
5. Multi-valued attribute → its own table.
6. Derived attributes → usually not stored (or stored deliberately as a denormalised cache).

### Worked example: from requirements to tables

Requirements: *"Riders request trips. A driver is assigned later. Each trip produces a sequence of events (requested, assigned, started, completed). Drivers speak several languages, and riders can filter by language."*

```
 Rider 1 ──books── N Trip N ──served by── 0..1 Driver
                      │                        │
                      1                        M
                      │                        │
                      N                        N
                  TripEvent (weak)          Language
```

| Read from the requirement | ER decision | Table decision |
|---|---|---|
| "Riders request trips" | Rider 1:N Trip, total participation | `trips.rider_id NOT NULL REFERENCES riders` |
| "A driver is assigned later" | Driver 1:N Trip, partial participation | `trips.driver_id` nullable |
| "A sequence of events per trip" | TripEvent is weak, owned by Trip | `trip_events(trip_id, seq, …)` with PK `(trip_id, seq)` |
| "Several languages" | Driver M:N Language | `driver_languages(driver_id, language_code)` with a composite PK |
| "Filter by language" | A query requirement | Index on `driver_languages(language_code, driver_id)` |

```sql
CREATE TABLE riders (
  rider_id     BIGINT PRIMARY KEY,
  phone        TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE trips (
  trip_id      BIGINT PRIMARY KEY,
  rider_id     BIGINT NOT NULL REFERENCES riders(rider_id),
  driver_id    BIGINT REFERENCES drivers(driver_id),        -- partial participation
  status       TEXT NOT NULL CHECK (status IN ('MATCHING','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED')),
  fare_paise   INTEGER CHECK (fare_paise >= 0),
  requested_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE trip_events (
  trip_id      BIGINT NOT NULL REFERENCES trips(trip_id) ON DELETE CASCADE,
  seq          INTEGER NOT NULL,
  kind         TEXT NOT NULL,
  at           TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (trip_id, seq)                                 -- weak entity: owner key + discriminator
);

-- Postgres does not index foreign-key columns for you
CREATE INDEX ON trips (rider_id, requested_at DESC);
CREATE INDEX ON trips (driver_id) WHERE driver_id IS NOT NULL;
```

Notice the last two lines: the schema is not finished until the **queries** are known. "Show a rider's recent trips" needs the `(rider_id, requested_at)` index. See [file organisation & indexing](/fundamentals/file-organization-and-indexing).

## Where it sits

Data modelling happens **before** you choose storage and **before** you shard. In the interview flow it comes right after requirements and the API: *requirements → API → entities and access patterns → database choice → schema and indexes → scaling*. The entities you draw here become the tables, the shard key candidates ([database scaling](/fundamentals/database-scaling)) and the events other services consume.

## Keys

| Key | Definition |
|---|---|
| **Super key** | Any set of columns that uniquely identifies a row |
| **Candidate key** | A *minimal* super key (no column can be removed) |
| **Primary key** | The candidate key you choose; unique and not null |
| **Alternate key** | Candidate keys not chosen as primary (enforce with `UNIQUE`) |
| **Composite key** | A key made of several columns |
| **Foreign key** | Column(s) referencing another table's key |
| **Surrogate key** | An artificial ID (sequence, UUID, Snowflake) instead of a natural one |
| **Natural key** | A real-world identifier (email, phone, PAN) |

**Surrogate vs natural:** natural keys change (people change phones) and leak information; surrogates are stable and compact. Use a surrogate PK and a `UNIQUE` constraint on the natural key.

### Choosing a surrogate key

| Option | Pros | Cons | Use when |
|---|---|---|---|
| `BIGINT` identity / sequence | 8 bytes, ordered, fast inserts at the right edge of the B-tree | One database hands them out; IDs are guessable and reveal volume | Single primary database |
| UUID v4 (random) | Generated anywhere, no coordination | 16 bytes; random inserts scatter across the index, hurting cache locality and causing page splits | IDs must be created offline or on clients |
| UUID v7 / ULID (time-ordered) | Generated anywhere *and* roughly ordered, so inserts stay near the right edge | 16 bytes; creation time is visible in the ID | Distributed inserts into B-tree databases |
| Snowflake-style 64-bit | Ordered, compact, generated per node | Needs worker-ID assignment and sane clocks | High-volume distributed systems |

More detail in [unique ID generation](/fundamentals/unique-id-generation).

## Constraints (integrity)

| Constraint | Protects |
|---|---|
| **Domain** (types, `CHECK`) | Values are in range — fare ≥ 0, status in a set |
| **NOT NULL** | Required facts exist |
| **UNIQUE** | No duplicates — one account per phone |
| **Entity integrity** | PK is unique and never null |
| **Referential integrity** | FKs point to existing rows; define `ON DELETE` behaviour (RESTRICT, CASCADE, SET NULL) |

Constraints are your **last line of defence**: application bugs and race conditions get caught by the database. A `UNIQUE (idempotency_key)` constraint is a race-proof way to deduplicate requests.

### Why the database must enforce it, not the application

A "check then insert" in code has a gap between the check and the insert:

```
Request A: SELECT … WHERE phone = '98…'  → none
Request B: SELECT … WHERE phone = '98…'  → none
Request A: INSERT phone = '98…'           → ok
Request B: INSERT phone = '98…'           → ok   ← two accounts, one phone
```

With `UNIQUE (phone)`, request B's insert fails with a unique-violation error, which the application turns into "account already exists". The index behind the constraint is checked atomically with the insert, so no interleaving can sneak past it. This is the same reason [concurrency control](/fundamentals/concurrency-control) leans on constraints.

### Constraints in PostgreSQL worth knowing

| Feature | What it does | Typical use |
|---|---|---|
| **Partial unique index** | `CREATE UNIQUE INDEX ON trips (rider_id) WHERE status IN ('MATCHING','ASSIGNED','IN_PROGRESS')` | "A rider has at most one active trip" |
| **Exclusion constraint** | Rejects two rows whose values overlap by an operator (needs `btree_gist` for mixing equality and ranges) | "No two bookings for the same room overlap in time" |
| **Deferrable constraint** | `DEFERRABLE INITIALLY DEFERRED` checks at `COMMIT` instead of per statement | Swapping two rows' positions, circular references |
| **`NOT VALID` then `VALIDATE CONSTRAINT`** | Adds an FK or CHECK without scanning old rows under a heavy lock, then validates separately | Adding constraints to large live tables |
| **`UNIQUE NULLS NOT DISTINCT`** (Postgres 15+) | Treats NULLs as equal for uniqueness | Optional fields that must still be unique |

### ON DELETE choices

| Option | Behaviour | Use when | Risk |
|---|---|---|---|
| `RESTRICT` / `NO ACTION` (default) | Refuse to delete a parent with children | Financial and audit data | None; the app must handle the error |
| `CASCADE` | Delete the children too | Children have no meaning alone (trip_events of a trip) | One delete can remove millions of rows and hold locks for a long time |
| `SET NULL` | Clear the reference | Optional link (trip's driver deleted) | Orphans lose context |
| Soft delete (`deleted_at`) | Never delete; filter in queries | Users, anything regulated or restorable | Every query and unique index must account for it |

## Modelling in NoSQL is different

In wide-column and document stores you model **per query**, not per entity: duplicate data so each read hits one partition, and accept that the database won't enforce relationships. See [choosing a database](/fundamentals/choosing-a-database) and [NoSQL families](/fundamentals/nosql-deep-dive). Even then, drawing the ER diagram first is useful: it tells you which facts you are duplicating and which service owns the original.

## Failure modes in production

- **Missing FK index.** Deleting a rider makes Postgres look for referencing trips; without an index on `trips.rider_id` that is a full scan per deleted row.
- **Cascade storms.** `ON DELETE CASCADE` down a deep hierarchy turns one click into a huge, lock-heavy transaction.
- **Status as free text.** Without a `CHECK` or enum, typos like `'COMPLETE'` vs `'COMPLETED'` creep in and break reports.
- **Natural keys as PKs.** A phone number used as a PK must be updated in every referencing table when the user changes it.
- **"We'll add constraints later".** Adding a constraint to a table that already contains violating rows fails, and cleaning them up is a project.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Relational means the tables are related." | A *relation* is the mathematical name for a table. Relationships are modelled with keys on top of that. |
| "Postgres indexes foreign keys automatically." | It indexes the **referenced** primary key or unique column, not the **referencing** column. You add that index yourself. (MySQL InnoDB does create one.) |
| "The app already checks uniqueness, so the constraint is redundant." | Two concurrent requests both pass the app check. Only the database constraint is race-proof. |
| "UUID primary keys are free." | Random UUIDs are twice the size of a `BIGINT` and scatter inserts across the index. Time-ordered IDs (UUID v7, Snowflake) avoid most of the cost. |
| "A `UNIQUE` column can hold only one NULL." | By default in Postgres, NULLs are not equal to each other, so many NULLs are allowed. |
| "ER modelling is only for SQL." | The entities and their ownership matter just as much when you denormalise into a document or wide-column store. |

## Interview questions

### Q: Candidate key vs primary key vs super key?
A super key is any set of columns that uniquely identifies rows; a candidate key is a minimal super key; the primary key is the candidate key you pick to identify rows.

### Q: Why, from first principles, did the relational model replace hierarchical and network databases?
Navigational databases made programs follow physical pointers, so reorganising storage broke code and every new question needed a new hand-written traversal. Codd's model connects data by values and lets you state *what* you want, so the system can choose access paths and the physical layout can change without touching applications. That data independence is what made general-purpose query languages and optimisers possible.

### Q: Walk me through modelling a ride-booking system's data from the requirements.
Pull nouns out as entities (rider, driver, trip, vehicle), verbs as relationships (rider books trip, driver serves trip), and read cardinality and participation from the wording: a trip must have a rider (NOT NULL FK) but gets a driver later (nullable FK). M:N relationships such as driver languages become junction tables, and per-trip events become a weak entity keyed by `(trip_id, seq)`. Finally list the top queries and add the indexes they need.

### Q: How do you model a many-to-many relationship?
With a junction table holding the two foreign keys (composite primary key), plus any attributes of the relationship itself (e.g. `enrolled_at`).

### Q: Should foreign keys be enforced in a sharded system?
Within a shard, yes. Across shards the database can't enforce them, so you keep related rows on the same shard (choose the shard key accordingly) or enforce relationships in the application and repair with background jobs.

### Q: Why use a surrogate key if email is already unique?
Emails change and are personal data you don't want copied into every referencing table. A surrogate ID is stable, compact and meaningless; keep `UNIQUE(email)` as an alternate key.

### Q: How would you guarantee a rider never has two active trips at once?
A partial unique index on `trips(rider_id)` restricted to active statuses. Two concurrent requests both try to insert, and the second one fails the constraint, so no locking code is needed. An application-only check would race.

### Q: What's the danger of ON DELETE CASCADE?
One delete can silently remove a large tree of rows in a single long transaction, holding locks and generating a lot of WAL. Use it only for children that have no meaning without the parent, and prefer RESTRICT or soft deletes for anything with business or audit value.

## Interview soundbites

- "Trips reference riders with a NOT NULL foreign key; driver_id is nullable until assignment — partial participation."
- "I put the uniqueness rule in the database, not just the code, so concurrent requests can't violate it."
- "Surrogate primary key for stability, a UNIQUE constraint on the natural key for correctness."
- "The schema isn't done until I've listed the top queries and the indexes that serve them."

## Further reading

- E. F. Codd, *A Relational Model of Data for Large Shared Data Banks* (Communications of the ACM, 1970).
- Peter Chen, *The Entity-Relationship Model: Toward a Unified View of Data* (ACM TODS, 1976).
- Silberschatz, Korth & Sudarshan, *Database System Concepts*: chapters on the relational model and E-R design.
- Ramakrishnan & Gehrke, *Database Management Systems*: conceptual design with the ER model.
- PostgreSQL documentation: "Constraints" and "CREATE INDEX" (partial and unique indexes, exclusion constraints).
- Related: [Normalisation](/fundamentals/normalization), [Relational algebra & SQL](/fundamentals/relational-algebra-and-sql), [Choosing a database](/fundamentals/choosing-a-database).
