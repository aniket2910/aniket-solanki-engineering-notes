---
title: CI/CD with GitLab — Pipelines, Runners, Branches & Merging
summary: Why continuous integration exists, how a GitLab pipeline actually executes (stages, jobs, runners, executors, artifacts vs cache, needs, rules), the test pyramid, shift-left security, branching strategies, merge request practice, fast pipelines, flaky tests and secrets in CI.
category: Running It
order: 92
---

## The problem before continuous integration

In the 1990s a typical team worked like this: each developer (or sub-team) took a copy of the code, worked on it alone for weeks or months, and then everyone tried to combine their work just before a release. That last step was called **integration**, and it was famously painful.

- Two people had changed the same function in different ways. Neither knew.
- Code compiled on each machine but not together, because an interface had changed underneath someone.
- Nobody could say whether the combined system worked until it was combined, so bugs were found weeks after they were written, when nobody remembered why the code looked like that.

Teams called this **integration hell**. The pain grew with the time between integrations: the longer branches lived apart, the more they diverged, and the cost grew faster than linearly.

The counter-intuitive fix came out of **Extreme Programming** (Kent Beck and colleagues, late 1990s): if integration hurts, **do it more often**, until it is so small it stops hurting. Martin Fowler's 2000 article *Continuous Integration* (revised in 2006) described the practice that became standard:

1. Everyone merges into the mainline **at least daily**.
2. Every merge triggers an **automated build and test** on a neutral machine, not someone's laptop.
3. A broken build is fixed **immediately**; it is the team's top priority.
4. The build is fast, so feedback arrives while the change is still fresh in your head.

Tools followed (CruiseControl in 2001, then Hudson/Jenkins, Travis, GitHub Actions, GitLab CI). Then *Continuous Delivery* (Humble and Farley, 2010) extended the idea past "it builds" to "it is deployable", which is the subject of [From commit to production](/fundamentals/from-commit-to-production).

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Continuous integration (CI)** | Merging small changes into the mainline frequently, each one built and tested automatically, so the mainline always works | Not "we have a Jenkins server". Long-lived branches with a CI server are not CI |
| **Continuous delivery** | Every change that passes the pipeline is *releasable*; going to production is a business decision, often a button | Not automatic production deploys |
| **Continuous deployment** | Every change that passes the pipeline goes to production with no human step | Not reckless: it demands strong tests, canaries and fast rollback |
| **Pipeline** | All the jobs GitLab runs for one commit, MR or tag | Not one long script |
| **Stage** | An ordered group of jobs; by default a stage starts when the previous one has fully succeeded | Not a unit of execution; jobs are |
| **Job** | One unit of work: an image, a script, rules for when it runs | Not tied to one machine; any matching runner can take it |
| **Runner** | An agent process, registered with GitLab, that picks up jobs and runs them | Not GitLab itself. GitLab only schedules; runners execute |
| **Executor** | The way a runner runs a job: `docker`, `kubernetes`, `shell`, autoscaling VMs | Not the runner. One runner process can use any one executor |
| **Artifacts** | Files a job uploads to GitLab for later jobs in the same pipeline (and for people to download) | Not a cache. Artifacts are guaranteed, versioned with the pipeline |
| **Cache** | Files reused between pipelines purely to save time | Not guaranteed. A job must work when the cache is empty |

## How a GitLab pipeline actually executes

### From push to a finished job

```
git push ─▶ GitLab ──reads .gitlab-ci.yml at that commit, evaluates rules──▶ pipeline created
                                                                           jobs = "pending"
             runner (on a VM or in Kubernetes) ── polls GitLab every few seconds over HTTPS ──┐
                                                                                               │
             ◀─────────────── "here is job #812: image node:20, script, variables, token" ─────┘
             runner, Docker executor:
               1. pull image node:20 (cached on the host after the first time)
               2. start service containers (postgres:16, redis:7) on the same network
               3. fetch the repository at exactly the pipeline's commit SHA
               4. restore cache (node_modules for this lockfile hash), download needed artifacts
               5. run before_script + script inside the container; stream logs to GitLab
               6. upload artifacts, save cache, run after_script
               7. report success/failure; destroy the containers
```

