---
title: From Commit to Production — What Happens When You Click Deploy
summary: The whole path end to end — build once, deploy many; MR pipeline to registry to Helm to rolling update; deployment strategies (rolling, blue-green, canary, shadow, feature flags); rollbacks; safe database migrations with expand–contract; and GitOps vs pipeline push.
category: Running It
order: 91
---

## The problem before CI/CD

Not so long ago, a release looked like this:

1. Developers worked on long-lived branches for weeks, then spent days merging them ("integration hell").
2. Someone built the release **on their own laptop**, zipped it, and copied it to servers with FTP, `scp` or a remote desktop session.
3. A "release night" was booked. Ops SSHed into each server, stopped the app, copied files, ran SQL scripts by hand, restarted, and checked the homepage.
4. When it broke, nobody was sure which files were on which server, so rolling back meant restoring backups and hoping.

The failures were always the same kind:

| Symptom | Root cause |
|---|---|
| "Works on my machine" | The build depended on whatever was installed on one laptop: Node version, global packages, environment variables |
| Server 3 behaves differently from server 1 | Hand-edited servers drift apart ("snowflake servers") |
| A release is scary, so releases are rare | Rare releases are big, big releases break more, so they become scarier still |
| Rollback takes hours | Nothing recorded *exactly* what was deployed, so there's nothing exact to go back to |
| Outage during deploy | The app was stopped, replaced and restarted, with nothing serving in between |

Three ideas fixed this. **Continuous integration** (merge small changes often, and let a machine build and test every one; see [CI/CD with GitLab](/fundamentals/ci-cd-gitlab)). **Immutable artefacts** (build a container image once, never modify it; see [Docker](/fundamentals/docker-and-containers)). And **declarative deploys** (tell an orchestrator which artefact should run, and let it replace instances safely; see [Kubernetes](/fundamentals/kubernetes-essentials)). The book *Continuous Delivery* (Humble and Farley, 2010) put the pieces together into the "deployment pipeline".

## The one-paragraph mental model

A deploy is **not** copying code onto servers. Your pipeline **builds an immutable image** and **stores it in a registry**. A deploy job then **changes the desired state** in Kubernetes ("run image `api:3f9a1c2`"). Kubernetes notices the difference and performs a **rolling update**: each node **pulls** the new image from the registry, starts new pods, waits for them to be **ready**, then stops old pods. Rollback is the same thing with the previous image tag.

```widget
deploy
```

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Build** | Turning source into a runnable artefact: install dependencies, compile (tsc, Webpack), package into an image | Not a deploy. A build can happen hours before anything goes live |
| **Artefact** | The immutable output of a build, identified by a digest or SHA tag (`api:3f9a1c2`) | Not "the code on `main`". `main` moves; the artefact doesn't |
| **Deploy** | Making an artefact run in an environment | Not a release. Code can be deployed but switched off |
| **Release** | Exposing a behaviour to users | Not tied to a deploy when you use feature flags |
| **Promotion** | Moving the *same* artefact from one environment to the next (staging → production) | Not rebuilding per environment |
| **Rollback** | Returning to a previously deployed artefact | Not reverting the database. Data changes don't roll back with the image |
| **Continuous delivery** | Every green commit on `main` *could* go to production; a human presses the button | Not continuous deployment |
| **Continuous deployment** | Every green commit on `main` goes to production automatically | Not suitable without strong automated tests and canaries |

## Build once, deploy many

The single most important rule of the pipeline:

> Build the artefact **once**, tag it with the commit SHA, and promote **that exact artefact** through every environment. Only configuration changes between environments.

```
                 build once
commit 3f9a1c2 ───────────────▶  registry: api:3f9a1c2   (immutable)
                                    │             │
                                    ▼             ▼
                               staging        production
                         values-staging.yaml  values-prod.yaml
                         (DB url, replicas,   (DB url, replicas,
                          feature flags)       feature flags)
```

Why it matters:

- **What you tested is what you ship.** Rebuilding for production means a different `yarn install` on a different day, possibly with a different transitive dependency. Then staging tested something that isn't running in production.
- **Traceability.** `api:3f9a1c2` maps to exactly one commit, one MR, one pipeline. "What's running in prod?" has a precise answer.
- **Rollback is cheap.** The previous image is still in the registry. Going back is just pointing at an older tag.
- **Config lives outside the image** (the twelve-factor app rule): environment variables, ConfigMaps, Secrets and Helm values. The same image reads a different database URL in each environment.

