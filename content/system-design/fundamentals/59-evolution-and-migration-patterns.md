---
title: Evolution & Migration Patterns
summary: How to change a running system without a big-bang rewrite or downtime. Strangler fig, branch by abstraction, parallel run and dark launch, expand–contract for schemas and APIs, online data migration (backfill, dual-run via CDC, verify, cut over), feature flags and API versioning, with one end-to-end migration walked through.
category: Design Patterns
order: 105
---

## The problem: the system has to change while it's running

Every successful system eventually needs a change that's bigger than a normal feature: split a module out of the monolith, move from MySQL to Postgres, replace a payment provider, rename a column used by twelve services. The system can't stop while you do it.

The tempting answer is the **big-bang rewrite**: freeze the old system, build the new one, switch over in one weekend. It fails in predictable ways. The rewrite takes years longer than planned, the old system keeps changing underneath it, users get no value in the meantime, and the switch-over is the riskiest day the team will ever have, with no easy way back.

The patterns on this page share one idea: **make every big change as a series of small, reversible steps, each of which leaves the system working in production.** Old and new run side by side for a while, traffic or data moves gradually, and each step can be verified and undone.

Deployment strategies (rolling, blue-green, canary) and the mechanics of schema migrations are covered in [from commit to production](/fundamentals/from-commit-to-production). This page is about the larger moves built on top of them.

## Precise definitions

| Pattern | One-line definition | What it is *not* |
|---|---|---|
| **Strangler fig** | Put a routing layer in front of the old system and move functionality to the new one route by route until nothing is left | Not a rewrite behind a curtain; each moved piece goes live on its own |
| **Branch by abstraction** | Introduce an interface over the thing being replaced, build the new implementation behind it, switch, then delete the old one, all on the main branch | Not a long-lived feature branch |
| **Parallel run** | Send real requests to both old and new implementations, use the old result, and compare | Not a canary; users only ever see the old result |
| **Dark launch / shadow traffic** | Exercise new code with real production traffic while hiding its effects from users | Not a release; nobody sees the output |
| **Expand–contract (parallel change)** | Add the new shape alongside the old, migrate every user of it, then remove the old shape | Not one migration; at least three separate deploys |
| **Backfill** | Copy existing historical data into the new store or shape | Not ongoing sync; it covers the past, CDC covers the present |
| **Feature flag** | A runtime switch that turns code paths on or off without a deploy | Not a permanent configuration system; most flags should be deleted |

## Explain it like I'm five

Everyday pictures you can use to open an answer, then the one-line bridge to the technical version.

| Pattern | The everyday picture | Bridge to say in the interview |
|---|---|---|
| **Strangler fig** | Renovating a house room by room while still living in it, instead of knocking it down | "A proxy sends one route at a time to the new system until the old one has nothing left." |
| **Branch by abstraction** | Putting a standard socket on the wall first, so you can later swap the old lamp for a new one in seconds | "First route every caller through an interface, then swap the implementation behind it." |
| **Parallel run** | A trainee cashier counts the change alongside the experienced one, and they compare, but only the experienced one hands it over | "Both versions run on real inputs; users see the old result while we compare." |
| **Dark launch** | A dress rehearsal with the theatre lights on but no audience | "Mirror real traffic to the new system to test it under load, with no user-visible effect." |
| **Expand–contract** | Building the new bridge next to the old one, moving traffic over, then removing the old bridge | "Add the new shape, migrate everything, then remove the old one, so every step is reversible." |
| **Online data migration** | Moving house while still receiving post: forward new mail, move the old boxes, check nothing's missing, then hand back the keys | "CDC covers new changes, backfill covers history, verification proves it, then we cut over." |
| **Feature flag** | A light switch for a new room: wiring is done, but you decide when to turn it on, and can turn it off | "Deploy dark, release with a flag, and roll back in seconds without a deploy." |

## Strangler fig

Martin Fowler named it after the strangler fig vine, which grows around a host tree until it stands on its own and the tree inside has gone.

```
 Phase 1                     Phase 2                         Phase 3
 client ─▶ proxy ─▶ legacy   client ─▶ proxy ─┬─▶ legacy      client ─▶ proxy ─▶ new services
                                              │  (/orders, /…)            (legacy switched off)
                                              └─▶ new (/catalog, /search)
```

**Steps:**