Three things follow from this design:

- **Runners pull work; GitLab never connects in.** A runner inside a private network or an EKS cluster only needs outbound HTTPS, which is why companies self-host runners next to their private databases and registries.
- **Every job starts clean.** Nothing survives from the previous job unless it travels as an artifact or cache. That is why each job runs `yarn install` (fast with a cache) and why "it worked in the last job" never carries over.
- **The pipeline definition is versioned with the code.** A branch can change its own pipeline, and the pipeline for an old commit is the one that existed at that commit.

### Executors compared

| Executor | How a job runs | Good for | Watch out for |
|---|---|---|---|
| **Docker** | Fresh container from the job's `image:` on a runner host | Most teams; clean, reproducible jobs | Building images inside needs Docker-in-Docker, a mounted socket, or a daemonless builder (Kaniko, BuildKit) |
| **Kubernetes** | Each job is a pod in a cluster | Elastic capacity; runners next to cluster resources | Pod start-up time; resource requests to tune |
| **Shell** | Directly on the runner machine | Special hardware, legacy builds | Jobs leak state into each other; the machine becomes a snowflake |
| **Autoscaling VMs** | A fresh VM per job (or per few jobs) | Strong isolation, heavy builds | Slower start; cloud cost |

Mounting the host's Docker socket into a job gives that job root-equivalent control of the host. On shared runners, prefer a daemonless builder.

### Stages, `needs` and the DAG: a worked example

A typical Node service pipeline. Times are for one job each:

| Job | Takes | Really depends on |
|---|---|---|
| `install` (yarn, cached) | 1 min | — |
| `snyk` dependency scan | 2 min | install |
| `lint` (ESLint + `tsc --noEmit`) | 1 min | install |
| `build` (tsc / Webpack) | 3 min | install |
| `unit` (Jest) | 4 min | install |
| `integration` (Supertest + Postgres service) | 5 min | build |
| `e2e` (Cypress) | 8 min | build |

With **stages only**, each stage waits for the slowest job in the one before: `install` 1 → `snyk`+`lint` 2 → `build` 3 → `unit`+`integration` 5 → `e2e` 8 = **19 minutes**.

With **`needs`**, each job starts as soon as its real inputs exist. The critical path becomes `install` 1 → `build` 3 → `e2e` 8 = **12 minutes**, with Snyk, lint, unit and integration running alongside. Same work, 37% less waiting. The pipeline turns from a list into a **directed acyclic graph**.

```
           ┌─▶ snyk ─────────────────┐
install ───┼─▶ lint ─────────────────┤
           ├─▶ unit ─────────────────┤──▶ (MR can merge when all green)
           └─▶ build ──┬─▶ integration ┤
                       └─▶ e2e ────────┘
```

A failed job still fails the pipeline; `needs` changes only *when* jobs start.

### A pipeline definition