Never deploy `latest`. It is a moving pointer: two nodes can pull different images under the same name, and you can't roll back to "the previous latest". Some teams pin by **digest** (`api@sha256:…`) for complete certainty.

## The full path, step by step

A typical Node/React service on GitLab and EKS. Timings are realistic for a medium-sized service with warm caches.

```
 developer                GitLab                      registry          EKS cluster
 ─────────                ──────                      ────────          ───────────
 git push ──▶ MR pipeline (runners, Docker executor)
              pre-build → Snyk → lint → build → unit → integration → e2e        ~10–20 min
              review + approvals ──▶ merge to main
              main pipeline: same checks again
              docker build -t api:3f9a1c2 ─────────▶ push (once)               ~2–4 min
              helm upgrade --set image.tag=3f9a1c2 (staging) ──────────────▶  Deployment changed
                                                     ◀──── kubelet pulls ──── new pods
                                                                              readiness ✓ → traffic
              smoke tests on staging
              ▶ manual, protected "deploy production" job ─────────────────▶  same image, prod values
```

| # | Step | Who does it | What happens | Typical time |
|---|---|---|---|---|
| 1 | Push branch, open MR | You | GitLab reads `.gitlab-ci.yml` and creates an MR pipeline | seconds |
| 2 | MR pipeline | GitLab Runners, each job in a fresh Docker container | Pre-build checks, Snyk dependency scan, lint, build (yarn + tsc, Webpack), Jest unit, Supertest integration with `services:` containers, Cypress e2e | 10–20 min |
| 3 | Review and merge | Reviewers | Required approvals, green pipeline, then merge into protected `main` | hours |
| 4 | Main pipeline | Runners | Repeats the checks on the merged commit, which is new code | 10–20 min |
| 5 | Build image | Runner | `docker build` tagged with `$CI_COMMIT_SHA` | 1–3 min |
| 6 | Push image | Runner | `docker push` to a private registry (ECR, GitLab registry). **The only push** | 10–60 s |
| 7 | Deploy staging | Deploy job | `helm upgrade --install api ./chart -f values-staging.yaml --set image.tag=3f9a1c2 --wait` | 1–3 min |
| 8 | Schedule and pull | Scheduler, kubelet | The scheduler places pods; each node's kubelet **pulls** the image (cached layers make this fast) | 5–30 s per node |
| 9 | Readiness | kubelet, Service | The readiness probe must pass before the pod joins the Service's endpoints | 5–30 s |
| 10 | Rolling replacement | Deployment controller | New ReplicaSet up, old one down, within `maxSurge` / `maxUnavailable` | 1–3 min for ~10 pods |
| 11 | Production | Manual, protected job | Same image, `values-prod.yaml`. Only maintainers can run it | 2–5 min |

So a small change is roughly **30–60 minutes** from push to production, most of it in tests and review. The deploy itself is minutes.

Two facts interviewers probe:

- **The pipeline pushes to the registry; the cluster pulls from it.** The deploy job never copies code into pods. It changes one field (the image tag) in the desired state.
- **Readiness gates traffic.** A new pod gets requests only after it reports ready. A version that never becomes ready stalls the rollout while old pods keep serving.

### Rolling update details

- A **Deployment** owns **ReplicaSets**. A new image means a new ReplicaSet scaled up while the old one scales down.
- `maxSurge` (extra pods allowed during rollout) and `maxUnavailable` (pods allowed to be missing) set the pace. `maxUnavailable: 0` means capacity never drops.
- **Graceful shutdown:** on SIGTERM the app stops accepting new requests, finishes in-flight ones, closes DB connections, then exits within `terminationGracePeriodSeconds`. A short `preStop` sleep covers the moment while the pod is still being removed from load balancers.
- `helm upgrade --wait` makes the pipeline job wait until the rollout is healthy, and `--atomic` rolls back automatically if it isn't. Then a red job really means "production did not change".

## Where it sits

The deploy pipeline sits *beside* the request path, not in it. It changes what runs behind each box:

```
client → DNS → CDN → load balancer → Ingress → Service → pods (api:3f9a1c2) → cache / DB / queue
                                                    ▲
                     pipeline changes this ─────────┘   (and the DB schema, via migrations)
```

The two things it changes, **the code in the pods** and **the schema of the database**, have very different rollback stories. That difference drives most of this page.