1. **Intercept:** put a routing layer (API gateway, reverse proxy, or the load balancer's path rules) in front of the legacy system. At first it sends 100% of traffic to legacy, which changes nothing but gives you the switch.
2. **Pick a seam:** choose a piece with clear boundaries and real value. Read-heavy, low-risk endpoints (catalog browsing, search) are a good start; core write paths (payments) come later, once the approach is proven.
3. **Build the new piece** behind an [anti-corruption layer](/fundamentals/service-architecture-patterns) so it doesn't inherit the legacy model.
4. **Sync the data** while both run: usually CDC from the legacy database into the new service's store ([change data capture](/fundamentals/change-data-capture)).
5. **Shift traffic** for that route gradually (1% → 10% → 100%), optionally after a parallel run, with the proxy rule as the instant rollback.
6. **Remove** the legacy code and data for that piece. Repeat.

**Pitfalls:** stopping halfway (two systems running forever), so set an end date per piece; legacy code that shares database tables across features, which makes seams hard to cut, so carve the data out first; and moving pieces with no business value just to make progress visible.

## Branch by abstraction

The strangler fig works at the request level. Branch by abstraction does the same thing **inside the code**, when the thing being replaced is a library, a data store or a provider used from many places.

```
 1. callers ─▶ OldPaymentClient                  (used directly in 40 places)
 2. callers ─▶ PaymentGateway (interface) ─▶ OldPaymentClient     ← refactor, ship, no behaviour change
 3. callers ─▶ PaymentGateway ─┬─▶ OldPaymentClient
                               └─▶ NewPaymentClient (behind a flag, 1% of traffic)
 4. callers ─▶ PaymentGateway ─▶ NewPaymentClient                 ← flag at 100%
 5. delete OldPaymentClient and the flag; keep or inline the interface
```

Every step merges to the main branch and deploys, so there's no month-long branch to merge at the end. It's [hexagonal architecture](/fundamentals/service-architecture-patterns) used as a migration tool.

## Parallel run and dark launch

You want evidence that the new implementation is correct *before* users depend on it.

**Parallel run:**

```
 request ─▶ old implementation ──▶ response to the user
        └─▶ new implementation ──▶ compare with old, record any difference (never returned)
```

Compare results, log every mismatch with its inputs, and fix until the mismatch rate is essentially zero. GitHub's open-source **Scientist** library made this pattern popular for refactoring critical code paths.

**Dark launch / shadow traffic:** mirror real production requests to the new system (Envoy and Istio support traffic mirroring) to test performance and stability under real load before any user sees it.

**Rules for both:**

- The new path **must not have side effects**: no emails, no charges, no writes to shared data. Point it at its own store or stub the effects.
- Run it asynchronously or with a strict timeout so it can't slow the real request.
- Budget the extra load: shadowing doubles the traffic to the new system.

## Expand–contract (parallel change)

**Problem:** the database schema (or an API, or an event format) is used by code that can't all change at the same instant. During a rolling deploy, old and new versions of the service run side by side; consumers of an API or event upgrade on their own schedule. Any change that breaks the old shape breaks something.

**How:** never change a shape in place. Expand, migrate, contract:

**Worked example: renaming `users.fullname` to `display_name`**

| Step | Deploy | State |
|---|---|---|
| 1. **Expand** | Migration: add the nullable column `display_name` | Old code ignores it |
| 2. Dual write | App writes both `fullname` and `display_name`; still reads `fullname` | New rows have both |
| 3. **Backfill** | Batch job: `UPDATE … SET display_name = fullname WHERE display_name IS NULL`, in chunks of ~1,000 rows | Every row has both |
| 4. Switch reads | App reads `display_name` (behind a flag, so you can switch back) | Old column now only written |
| 5. Stop writing old | App writes only `display_name` | Old column stale |
| 6. **Contract** | Migration: drop `fullname`, once no deployed version uses it | Done |

At every step, the code running in production works with the schema in production, so each step can be rolled back on its own. It takes six steps instead of one `ALTER TABLE … RENAME`, and that's the price of zero downtime.

**The same pattern for APIs and events:** add the new field or endpoint, migrate consumers, track who still uses the old one (logs, metrics per client), then remove it. For events, only make **backward-compatible** changes (add optional fields, never remove or retype), enforced by a schema registry; a breaking change becomes a new event type or topic. See [API design](/fundamentals/api-design).

## Online data migration: moving to a new data store

Moving data between databases (MySQL to Postgres, Postgres to DynamoDB, one shard layout to another) while writes continue follows the same shape at a larger scale:

```
 1. Sync      CDC streams every change from old → new             (covers the present)
 2. Backfill  bulk copy of existing rows → new, idempotent upserts (covers the past)
 3. Verify    row counts, checksums per key range, sampled deep comparisons;
              shadow reads: read from both, compare, serve old
 4. Cut over  reads → new (gradually, behind a flag)
              then writes → new (brief write pause, or reverse CDC new → old)
 5. Fallback  keep old in sync from new for a while, so you can switch back
 6. Retire    stop sync, archive and delete old
```

Key points:

- **Start CDC before the backfill,** and make both write idempotently with the latest version winning, so a row changed during the copy ends up correct.
- **Verification is the real work.** Plan how you'll *prove* the two stores match before you start copying.
- **Avoid application-level dual writes** for this: writing to both stores from the app has the same crash-in-between problem as any dual write. CDC from one source of truth is safer ([data & consistency patterns](/fundamentals/data-consistency-patterns)).
- **Writes are the hard part.** Reads can switch gradually; writes need one source of truth at a time, so plan a short write freeze or a reverse sync.

## Feature flags as a migration tool

Flags separate **deploying** code from **releasing** behaviour, which is what makes the steps above reversible in seconds:

| Flag type | Purpose | Lifetime |
|---|---|---|
| **Release flag** | Hide unfinished work; ramp a new path 1% → 100% | Days to weeks, then delete |
| **Migration flag** | Switch reads or writes between old and new | Until the migration completes |
| **Ops / kill switch** | Turn off an expensive feature under load | Long-lived, on purpose |
| **Permission / experiment** | Per-customer access, A/B tests | Varies |

The cost is **flag debt**: every flag doubles the paths through the code. Give each one an owner and a removal date, and delete it as part of finishing the migration.

## API versioning

Expand–contract covers most changes without a new version. When a breaking change is truly needed:

| Approach | Example | Trade-off |
|---|---|---|
| **URL version** | `/v2/orders` | Obvious and easy to route; whole-API granularity |
| **Header / media type** | `Accept: application/vnd.app.v2+json` | Clean URLs; harder to test and cache |
| **Date-based versions** | Each client pinned to the API as of a date, as Stripe does | Fine-grained; needs transformation layers internally |

Mobile apps make this harder: old app versions stay installed for years, so old API shapes must be supported for a long time, or old versions forced to upgrade. See [mobile clients](/fundamentals/mobile-clients).

## One migration end to end

**Goal:** extract "product catalog" from a monolith into its own service with its own database.

1. Put the gateway in front of the monolith (if it isn't already) with all traffic going to the monolith.
2. Define a `CatalogRepository` interface inside the monolith and route all catalog access through it (branch by abstraction).
3. Build the catalog service with its own Postgres and an anti-corruption layer over the monolith's product tables.
4. Start CDC from the monolith's product tables into the new database, then backfill; verify counts and checksums.
5. Parallel-run catalog reads: the monolith serves, the new service is called in the background, and mismatches are logged until they reach zero.
6. Route `GET /products/*` to the new service: 1%, 10%, 100%, with the gateway rule as rollback.
7. Move writes: admin product edits go to the new service, which becomes the source of truth; reverse CDC keeps the monolith's copy updated for the parts that still read it.
8. Move the remaining monolith readers to the catalog API or events, stop reverse sync, drop the old tables, delete the old code and flags.

Each step is small, live and reversible. That's the whole approach.

## When you reach for what

| Situation | Pattern |
|---|---|
| Replace a legacy system or module | Strangler fig (+ ACL + CDC) |
| Replace a library, store or provider used throughout the code | Branch by abstraction |
| Prove a new implementation matches the old | Parallel run |
| Test a new system under real load | Dark launch / shadow traffic |
| Change a schema, API or event shape without downtime | Expand–contract |
| Move data to a new store while writes continue | CDC + backfill + verify + gradual cutover |
| Make any of the above reversible in seconds | Feature flags |

## Failure modes in production

| Failure | Cause | Fix |
|---|---|---|
| Migration stalls at 70% for years | No end date, the last pieces are the hardest | Plan the hardest pieces early; deadlines per piece; track remaining traffic to legacy |
| Data mismatch found after cutover | Verification skipped or sampled too lightly | Checksums per key range, shadow reads, a reconciliation job before and after |
| Shadow traffic charged real cards | Side effects not stubbed | Side-effect-free shadow paths, separate stores |
| Rollback impossible | Contract step (column dropped) shipped with the switch | Contract only after the new path has been stable for a while |
| Old mobile apps break | API shape removed while old versions are still used | Track usage per client version; force-upgrade or keep compatibility |
| Codebase full of dead flags | No removal discipline | Owner and expiry per flag; lint for stale flags |
| Backfill overloads production | Copying as fast as possible | Throttled chunks, run off-peak, read from a replica |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "A clean rewrite is faster than incremental migration." | Rewrites routinely overrun and deliver nothing until the switch. Incremental steps deliver value and lower risk as they go. |
| "Renaming a column is one migration." | Without downtime it's expand, dual write, backfill, switch reads, stop writes, contract. |
| "Dual writes from the app keep two databases in sync." | A crash between the writes leaves them diverged. Use CDC from a single source of truth. |
| "Shadow traffic is risk-free." | Only if every side effect is stubbed and the extra load is planned for. |
| "Feature flags are free." | Every live flag multiplies code paths and test cases. Remove them once they've done their job. |

## Where it's used

- **Monolith to microservices:** strangler fig through a gateway, with CDC and ACLs, one capability at a time.
- **Database moves** (on-premises to cloud, MySQL to Postgres, re-sharding): CDC + backfill + verification + gradual cutover.
- **Payment provider switches:** branch by abstraction, parallel authorisations in sandbox, flagged ramp-up.
- **Critical-path refactors:** parallel runs (Scientist-style) comparing old and new code on live inputs.
- **Every zero-downtime schema change:** expand–contract.

## Interview questions

### Q: How would you migrate a monolith to microservices without a rewrite?
The strangler fig: put a routing layer in front, extract one capability at a time behind an anti-corruption layer, sync its data with CDC, verify with a parallel run, and shift that route's traffic gradually with the proxy rule as rollback. Delete the old code for each piece once it's fully moved. Start with low-risk, high-value seams and set an end date for each piece.

### Q: Walk me through renaming a heavily used database column with zero downtime.
Expand: add the new column. Deploy code that writes both and reads the old. Backfill in throttled chunks. Switch reads to the new column behind a flag. Stop writing the old one. Finally drop it, once no running version references it. Every step is compatible with the code before and after it, so each can be rolled back.

### Q: Why, from first principles, does a rename need so many steps?
During a rolling deploy, old and new code run against the same database at the same time, and a rollback brings the old code back. Any single step that breaks the old code's assumptions (the old column vanishing) breaks the instances still running it. Splitting the change makes every intermediate state valid for both versions.

### Q: How do you move a live table to a new database while writes continue?
Start CDC from the old store into the new one, then backfill historical rows with idempotent upserts, so changes during the copy are applied in the right order. Verify with counts, checksums per key range and shadow reads. Switch reads gradually, then move writes with a short freeze or reverse sync for fallback, and retire the old store once it's stable.

### Q: What's the difference between a parallel run and a canary?
In a parallel run every request goes to both versions, users only see the old result, and the new one is compared for correctness. In a canary a small share of real users are served by the new version. Parallel runs prove correctness without user risk; canaries prove behaviour with real users at limited blast radius. They're often used in that order.

### Q: How do you replace a third-party provider used in forty places in the code?
Branch by abstraction: first refactor all forty call sites to go through one interface with the old provider behind it, and ship that with no behaviour change. Then add the new provider behind the same interface, ramp it up with a flag, and finally delete the old implementation and the flag. Everything happens on the main branch with small deploys.

### Q: How do you make an event-schema change without breaking consumers?
Only make backward-compatible changes: add optional fields with defaults, never remove or retype existing ones, and enforce this with a schema registry's compatibility checks. A genuinely breaking change becomes a new event version or topic, published alongside the old one until every consumer has moved.

## Interview soundbites

- "Strangle, don't rewrite: one route at a time, with the proxy rule as rollback."
- "Every schema change is expand, migrate, contract; each step works with the code before and after it."
- "Prove the new path with a parallel run before any user depends on it."
- "CDC from one source of truth, never dual writes from the application."
- "Flags make it reversible; deleting them makes it finished."

## Further reading

- Martin Fowler, "StranglerFigApplication", "BranchByAbstraction" and "ParallelChange" (bliki articles).
- Sam Newman, *Monolith to Microservices*: strangler fig, parallel run, data migration patterns.
- Pete Hodgson, "Feature Toggles (aka Feature Flags)" (martinfowler.com).
- Related: [From commit to production](/fundamentals/from-commit-to-production), [Change data capture](/fundamentals/change-data-capture), [Microservices vs monolith](/fundamentals/microservices-vs-monolith).