```yaml
workflow:
  rules:                                    # one pipeline per change, not branch + MR duplicates
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH

stages: [check, build, test, package, deploy]

default:
  image: node:20
  cache:
    key: { files: [yarn.lock] }            # new cache only when the lockfile changes
    paths: [node_modules/]
    policy: pull                           # most jobs only read the cache

install:
  stage: check
  script: [yarn install --frozen-lockfile]
  cache: { key: { files: [yarn.lock] }, paths: [node_modules/], policy: pull-push }

snyk:
  stage: check
  needs: [install]
  script: [npx snyk test --severity-threshold=high]   # non-zero exit on high/critical → job fails

lint:
  stage: check
  needs: [install]
  script: [yarn lint, yarn tsc --noEmit]

build:
  stage: build
  needs: [install]
  script: [yarn build]
  artifacts: { paths: [dist/], expire_in: 1 day }   # passed to later jobs

unit:
  stage: test
  needs: [install]
  parallel: 4                                       # four jobs, each a shard of the suite
  script: [yarn jest --ci --shard=$CI_NODE_INDEX/$CI_NODE_TOTAL]
  artifacts: { reports: { junit: junit.xml } }

integration:
  stage: test
  needs: [build]
  services: [postgres:16]                           # reachable at host "postgres"
  variables: { DATABASE_URL: "postgres://postgres:test@postgres:5432/test", POSTGRES_PASSWORD: test }
  script: [yarn test:integration]

image:
  stage: package
  rules: [{ if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH }]
  script:
    - docker build -t $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA .
    - docker push $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA

deploy_staging:
  stage: deploy
  environment: staging
  resource_group: staging                           # one deploy to staging at a time
  rules: [{ if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH }]
  script: [helm upgrade --install api ./chart -f values-staging.yaml --set image.tag=$CI_COMMIT_SHA --wait --atomic]

deploy_production:
  stage: deploy
  environment: production                           # a protected environment: only maintainers
  resource_group: production
  rules: [{ if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH, when: manual }]
  allow_failure: false                              # the pipeline waits for this decision
  script: [helm upgrade --install api ./chart -f values-prod.yaml --set image.tag=$CI_COMMIT_SHA --wait --atomic]
```

### Artifacts vs cache

| | Artifacts | Cache |
|---|---|---|
| Purpose | Pass a job's **output** to later jobs; keep reports | **Speed**: avoid re-downloading the same dependencies |
| Scope | One pipeline | Across pipelines (and branches, depending on key) |
| Guaranteed? | Yes. A later job that needs it gets it or fails | No. It may be missing, stale or evicted |
| Stored | Uploaded to GitLab, with an expiry | On the runner host, or a shared bucket (S3) for distributed runners |
| Example | `dist/`, `junit.xml`, coverage report | `node_modules/`, `~/.cache/Cypress` |

Rule of thumb: if a job would be **wrong** without the files, they're an artifact. If it would only be **slower**, they're a cache.

### Rules, protected branches, manual jobs and environments

- **`rules:`** decide whether a job is in a pipeline. Typical shape: checks on every MR pipeline; image build and deploys only on the default branch; release publishing only on tags.
- **Protected branches** (`main`, `release/*`): no direct push, no force push, merge only through an MR, by allowed roles, with required approvals and a passing pipeline.
- **Protected variables** are only exposed to pipelines on protected branches or tags. So a feature branch can't read production credentials, even if someone edits `.gitlab-ci.yml` on that branch to print them.
- **Manual jobs** (`when: manual`) wait for a person to press play. With `allow_failure: false` the pipeline stays blocked until they do.
- **Environments** record what was deployed where and when, link to the running app, and offer a re-deploy of an earlier job. **Protected environments** restrict who may run jobs that deploy to them, which is how "only maintainers can deploy to production" is enforced.
- **`resource_group`** serialises jobs that must not overlap, such as two deploys to the same environment.

## The test pyramid

Mike Cohn's test pyramid (in *Succeeding with Agile*, 2009) says: many fast, narrow tests at the bottom; fewer slow, broad tests at the top.

```
            ▲  e2e (Cypress)           few, minutes each, real browser + real stack
           ▲▲▲ integration (Supertest)  dozens–hundreds, seconds, real DB in a service container
         ▲▲▲▲▲▲▲ unit (Jest)            thousands, milliseconds, pure functions and modules
```

| Layer | What it proves | Why it exists | Cost |
|---|---|---|---|
| **Static checks** (lint, `tsc`) | Code is well-formed and type-consistent | Catches a whole class of bugs in seconds, before any test runs | Almost free |
| **Unit** | One function or module behaves correctly, including edge cases | Precise failure location; cheap to cover every branch | Fast, but proves nothing about wiring |
| **Integration** | Your code works with real dependencies: HTTP routing, SQL, serialisation, the ORM's real behaviour | Mocks lie. A unit test with a mocked DB can't catch a broken query or a missing migration | Seconds each; needs containers |
| **End-to-end** | A user journey works through the real UI and the real backend | The only layer that sees the system as a user does | Slow, brittle, hard to debug |