## Deployment strategies

A strategy answers: *how do old and new versions share traffic during the change?*

### Recreate

Stop all old pods, then start new ones. There's downtime in between. Use it only when two versions **must not run at once** (e.g. a singleton consumer that would double-process, or an internal tool where a minute of downtime is fine).

### Rolling update (the Kubernetes default)

Replace pods a few at a time. For a short period **both versions serve traffic**, so the new version must be compatible with the old one: same API contract, same database schema, same message formats. Cheap (a few extra pods) and automatic, but rollback means rolling all the way back, and a subtle bug reaches everyone by the end.

### Blue-green

Run two full environments. **Blue** serves all traffic; you deploy **green** alongside, test it privately, then switch the router (load balancer target group, Service selector or DNS) in one step. Rollback is switching back, which takes seconds. The cost is **double capacity** during the switch, and the database is shared by both, so the schema must still suit both versions.

### Canary

Send a small slice of real traffic (1% → 5% → 25% → 100%) to the new version and compare it to the old. The important part is **automated analysis**: at each step a controller (Argo Rollouts, Flagger, or a service mesh) checks metrics such as error rate, p99 latency and saturation against the baseline. If the canary is worse beyond a threshold, it **aborts and shifts traffic back automatically**, without waking anyone.

```
step  traffic to v2   check (5 min each)                      result
1     1%              5xx 0.10% vs baseline 0.09%; p99 +4 ms   pass
2     10%             5xx 0.11%; p99 +6 ms                     pass
3     50%             5xx 2.40% ✗ (threshold: +0.5 pp)         abort → 0% to v2
```

Blast radius at the abort: 50% of traffic for a few minutes, instead of 100% until someone notices. At 1% the canary needs enough traffic for the comparison to be statistically meaningful, which is why low-traffic services often skip straight to rolling updates.

### Shadow (dark launch, traffic mirroring)

Copy real requests to the new version **without returning its responses to users**. You compare its outputs and latency against the live version. Excellent for rewrites ("does the new pricing engine give the same answers?"). The danger: shadowed requests that **write** (send emails, charge cards, publish events) will do it twice, so the shadow must run with side effects stubbed or pointed at a sandbox.

### Feature flags: deploy ≠ release

Ship the new code **switched off**, then turn it on at runtime for internal users, then 5% of customers, then everyone. The deploy (a code change) and the release (a behaviour change) become separate decisions. Rollback of a feature is flipping a flag, which takes seconds and needs no pipeline. The cost is **flag debt**: every flag doubles the code paths to test, so remove flags once they've done their job.

### Strategies compared

| Strategy | Downtime | Extra capacity | Rollback speed | Blast radius of a bad version | Use when |
|---|---|---|---|---|---|
| **Recreate** | Yes | None | Slow (full redeploy) | 100% | Versions can't coexist; downtime acceptable |
| **Rolling** | No | A few pods (`maxSurge`) | Minutes (roll back through all pods) | Grows to 100% | Default for stateless services |
| **Blue-green** | No | 2× during switch | Seconds (switch router back) | 100% at switch, briefly | Need instant rollback, can afford double capacity |
| **Canary + analysis** | No | Small | Seconds (automatic abort) | The canary's share | High-traffic, high-stakes services |
| **Shadow** | No | Up to 2× | Nothing to roll back (users never saw it) | None (if side effects stubbed) | Rewrites, performance validation |
| **Feature flags** | No | None | Seconds (flip the flag) | The flagged cohort | Decoupling release from deploy, gradual exposure, kill switches |

These combine. A common mature setup is **rolling or canary deploys + feature flags for risky behaviour + automated rollback on failed analysis**.

## Rollbacks: roll back or fix forward?

| Option | How | Good when | Watch out for |
|---|---|---|---|
| **Image rollback** | `helm rollback api 41`, `kubectl rollout undo`, or re-run the previous pipeline's deploy job | The bad change is in code only, and the old version is compatible with the current schema and data | Data written by the new version that the old version can't read |
| **Flag off** | Turn the feature flag off | The risky behaviour was flagged | Only covers flagged code |
| **Fix forward** | Ship a small fix through the normal pipeline | The fix is obvious, and rollback is unsafe (schema already changed) | Pipeline time (30+ min) while users are affected |

### Why database migrations make rollback hard

