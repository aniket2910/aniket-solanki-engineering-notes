---
title: Terraform & Infrastructure as Code
summary: Why infrastructure is declared in code, how Terraform builds a dependency graph and plans changes, why state exists and how remote state and locking protect it, modules and environments, Terraform vs CloudFormation vs CDK vs Pulumi vs Crossplane, and where Terraform stops and Helm starts.
category: Running It
order: 93
---

## The problem before Infrastructure as Code

Cloud consoles made infrastructure easy to create: click "Launch instance", tick a few boxes, done. That ease caused three problems that grow with every month a system lives:

| Problem | What it looks like |
|---|---|
| **Click-ops** | Production was built by hand in the console. Nobody can say exactly which settings were chosen, or why. Rebuilding it after a disaster means guessing |
| **Snowflake environments** | Staging was built by a different person on a different day. It has a different subnet layout, a different database parameter group, a missing IAM permission. "It worked in staging" means little |
| **Drift** | Someone opened a security group port "temporarily" during an incident. It's still open a year later. The real infrastructure no longer matches anyone's idea of it |
| **No review, no history** | A one-click change can delete a database. There's no merge request, no approval, no record of who did it beyond an audit log nobody reads |

Configuration management tools (CFEngine, Puppet, Chef, Ansible) had already brought code to *servers*: installing packages and editing files. When infrastructure itself became an API call (AWS from 2006), the same idea applied one level down: describe the networks, databases and permissions in files, and let a tool make reality match. AWS CloudFormation arrived in 2011; HashiCorp released **Terraform** in 2014, aiming at one tool for every provider.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Infrastructure as Code (IaC)** | Infrastructure defined in version-controlled files and created by a tool from those files | Not "a script that calls the AWS CLI" (that's automation, but not declarative or idempotent) |
| **Declarative** | You describe the end state ("3 subnets, one RDS instance of this size"); the tool works out the steps | Not imperative ("create subnet, then create instance") |
| **Idempotent** | Applying the same code twice changes nothing the second time | Not guaranteed by scripts, which usually create duplicates on the second run |
| **Provider** | A plugin that maps Terraform resources to one API (AWS, Kubernetes, GitLab, Datadog) | Not part of Terraform core |
| **Resource** | One managed object (`aws_db_instance`, `aws_iam_role`) | Not a data source, which only *reads* existing things |
| **State** | Terraform's record mapping each resource in code to the real object's ID and last-known attributes | Not the source of truth for what you *want* (that's the code) |
| **Drift** | Real infrastructure differs from what the code and state say | Not a code change; it's a change made outside Terraform |

### Declarative vs imperative

| | Declarative | Imperative |
|---|---|---|
| You write | What should exist | Steps to run |
| Second run | No-op if nothing changed | Repeats the steps (often fails or duplicates) |
| Removing something | Delete it from the code; the tool destroys it | Write a separate teardown script |
| Examples | Terraform, CloudFormation, Kubernetes manifests, Crossplane | Shell scripts, AWS CLI, many Ansible playbooks |
| Trade-off | Tool must understand dependencies and diff state; less control over order | Full control, but you own correctness of every step |

Pulumi and CDK let you *write* in an imperative language (loops, functions), but the result is still a declarative desired state that an engine diffs against reality.

## How Terraform works, step by step

```
  *.tf files (desired)          state (last known)            cloud APIs (actual)
        │                              │                             │
        └──────────┬───────────────────┘                             │
                   ▼                                                 │
   1. init:   download providers, configure backend                  │
   2. graph:  build dependency graph from references                 │
   3. refresh: read real objects for everything in state ◀───────────┘
   4. plan:   diff desired vs refreshed → create / update / replace / destroy
   5. apply:  walk the graph in order (parallel where possible) ─────▶ API calls
   6. write new state (IDs, attributes)
```

### The dependency graph

You rarely state order explicitly. When one resource refers to another's attribute, Terraform knows it must come later:

```hcl
resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
}

resource "aws_subnet" "private_a" {
  vpc_id     = aws_vpc.main.id          # reference → edge in the graph
  cidr_block = "10.0.1.0/24"
}

resource "aws_db_subnet_group" "db" {
  subnet_ids = [aws_subnet.private_a.id, aws_subnet.private_b.id]
}

resource "aws_db_instance" "orders" {
  engine               = "postgres"
  instance_class       = var.env == "prod" ? "db.r6g.large" : "db.t4g.medium"
  db_subnet_group_name = aws_db_subnet_group.db.name
  deletion_protection  = true
  lifecycle { prevent_destroy = true }
}
```

```
aws_vpc.main ─▶ aws_subnet.private_a ─┐
             └▶ aws_subnet.private_b ─┴▶ aws_db_subnet_group.db ─▶ aws_db_instance.orders
```

Terraform creates the VPC, then both subnets **in parallel**, then the subnet group, then the database. Destroy walks the same graph backwards. `depends_on` exists for the rare hidden dependency that no attribute reference expresses.

### A worked plan

Someone changes the RDS instance class from `db.t4g.medium` to `db.r6g.large` and adds a tag to a bucket:

```
Terraform will perform the following actions:

  # aws_db_instance.orders will be updated in-place
  ~ instance_class = "db.t4g.medium" -> "db.r6g.large"

  # aws_s3_bucket.uploads will be updated in-place
  ~ tags = { + "team" = "orders" }

Plan: 0 to add, 2 to change, 0 to destroy.
```

The words to read carefully in any plan are **`must be replaced`** (shown as `-/+`): Terraform will destroy the object and create a new one, because the changed attribute can't be modified in place. For a database, that means a new, empty database. Changing an RDS instance's identifier, or some encryption settings, triggers this. A reviewer who skims "2 to change" and misses "1 to destroy" is how data gets lost.

`plan` changes nothing. `apply` executes the plan; in a pipeline, save it with `terraform plan -out=tfplan` and apply **exactly that file**, so what was reviewed is what runs.

## State: why it exists and how to protect it

Why can't Terraform just look at the cloud? Because:

1. **Mapping.** Code says `aws_db_instance.orders`. AWS knows `db-7HX3…`. Something must record that this code block *is* that database. Many resources have no name Terraform could search by.
2. **Deletions.** If you delete a block from code, Terraform has to know a real object used to belong to it, so it can destroy it. Without state, removed code would leave orphans.
3. **Performance and dependencies.** State caches attributes and dependency order, so planning a large estate doesn't need thousands of lookups to decide ordering.

### Remote state with locking

A `terraform.tfstate` file on a laptop breaks the moment two people work on the same infrastructure: each has a different idea of what exists, and two simultaneous applies can create duplicates or corrupt the state.

```hcl
terraform {
  backend "s3" {
    bucket         = "acme-terraform-state"
    key            = "prod/network/terraform.tfstate"
    region         = "eu-west-1"
    encrypt        = true
    dynamodb_table = "terraform-locks"   # lock table; newer versions can lock in S3 itself (use_lockfile)
  }
}
```

| Piece | Job |
|---|---|
| **S3 bucket** (versioned, encrypted, access restricted) | Shared state everyone and the pipeline read; versioning lets you recover a previous state |
| **Lock** (DynamoDB table, or an S3 lock file in recent Terraform) | Only one plan/apply holds the lock at a time; the second waits or fails with "state locked" |
| **Terraform Cloud / GitLab-managed state** | Hosted alternatives that provide storage, locking and history together |

### Drift detection and import

- **Detect drift:** `terraform plan -refresh-only` shows what changed outside Terraform. Run it on a schedule in CI and alert on a non-empty result.
- **Resolve drift:** either `apply` to put reality back to the code, or update the code to accept the change. Never leave both disagreeing.
- **Adopt existing resources:** `terraform import` (or an `import` block in recent versions) attaches a hand-built resource to a code block, so click-ops infrastructure can be brought under management one piece at a time.
- **Refactor without destroying:** `moved` blocks (or `terraform state mv`) tell Terraform a resource was renamed in code, not deleted and re-created.

## Modules and environments

A **module** is a reusable folder of Terraform with inputs (variables) and outputs: "a standard Postgres database with backups, encryption and alarms". Teams consume it with a few lines instead of copying 200.

How to separate staging from production:

| Approach | How | Pros | Cons |
|---|---|---|---|
| **Directory per environment** | `envs/staging/`, `envs/prod/`, each calling shared modules with its own backend and variables | Fully separate state, credentials and blast radius; differences are explicit | Some repetition; changes must be applied to each directory |
| **Workspaces** | One configuration, several named states (`terraform workspace select prod`) | No repetition | Same code and backend for all; easy to apply to the wrong workspace; poor fit when prod needs different credentials or approvals |
| **Separate accounts + directories** | Each environment in its own cloud account | Strongest isolation: a staging mistake can't touch production | More accounts to manage |

Most teams use **separate accounts with a directory per environment**, and also split state by layer (network, cluster, data, per-service extras) so one apply can't touch everything.

## Where it sits: Terraform vs Helm

IaC builds the **platform**; the application pipeline deploys **onto** it. They change at very different rates and are often owned by different teams.

```
 layer                     tool                    changes
 ───────────────────────   ─────────────────────   ─────────────────
 accounts, IAM, VPC,       Terraform               weeks (infra team MRs)
 subnets, EKS cluster,
 node groups, RDS, S3,
 ElastiCache, KMS
            │ outputs: cluster endpoint, DB host, role ARNs
            ▼
 namespaces, ingress       Terraform or Helm       occasionally
 controller, cert-manager,
 external-secrets
            ▼
 app Deployments,          Helm / Argo CD           every merge to main (app pipeline)
 Services, Ingress, HPA
```

A useful boundary: **if it changes with every release, it belongs to the app pipeline; if it outlives releases, it belongs to IaC.** Terraform can manage Kubernetes objects through its Kubernetes and Helm providers, but deploying every app release through Terraform makes the infra state a bottleneck for application teams.

## When you reach for it

- **More than one environment, or more than one person changing infrastructure:** IaC, with remote state.
- **A resource you'd be unable to recreate exactly after deleting it:** it should be in code.
- **Several teams needing the same building block:** a module.
- **Need guardrails ("no public buckets", "all databases encrypted"):** policy as code on the plan.
- **Not** worth it for a throwaway experiment you'll delete tomorrow, though even then it's often faster to `destroy` than to click around cleaning up.

## Terraform vs the alternatives

| Tool | Language | State | Clouds | Pros | Cons | Use when |
|---|---|---|---|---|---|---|
| **Terraform / OpenTofu** | HCL (declarative) | Your state file (remote backend) | Any, thousands of providers | Huge ecosystem; one tool for AWS, DNS, monitoring, GitLab; readable plans | You manage state; HCL is limited for complex logic; licence change in 2023 led to the OpenTofu fork | Default for multi-provider or multi-cloud estates |
| **CloudFormation** | YAML/JSON | Managed by AWS | AWS only | No state to manage; automatic rollback of failed stacks; deep AWS integration | AWS only; verbose; new AWS features sometimes arrive late | AWS-only shops wanting a managed service |
| **AWS CDK** | TypeScript, Python, etc. → synthesises CloudFormation | CloudFormation | AWS only | Real language, loops, types; high-level constructs | Still CloudFormation underneath, with its limits; synthesised templates are hard to read | AWS-only teams who'd rather write TypeScript than YAML |
| **Pulumi** | TypeScript, Python, Go, etc. | Pulumi service or self-managed backend | Any | Real languages, testing with normal test tools | Smaller community; more freedom means more ways to write unclear infra | Teams that strongly prefer general-purpose languages |
| **Crossplane** | Kubernetes YAML (CRDs) | Kubernetes (etcd) | Any | Continuous reconciliation like any controller; self-service via Kubernetes APIs; fits GitOps | Needs a Kubernetes control plane; debugging through CRDs is harder | Platform teams offering cloud resources as Kubernetes APIs |
| **Ansible** | YAML tasks (mostly procedural) | None | Any | Great for configuring servers | Not a good fit for managing cloud resource lifecycle | Configuring VMs, not provisioning platforms |

Note the difference in reconciliation: Terraform and CloudFormation reconcile **when you run them**; Crossplane (like Kubernetes) reconciles **continuously**, so drift is corrected without anyone running a plan.

## Terraform in a pipeline, with policy as code

```
MR opened ─▶ fmt -check ─▶ validate ─▶ tflint / Checkov ─▶ plan -out=tfplan
                                                              │
                                       plan posted to the MR ◀┘  + policy check on plan JSON (OPA/Conftest, Sentinel)
reviewers read the plan (especially "destroy" and "must be replaced")
merge ─▶ main pipeline: plan again ─▶ manual, protected apply of that exact plan
```

- **Plan review in the MR** is the most valuable control. Reviewers approve the *effect* (the plan), not just the code.
- **Policy as code** evaluates the plan against rules before apply: "no security group open to 0.0.0.0/0 on port 22", "every RDS instance encrypted and multi-AZ in prod", "no destroy of resources tagged `critical`". Tools: **OPA** with Conftest (open source, on `terraform show -json` output) and **Sentinel** (HashiCorp's, in Terraform Cloud/Enterprise).
- **Credentials:** only the pipeline can apply, through a role it assumes with OIDC. Humans get read-only access to production.

## Failure modes in production

| Failure | What happens | Prevention |
|---|---|---|
| **Accidental destroy** | A rename in code looks like "delete old, create new"; a database is replaced with an empty one | Read plans for destroy/replace; `prevent_destroy`; `deletion_protection` on the resource itself; `moved` blocks for renames; policy that blocks destroys of critical resources |
| **`prevent_destroy` removed with the resource** | Deleting the whole block also deletes the guard | Cloud-side protection too (RDS deletion protection, S3 versioning and object lock, backups) |
| **State corruption or loss** | Terraform no longer knows what it manages; next apply tries to recreate everything | Remote, versioned, encrypted backend; locking; never hand-edit state, use `state mv/rm` |
| **Concurrent applies** | Two applies race and corrupt state or duplicate resources | State locking; a single pipeline that applies |
| **Secrets in state** | State stores attributes in plain text, including generated DB passwords | Restrict and encrypt the state bucket; generate secrets in a secrets manager; newer versions offer ephemeral values that never reach state; `sensitive = true` only hides values from output |
| **Huge single state** | Every plan takes ten minutes and any apply can touch anything | Split state by layer and environment |
| **Drift left unresolved** | Next apply silently reverts an emergency fix, or plans become noisy and people stop reading them | Scheduled drift detection; emergency changes followed by a code change |
| **Provider upgrade changes behaviour** | A new provider version plans unexpected replacements | Pin provider versions in a lock file; upgrade deliberately in its own MR |

## Common misconceptions

| Myth | Reality |
|---|---|
| "The state file is just a cache; we can lose it." | It's the only record of which real objects Terraform owns. Losing it means re-importing everything by hand. |
| "`plan` is just a preview, so it's safe to skip review." | The plan is the change. Most IaC incidents are visible in a plan nobody read. |
| "`sensitive = true` keeps secrets out of state." | It only hides them from CLI output. They're still in the state file. |
| "Terraform keeps infrastructure in sync." | It only reconciles when someone runs it. Drift persists until the next plan. |
| "Workspaces are how you separate prod from staging." | They share code and backend. Separate directories and accounts isolate far better. |
| "`prevent_destroy` makes a resource undeletable." | Only while that block is in the code. Add cloud-side protection too. |
| "Terraform should deploy our apps too." | It can, but per-release deploys belong to the app pipeline (Helm, Argo CD). Terraform builds the platform. |

## Where it's used

- **Network and cluster foundations:** VPCs, subnets, transit gateways, EKS clusters and node groups.
- **Data stores:** RDS, ElastiCache, S3 buckets with lifecycle and encryption policies.
- **Identity:** IAM roles for pods (IRSA), CI OIDC roles, cross-account access.
- **Beyond the cloud:** DNS records, CDN configuration, monitoring dashboards and alerts, GitLab projects and settings, all through providers.
- **Platform self-service:** internal modules ("give me a standard Postgres") consumed by product teams.

## Interview questions

### Q: Why does Terraform need a state file, from first principles?
Code names resources by address (`aws_db_instance.orders`) while the cloud names them by generated IDs, and many have no searchable name. State is the mapping between the two, and it's how Terraform knows a resource you deleted from code used to exist and must be destroyed. Without it, Terraform couldn't tell "already exists" from "needs creating", or clean up removed resources.

### Q: Walk me through what happens when you run `terraform apply` after changing an RDS instance class.
Terraform loads the configuration, acquires the state lock, refreshes the current attributes of every resource in state, and builds the dependency graph. It diffs desired against actual and finds one in-place update to `instance_class`. After approval it calls the RDS API to modify the instance, waits for it to finish, writes the new attributes to state, and releases the lock.

### Q: Why is remote state with locking important?
State is shared knowledge of what exists. With local copies, two engineers can plan from different views and apply conflicting changes, or two applies can run at once and corrupt state. A remote backend gives one shared, versioned copy, and the lock serialises plans and applies.

### Q: How do you stop Terraform destroying a production database by accident?
Review plans in the MR with attention to destroy and replace; use `prevent_destroy` in code and `deletion_protection` on the instance itself; use `moved` blocks for refactors; add a policy check that rejects destroying critical resources; and keep backups and snapshots, because every one of those guards can be removed by a determined MR.

### Q: Declarative vs imperative?
Declarative tools take the end state and work out the steps, so re-running is a no-op and removal is deleting code. Imperative tools run the steps you wrote, so you own ordering, idempotency and teardown. Terraform, CloudFormation and Kubernetes manifests are declarative; shell scripts and most Ansible playbooks are imperative.

### Q: Where would Terraform stop and Helm start?
Terraform provisions what outlives releases: accounts, VPC, EKS and node groups, RDS, buckets, IAM. Helm or Argo CD deploys workloads onto the cluster on every merge to main. Terraform's outputs (cluster endpoint, database host, role ARNs) become inputs to the app's configuration.

### Q: Someone changed a security group by hand during an incident. What now?
Run `terraform plan -refresh-only` to see the drift. Decide whether the change was right: if so, put it into code through an MR so the next apply doesn't revert it; if not, apply to restore the coded state. Scheduled drift detection would have flagged it.

### Q: Terraform or CloudFormation/CDK?
CloudFormation and CDK suit AWS-only teams who want AWS to manage state and roll back failed stacks. Terraform suits estates that span several providers (AWS plus DNS, monitoring, GitLab) and teams that want one tool and readable plans, at the cost of managing state themselves.

## Interview soundbites

- "Infrastructure is code: reviewed in MRs as a plan, applied by the pipeline, reproducible across environments."
- "State is how Terraform knows what it owns, so it lives in a versioned, encrypted, locked remote backend."
- "Reviewers approve the plan, not just the HCL. A 'must be replaced' on a database is the line that matters."
- "Terraform builds the platform; the app pipeline deploys onto it. If it changes every release, it's not Terraform's job."
- "Separate accounts and state per environment and per layer, so one bad apply has a small blast radius."

## Further reading

- Yevgeniy Brikman, *Terraform: Up & Running*.
- Kief Morris, *Infrastructure as Code* (O'Reilly).
- HashiCorp documentation: state, backends, `import` and `moved` blocks, the `lifecycle` meta-argument.
- Open Policy Agent documentation: Conftest and policy for Terraform plans.
- Related: [Kubernetes](/fundamentals/kubernetes-essentials), [AWS core services](/fundamentals/aws-core-services), [CI/CD with GitLab](/fundamentals/ci-cd-gitlab), [From commit to production](/fundamentals/from-commit-to-production).