Why a pyramid and not an ice-cream cone (mostly e2e)? Because cost and flakiness rise as you go up, while precision falls. A failing unit test names the function; a failing e2e test says "checkout broke somewhere". Push each check to the **lowest layer that can catch it**, and keep e2e for the handful of journeys that make money (sign in, checkout, the core workflow).

## Shift-left security

"Shift left" means moving checks earlier in the pipeline (to the left on a timeline), where problems are cheaper to fix: a vulnerable dependency flagged on the MR costs minutes; the same one found in production costs an incident.

| Check | What it looks at | Examples | Catches |
|---|---|---|---|
| **SAST** (static analysis) | Your source code | GitLab SAST, Semgrep, CodeQL | SQL built by string concatenation, unsafe `eval`, weak crypto |
| **SCA / dependency scanning** | Your dependency tree via the lockfile | Snyk, GitLab dependency scanning, `npm audit` | Known CVEs in direct and transitive packages, licence problems |
| **Container scanning** | The built image's OS packages and layers | Trivy, Grype, Snyk Container | A vulnerable OpenSSL in the base image |
| **Secret detection** | Commits and diffs | GitLab secret detection, Gitleaks | An AWS key or token committed by mistake |
| **DAST** (dynamic) | The running app, from outside | OWASP ZAP | Missing headers, injectable endpoints |
| **IaC scanning** | Terraform, Helm, Dockerfiles | Checkov, Trivy config | Public buckets, containers running as root |

**Failing the pipeline on high severity** is what makes scanning matter. A scan that only produces a report gets ignored. A common policy: fail on high and critical findings that have a fix available; warn on the rest; allow time-boxed, reviewed exceptions (an ignore entry with an expiry and a reason). Failing on *everything* teaches people to bypass the scanner, so tune the threshold.

A committed secret is compromised the moment it is pushed, even if the next commit deletes it: Git history keeps it. **Rotate it first**, then clean up.

## Branching strategies

| Strategy | Shape | Pros | Cons | Use when |
|---|---|---|---|---|
| **Trunk-based** | Short-lived branches (hours to a day or two) merged into `main`; unfinished work hidden behind feature flags | Integration happens constantly; small MRs; matches continuous delivery | Needs good tests and feature flags; discipline about small changes | Web services and SaaS deploying daily |
| **GitFlow** (Vincent Driessen, 2010) | `develop`, `feature/*`, `release/*`, `hotfix/*`, and `main` for releases | Clear for scheduled, versioned releases; supports stabilisation periods | Long-lived branches bring back integration pain; merges in many directions | Installed software, mobile apps, products with several supported versions |
| **GitLab flow** | Feature branches into `main`, plus either environment branches (`main` → `production`) or release branches (`2-3-stable`) | Simpler than GitFlow; deploys are visible as merges | Environment branches can drift from `main` if cherry-picked | Teams wanting an explicit "what's in production" branch, or versioned releases |

Driessen himself later noted that GitFlow is a poor fit for software that is continuously delivered. For a service deployed several times a day, trunk-based development with feature flags is the default choice.

### Merge strategies

| Strategy | History | Pros | Cons |
|---|---|---|---|
| **Merge commit** | Keeps all branch commits plus a merge commit | Full history; revert a whole feature in one step | Noisy history |
| **Squash and merge** | One commit per MR | One commit = one reviewed change; trivial to revert | Loses the branch's individual commits |
| **Fast-forward / rebase** | Linear, no merge commits | Cleanest history | Branch must be rebased onto the latest `main` first |

## Merge request practice