The image is immutable and versioned; **the database is neither**. It holds one current schema and live data. If release N+1 runs `ALTER TABLE users DROP COLUMN name`, rolling the image back to N gives you code that queries a column that no longer exists. "Down" migrations rarely save you: a down migration can re-create the column but not the data that was in it, and any rows written in the meantime were written in the new shape.

The fix is not better rollback scripts. It is **never making a schema change that the previous version of the code can't live with**.

## Database migrations, safely

### The rule: every migration must be compatible with the code before and after it

During a rolling deploy, old and new pods run **at the same time** against **one** database. So:

- Migration runs, then old code still runs for a while → the migration must not break old code.
- New code may be rolled back to old code → old code must still work on the migrated schema.

### Expand–contract (parallel change)

Split any breaking change into backward-compatible steps, each its own release. Worked example: rename `users.name` to `users.full_name` on a table with 40 million rows.

```
release   schema                       code writes          code reads            safe to roll back to previous?
N         name                         name                 name                  —
N+1       name, full_name (nullable)   name AND full_name   name                  yes (old code ignores full_name)
  job     backfill full_name in batches of 5,000 rows, throttled
N+2       name, full_name              name AND full_name   full_name             yes (name is still written)
N+3       name, full_name              full_name            full_name             yes (name still exists)
N+4       full_name  (DROP name)       full_name            full_name             yes, back to N+3
```

1. **Expand:** add the new column, nullable, no default that requires a rewrite. Old code ignores it.
2. **Dual write:** new code writes both columns. Reads still use the old one.
3. **Backfill:** a separate job copies `name` into `full_name` in small batches (e.g. `UPDATE … WHERE id BETWEEN x AND x+5000`), pausing between batches to avoid long locks and replication lag. A single 40-million-row `UPDATE` would hold row locks for minutes and bloat the table.
4. **Switch reads** to the new column once the backfill is verified.
5. **Stop writing** the old column.
6. **Contract:** drop the old column, only after the previous release no longer needs it.

That's five deploys for one rename. It feels slow, but at no point can a deploy or a rollback break production. The same pattern works for splitting a table, changing a type, or moving data to another service.

### Where to run migrations

| Option | How | Pros | Cons |
|---|---|---|---|
| **Pipeline job before deploy** | A `migrate` job runs once, then `helm upgrade` | Runs exactly once; failure stops the deploy; logs in the pipeline | Pipeline needs DB network access and credentials |
| **Kubernetes Job / Helm pre-upgrade hook** | Helm runs a Job from the same image before rolling pods | Uses the same image and in-cluster credentials | A failed hook needs care; hook logs are easy to lose |
| **On app start** | Each pod runs `migrate` at boot | Simple | 10 pods race to migrate at once (needs a lock); slow startup trips probes; a failed migration is a crash loop |

Prefer a **single, explicit migration step** (pipeline job or pre-upgrade Job), with the migration tool's own lock as a safety net.

### Long locks: the migrations that take production down

Most outages caused by migrations aren't wrong SQL; they're **locks**. Examples in PostgreSQL:

| Operation | Problem | Safer approach |
|---|---|---|
| `CREATE INDEX` | Blocks writes to the table for the whole build | `CREATE INDEX CONCURRENTLY`: builds without blocking writes, takes longer, can't run inside a transaction, and leaves an `INVALID` index to drop and retry if it fails |
| `ADD COLUMN … NOT NULL` with a volatile default | Rewrites the whole table under an exclusive lock | Add nullable (or with a constant default, which is instant since PostgreSQL 11), backfill, then enforce |
| `SET NOT NULL` on a big table | Scans the table under an exclusive lock | Add `CHECK (col IS NOT NULL) NOT VALID`, then `VALIDATE CONSTRAINT` (doesn't block writes) |
| Any `ALTER TABLE` behind a long query | The ALTER waits for its lock, and **every query queues behind the ALTER** | Set `lock_timeout` (e.g. 3 s) and retry, so the migration fails fast instead of stalling traffic |

See [Transactions](/fundamentals/transactions-and-acid) and [Concurrency control](/fundamentals/concurrency-control) for how locks work.

## Environment parity

Staging is only useful if it behaves like production. Keep these the same: **the image**, the database engine and major version, the Helm chart, the Kubernetes version, and the way secrets and config are injected. Things that legitimately differ: size (replicas, instance types), data (synthetic or anonymised, never raw customer data), and external integrations (sandbox payment providers).

The classic parity failures: staging on SQLite and production on Postgres; tests against a mocked queue; a migration tested on 1,000 rows that locks for ten minutes on 40 million. Integration tests with real dependencies as containers (GitLab `services:`) and a staging database of realistic size catch most of them.

## Push-based deploys vs GitOps (pull)

| | Pipeline push | GitOps pull (Argo CD, Flux) |
|---|---|---|
| How | A pipeline job runs `helm upgrade` / `kubectl apply` against the cluster | A controller **inside** the cluster watches a Git repo of manifests and applies whatever is committed |
| Deploy action | Run a job | Commit (or let CI commit) the new image tag to the config repo |
| Credentials | CI holds credentials to the cluster | Cluster reads from Git and the registry; CI never touches the cluster |
| Drift | A manual `kubectl edit` stays until the next deploy | Controller detects drift and reverts it (or alerts) |
| Audit and rollback | Pipeline logs; `helm rollback` | Git history *is* the deploy history; rollback is `git revert` |
| Many clusters | One job per cluster | Each cluster pulls its own config |
| Costs | Simple, one tool | Another system to run; two repos (app and config); "why hasn't it synced?" debugging |

Both end the same way: Kubernetes compares desired state with actual state and reconciles. GitOps applies the same reconcile idea one level up, with Git as the desired state for the whole cluster.

## When you reach for what

- **Any stateless service:** rolling update with readiness probes, `maxUnavailable: 0`, graceful shutdown. That's the floor.
- **A change that's risky in behaviour, not in deployment:** a feature flag.
- **High traffic and real money at stake:** canary with automated metric analysis.
- **Rewriting a component and need proof it's equivalent:** shadow traffic with side effects stubbed.
- **Need instant rollback and can afford it:** blue-green.
- **Any schema change that removes or renames:** expand–contract across several releases.
- **Many clusters, or strict audit requirements:** GitOps.
- **Don't** reach for canaries on a service with ten requests a minute. The metrics won't tell you anything.

## Failure modes in production

| Failure | What happens | Prevention |
|---|---|---|
| Migration takes a long lock | All queries on the table queue; the API times out everywhere | `CONCURRENTLY`, `lock_timeout`, batched backfills, test on production-sized data |
| Contract step too early | Rolled-back pods query a dropped column and crash | Drop only after the previous release is gone for good |
| No readiness probe | Pods get traffic before they've connected to the DB; errors spike on every deploy | Readiness checks the app can actually serve |
| Liveness probe checks the DB | A DB blip restarts every pod at once | Liveness checks the process only |
| Instant exit on SIGTERM | A burst of 502s on every deploy | `preStop` sleep, drain in-flight requests |
| Different build per environment | Staging passed, production differs | Build once, promote the SHA-tagged image |
| Pipeline green, rollout failed | Job ended before the rollout; nobody noticed | `helm upgrade --wait --atomic`, `kubectl rollout status` |
| Shadow traffic with side effects | Customers get duplicate emails or charges | Stub or sandbox every write in the shadow |
| Stale feature flags | Untested combinations, dead code | Owner and expiry date on every flag |

## Common misconceptions

| Myth | Reality |
|---|---|
| "Clicking deploy pushes code to the servers." | The image was pushed to the registry earlier. Deploy changes the desired image tag; nodes pull it. |
| "Rollback undoes the release." | It returns the code, not the data or the schema. Only backward-compatible migrations make rollback safe. |
| "Zero-downtime just means rolling updates." | It also needs readiness probes, graceful shutdown, enough replicas and compatible migrations. |
| "Blue-green gives you two of everything." | Usually the database is shared, so the schema must still suit both colours. |
| "Canary means 'deploy to one pod and watch Grafana'." | A real canary compares metrics against the baseline and rolls back automatically. |
| "We rebuild for prod with prod settings." | Then you ship something you never tested. Build once; vary only config. |
| "Down migrations are our rollback plan." | They can't restore dropped data or undo rows written in the new shape. |
| "GitOps replaces CI." | CI still builds and tests the image. GitOps only changes how the deploy is applied. |

## Where it's used

- **Rolling updates:** the default for almost every stateless service on Kubernetes, ECS and similar platforms.
- **Canary with automated analysis:** large consumer services and payment systems, where 1% of traffic is enough signal in minutes.
- **Blue-green:** systems with strict rollback-time targets, and environments built on load balancer target groups.
- **Shadow traffic:** search ranking, pricing and recommendation rewrites, where outputs can be compared.
- **Feature flags:** nearly every product team shipping daily; also kill switches for expensive features during incidents.
- **Expand–contract:** any team deploying several times a day against a relational database.

## Interview questions

### Q: Walk me through what happens between merging an MR and the code serving production traffic.
The main pipeline reruns the checks on the merged commit, builds one image tagged with the commit SHA, and pushes it to the registry. A deploy job runs `helm upgrade` with that tag against staging; the Deployment gets a new ReplicaSet, nodes pull the image, and each new pod joins the Service only when its readiness probe passes, while old pods drain on SIGTERM. After staging checks, a manual protected job promotes the same image to production with production values.

### Q: Why build once and promote, from first principles?
A test only proves something about the exact artefact it ran against. Rebuilding for each environment produces a new artefact with possibly different dependencies, so staging's results no longer apply to production. Building once makes "what we tested" and "what we shipped" the same bytes, and the SHA tag makes it traceable and easy to roll back.

### Q: How do you deploy with zero downtime?
Rolling or canary updates with readiness probes, enough replicas, `maxUnavailable: 0`, graceful shutdown on SIGTERM with a short preStop delay, and backward-compatible database migrations. Traffic only reaches pods that report ready, and old pods finish in-flight requests before exiting.

### Q: Canary vs blue-green: how do you choose?
Blue-green gives instant rollback but exposes everyone at the switch and needs double capacity. Canary exposes a small share first and, with automated analysis, rolls back before most users see the problem, but needs enough traffic to make the metrics meaningful. High-traffic, high-risk services favour canaries; low-traffic services with strict rollback needs favour blue-green.

### Q: How would you rename a column on a 40-million-row table with no downtime?
Expand–contract: add the new nullable column, deploy code that writes both, backfill in throttled batches, switch reads to the new column, stop writing the old one, and only then drop it. Each step is a separate release that the previous release can coexist with, so a rollback at any point is safe.

### Q: Why can't you just roll back if a deploy goes wrong?
You can roll back the image, but not the database. If the new release changed the schema destructively or wrote data in a new shape, the old code may fail against it. That's why migrations must be backward compatible, and why some incidents are better fixed forward.

### Q: Where should migrations run: in the pipeline or at app start?
A single explicit step, either a pipeline job or a Helm pre-upgrade Job, so it runs exactly once and a failure stops the deploy. Running at app start makes every pod race to migrate, slows startup past the probes, and turns a failed migration into a crash loop.

### Q: Pipeline push or GitOps?
Push is simpler and fine for a few clusters. GitOps keeps cluster credentials out of CI, reverts drift automatically and makes Git the audit log, which pays off with many clusters or strict compliance. CI still builds and tests either way.

## Interview soundbites

- "We build the image once, tag it with the commit SHA, and promote that exact image from staging to production. Only config differs."
- "The pipeline pushes to the registry; the cluster pulls from it. Readiness probes gate traffic, so a bad version stalls instead of taking us down."
- "Deploy isn't release. Risky behaviour ships behind a flag, so rolling it back is a flag flip, not a pipeline."
- "The image rolls back; the database doesn't. So every migration is expand–contract and compatible with the previous release."
- "For high-stakes services I'd use a canary with automated analysis, so a bad version is rolled back by a machine at 5% of traffic, not by a human at 100%."

## Further reading

- Jez Humble & David Farley, *Continuous Delivery* — the deployment pipeline and build-once promotion.
- Nicole Forsgren, Jez Humble & Gene Kim, *Accelerate* — the DORA metrics: deploy frequency, lead time, change failure rate, time to restore.
- Pramod Sadalage & Scott Ambler, *Refactoring Databases* — evolutionary schema change and transition periods.
- Betsy Beyer et al., *Site Reliability Engineering* (Google) — release engineering and canarying.
- Adam Wiggins, *The Twelve-Factor App* — config in the environment, build/release/run separation.
- Related: [CI/CD with GitLab](/fundamentals/ci-cd-gitlab), [Kubernetes](/fundamentals/kubernetes-essentials), [Docker](/fundamentals/docker-and-containers), [Terraform](/fundamentals/terraform-and-iac), [Reliability & observability](/fundamentals/reliability-and-observability), [Evolution & migration patterns](/fundamentals/evolution-and-migration-patterns).