- **Small MRs.** Review quality drops sharply with size. A 50-line MR gets real review; a 2,000-line MR gets "LGTM". Small MRs also merge faster, conflict less and are easier to revert.
- **Required approvals and CODEOWNERS.** Sensitive paths (auth, payments, the pipeline file itself, Helm values for production) need approval from their owners.
- **"Pipelines must succeed"** and **"all threads resolved"** as merge conditions.
- **Merged results pipelines.** The MR pipeline tests the result of merging your branch into the *current* target, not your branch alone. It closes the gap where your branch is green, `main` is green, but the combination is red.
- **Merge trains.** On a busy repository, several MRs may each pass against `main` and still break each other. A merge train queues them: MR 2 is tested on top of `main` + MR 1, MR 3 on top of `main` + MR 1 + MR 2. If MR 2 fails, it is removed and the ones behind it are re-tested without it. `main` stays green even at dozens of merges a day.
- **Why the main pipeline runs again after merge.** The merged commit is new code. Even with merged-results pipelines, the main pipeline is also where the image is built, pushed and deployed, using protected credentials an MR pipeline never sees.

## Making pipelines fast

Slow pipelines cause big MRs (people batch changes to avoid waiting) and context switching. A useful target is **under 10–15 minutes** for MR feedback.

| Technique | How | Typical gain |
|---|---|---|
| **Cache dependencies by lockfile hash** | `cache: key: files: [yarn.lock]`; the key changes only when dependencies do | `yarn install` from minutes to seconds |
| **`needs` DAG** | Start each job when its inputs exist | Cuts waiting between stages (19 → 12 min above) |
| **Parallel test splitting** | `parallel: N` plus Jest `--shard` or spec splitting for Cypress | Near-linear for large suites, until start-up overhead dominates |
| **Fail fast** | Cheap checks (lint, types) first; `interruptible: true` cancels outdated pipelines on a new push | Fewer wasted runner minutes |
| **Run only what changed** | `rules: changes:` in monorepos | Skips unrelated services |
| **Docker layer caching** | Copy `package.json` + lockfile and install *before* copying source | Image builds reuse the dependency layer |
| **Small base images** | `node:20-slim` or alpine, multi-stage builds | Faster pulls in CI and on cluster nodes |

### Flaky tests

A **flaky test** passes and fails on the same code. Common causes: timing (`sleep(500)` instead of waiting for a condition), shared state between tests, test order dependence, real clocks and time zones, and network calls to things outside the test.

Flakiness is corrosive: once people learn "just re-run it", they re-run real failures too. Handle it deliberately:

1. **Detect:** track per-test pass rates across pipelines (JUnit reports make this possible).
2. **Quarantine:** move a known-flaky test out of the blocking suite, with an owner and a ticket.
3. **Fix the cause:** wait for conditions instead of fixed sleeps, isolate data per test, fake the clock.
4. **Use `retry:` sparingly.** Retrying a job for infrastructure failures (runner died) is fine; retrying to hide flaky tests is not.

## Secrets in CI

| Approach | How | Risk |
|---|---|---|
| Committed in the repo | `.env` in Git | Never. Anyone with read access, forever, through history |
| **CI/CD variables, masked and protected** | Stored in GitLab; masked in job logs; protected ones only on protected branches | Still long-lived keys; anyone who can run a protected job can exfiltrate them |
| **Secrets manager at runtime** | The job fetches from Vault or AWS Secrets Manager | Better rotation and audit; still needs a credential to reach the manager |
| **OIDC federation** | GitLab issues a short-lived signed token per job (`id_tokens:`); AWS trusts GitLab as an identity provider and exchanges it for temporary role credentials | No stored cloud keys at all; credentials expire in about an hour |

With OIDC, the AWS role's trust policy can say "only tokens from this project, on the `main` branch" (by matching the token's `sub` claim), so even a malicious job on a feature branch can't assume the production deploy role. This is the modern default: **no long-lived cloud keys in CI**.

Masking is a convenience, not a security boundary: a job can still send a secret somewhere, or encode it so the mask doesn't match. The real controls are protected branches, protected environments and narrowly scoped, short-lived credentials.

## Versioning and releases

- **Semantic versioning:** `MAJOR.MINOR.PATCH`. **Conventional commits** (`feat:`, `fix:`, `feat!:`) let tools bump the version and write the changelog.
- Tag the release commit (`v2.3.1`); a tag pipeline can publish packages or mark a production release.
- Images are tagged with the **commit SHA** for traceability, optionally with the semver tag too.

## Where it sits

CI/CD is the factory beside the request path. It doesn't serve any user traffic; it decides what code is running behind every box in it:

```
developer ─▶ Git (MR) ─▶ CI pipeline ─▶ registry ─▶ CD (Helm / GitOps) ─▶ cluster ─▶ users
              review      build, test,    image:SHA     rollout            serves traffic
                          scan
```

## When you reach for what

- **Any team of more than one person:** CI on every MR, protected `main`. This is the floor.
- **Merges collide often** (green MRs, red `main`): merged-results pipelines, then merge trains.
- **MR feedback over 15 minutes:** `needs` DAG, caching, test sharding, in that order.
- **Cloud credentials in CI variables:** move to OIDC.
- **Releasing an installed product with several supported versions:** release branches (GitLab flow or GitFlow), not pure trunk-based.
- **Don't** add e2e tests for logic a unit test can cover. **Don't** fail the pipeline on every low-severity CVE; you'll teach people to bypass it.

## Failure modes in production

| Failure | What happens | Prevention |
|---|---|---|
| Green MR, red `main` | Two MRs pass alone but conflict together | Merged-results pipelines, merge trains |
| Flaky tests | People re-run until green and miss real failures | Track, quarantine, fix; no blanket retries |
| Cache treated as an artifact | Jobs pass with a warm cache and fail when it's evicted | Artifacts for outputs; caches only for speed |
| Production keys in unprotected variables | Any branch can read and leak them | Protected variables, protected environments, OIDC |
| Secret committed | Exposed in history even after deletion | Secret detection on MRs; rotate immediately |
| Scanner in warn-only mode | Reports nobody reads | Fail on high/critical with a fix available |
| Two deploys overlap | Older image deployed after a newer one | `resource_group`, deploy only the pipeline's own SHA |
| Pipeline edited on a branch to skip checks | Unreviewed pipeline changes | CODEOWNERS on `.gitlab-ci.yml`; required jobs enforced centrally |
| Docker socket mounted on shared runners | A job can take over the host | Daemonless builds (Kaniko, BuildKit); dedicated runners |

## Common misconceptions

| Myth | Reality |
|---|---|
| "We have a CI server, so we do CI." | CI is a practice: merging small changes daily. Month-long branches with a CI server are still integration hell. |
| "Continuous delivery means every commit goes to production." | That's continuous deployment. Continuous delivery means every green commit *could* go; a person decides when. |
| "Jobs in a pipeline share a machine." | Each job runs in a fresh container, possibly on a different runner. Only artifacts and caches carry over. |
| "Cache and artifacts are interchangeable." | Artifacts are guaranteed pipeline outputs; caches are best-effort speed-ups. |
| "More e2e tests means more confidence." | Past a few core journeys, e2e tests add slowness and flakiness faster than confidence. |
| "Masked variables can't leak." | Masking only hides exact matches in logs. Protection and short-lived credentials are the real controls. |
| "If the MR pipeline was green, `main` will be green." | Only if nothing else merged in between. Merged-results pipelines and merge trains close that gap. |
| "Deleting a committed secret fixes it." | It's still in Git history and any clone. Rotate it. |

## Where it's used

- **MR pipelines with required approvals:** almost every product team on GitLab or GitHub.
- **Merge trains / merge queues:** large monorepos with many merges an hour.
- **Dependency and container scanning that blocks merges:** regulated industries (payments, health) and any team handling customer data.
- **OIDC from CI to the cloud:** teams deploying to AWS, GCP or Azure without stored keys.
- **Test sharding:** suites with thousands of tests or long Cypress runs.
- **Release branches:** mobile apps, on-premise software, libraries with several supported major versions.

## Interview questions

### Q: Walk me through what happens when you push to a merge request.
GitLab reads `.gitlab-ci.yml` at that commit, evaluates the rules and creates an MR pipeline with pending jobs. Runners polling GitLab pick the jobs up; with the Docker executor each job gets a fresh container from its image, clones the commit, restores the cache, downloads artifacts it needs, runs its script and uploads its outputs. Jobs run in stage order or as soon as their `needs` finish: dependency scan, lint, build, unit, integration with a real Postgres service container, then e2e. The MR can merge only when the pipeline is green and the required approvals are in.

### Q: Why integrate continuously, from first principles?
The cost of merging grows with how far two copies of the code have diverged, and it grows faster than linearly because conflicts interact. Integrating daily keeps every merge small, and running the build and tests on every merge means a bug is found minutes after it's written, while the author still has the context. CI trades many tiny, cheap integrations for one huge, unpredictable one.

### Q: Why run the pipeline again after merging if the MR pipeline was green?
The MR was tested against the `main` of when its pipeline ran; other MRs may have landed since, so the merged commit is new code. The main pipeline also does work the MR pipeline mustn't: building and pushing the image and deploying, with protected credentials. Merged-results pipelines and merge trains shrink the first gap before merging.

### Q: Artifacts vs cache?
Artifacts are a job's outputs, uploaded to GitLab and guaranteed to later jobs in the same pipeline, such as `dist/` or a JUnit report. A cache is a best-effort speed-up shared across pipelines, such as `node_modules` keyed by the lockfile hash. If a job would be wrong without the files, they're an artifact; if it would only be slower, they're a cache.

### Q: How do you stop untested or unauthorised code reaching production?
Protected `main` (merge only through MRs with approvals and a green pipeline), images built only from `main` and tagged by SHA, a manual deploy job into a protected environment that only maintainers can run, and protected variables or OIDC role conditions so only `main` pipelines get production credentials. CODEOWNERS on the pipeline file stops someone quietly removing the checks.

### Q: Your pipeline takes 40 minutes. How do you speed it up?
Measure the critical path first. Then replace stage ordering with a `needs` DAG, cache dependencies keyed by the lockfile, split slow suites across parallel jobs, put cheap checks first and cancel outdated pipelines, and in a monorepo run only jobs whose files changed. Finally look at the test mix: slow e2e tests covering logic a unit test could check should move down the pyramid.

### Q: Trunk-based or GitFlow?
For a service deployed several times a day, trunk-based: short-lived branches, small MRs and feature flags for unfinished work keep integration continuous. GitFlow's long-lived `develop` and release branches suit scheduled, versioned releases such as mobile apps or installed products, but they reintroduce the integration pain CI was meant to remove.

### Q: How should a pipeline get AWS credentials?
Through OIDC: the job receives a short-lived signed token from GitLab, and an AWS IAM role that trusts GitLab exchanges it for temporary credentials. The role's trust policy can restrict which project and branch may assume it, so only `main` can reach production. Nothing long-lived is stored in CI, so there's nothing to leak or rotate.

## Interview soundbites

- "Every MR runs scan, lint, build, unit, integration and e2e; `main` is protected, so nothing merges red."
- "We fail the pipeline on high-severity findings with a fix available. A scanner that only writes reports is a scanner nobody reads."
- "I push each check to the lowest layer of the pyramid that can catch it, and keep e2e for the journeys that make money."
- "Artifacts are for correctness, caches are for speed. A job must still work with an empty cache."
- "CI gets cloud access through OIDC and short-lived roles scoped to `main`, so there are no long-lived keys to leak."

## Further reading

- Martin Fowler, *Continuous Integration* (article, 2000, revised 2006).
- Kent Beck, *Extreme Programming Explained* — the origin of the practice.
- Jez Humble & David Farley, *Continuous Delivery*.
- Mike Cohn, *Succeeding with Agile* — the test pyramid.
- Nicole Forsgren, Jez Humble & Gene Kim, *Accelerate* — trunk-based development and delivery performance.
- GitLab documentation: CI/CD YAML reference, runners and executors, merge trains, OpenID Connect with AWS.
- Related: [From commit to production](/fundamentals/from-commit-to-production), [Docker](/fundamentals/docker-and-containers), [Kubernetes](/fundamentals/kubernetes-essentials), [Terraform](/fundamentals/terraform-and-iac), [OAuth, OIDC & JWT](/fundamentals/oauth-oidc-jwt).
