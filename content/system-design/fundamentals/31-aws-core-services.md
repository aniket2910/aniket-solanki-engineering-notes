---
title: AWS Core Services for Application Engineers
summary: AWS organised by the system-design layer each service fills (network, compute, storage and data, messaging, security, observability), one request traced through a typical VPC, regions vs AZs and multi-AZ design, shared responsibility, the cost traps, and the classic interview comparisons.
category: Running It
order: 94
---

## The problem AWS solved

Before cloud providers, running a web service meant buying servers months ahead, racking them in a colocation facility, wiring switches and firewalls, and guessing capacity: buy too little and you fall over on launch day, too much and the hardware sits idle. Every company also re-solved the same undifferentiated problems: database backups, failover, load balancers, disk replacement.

Amazon had built internal shared infrastructure for its retail site, and in 2006 began selling pieces of it as services you rent by the hour and call through an API: **S3** (storage) and **SQS** (queues) first, then **EC2** (virtual machines). Capacity became a call you make in minutes rather than a purchase order, and over time more of the operational work (patching databases, replicating storage, running Kubernetes control planes) moved to the provider.

For an interview, you don't need all 200+ services. You need to know **which service fills which layer of a design**, the trade-offs between neighbours (SQS vs SNS vs Kinesis, RDS vs Aurora), and the networking, security and cost facts that separate someone who has run production on AWS from someone who has read the marketing page.

## Precise definitions: the physical layout

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Region** | A geographic area (e.g. `eu-west-1`, Ireland) containing several isolated AZs. Most services and all your data are regional; data doesn't leave a region unless you move it. | Not one data centre |
| **Availability Zone (AZ)** | One or more discrete data centres within a region, with independent power, cooling and networking, connected to the other AZs by low-latency private links (typically low single-digit ms). Most regions have three or more. | Not a region. An AZ failure is a normal event to design for; a region failure is a disaster. |
| **AZ name vs AZ ID** | `us-east-1a` is mapped differently per account; `use1-az1` (the AZ ID) is the same physical zone for everyone | Two accounts' `1a` are not necessarily the same place |
| **Edge location** | A point of presence used by CloudFront, Route 53 and Global Accelerator, far more numerous than regions | You can't run your EC2 instances there |
| **Managed service** | AWS runs the servers, patching, replication and failover; you configure and use it | Not "zero operations". You still own sizing, schema, access, cost and backups-restore testing. |

## AWS by system-design layer

### 1. Networking: the VPC and the front door

A **VPC** (Virtual Private Cloud) is your private network in a region, with an address range you choose (e.g. `10.0.0.0/16`). It spans all AZs in the region; each **subnet** lives in exactly one AZ.

| Component | What it does | Key detail |
|---|---|---|
| **Public subnet** | A subnet whose route table sends `0.0.0.0/0` to an **Internet Gateway** | Put only load balancers, NAT gateways and bastions here |
| **Private subnet** | No route to the Internet Gateway; nothing on the internet can initiate a connection in | App servers, pods and databases live here |
| **NAT gateway** | Lets private resources make *outbound* connections (calling a payment API, pulling images) without being reachable inbound | Sits in a public subnet, is zonal, and charges per hour *and per GB processed*. Use one per AZ. |
| **VPC endpoints** | Reach AWS services privately without the internet or NAT | **Gateway endpoints** (S3, DynamoDB) are free; **interface endpoints** (PrivateLink: Secrets Manager, ECR, SQS…) charge per hour and per GB |
| **Security group (SG)** | A stateful firewall attached to an instance, pod ENI, load balancer or database | Allow rules only; return traffic is automatically allowed; can reference another SG ("allow 5432 from the app SG") |
| **Network ACL (NACL)** | A stateless firewall on a whole subnet | Allow *and* deny rules, evaluated in number order; you must allow return (ephemeral) ports explicitly |
| **Route 53** | Managed DNS plus health checks | Routing policies: simple, weighted, latency-based, failover, geolocation. Alias records point at AWS resources such as ALBs and CloudFront. See [DNS](/fundamentals/dns). |
| **CloudFront** | CDN with hundreds of edge locations; terminates TLS near users, caches, integrates WAF and Shield | Origin Access Control keeps an S3 origin private. See [CDN & object storage](/fundamentals/cdn-and-object-storage). |
| **ALB** (Application LB) | Layer 7: HTTP/HTTPS/gRPC routing by host, path and header to target groups; TLS via ACM certificates | What the AWS Load Balancer Controller creates for a Kubernetes Ingress |
| **NLB** (Network LB) | Layer 4: TCP/UDP/TLS, very high throughput, static IP per AZ, preserves client source IP | Non-HTTP protocols, fixed IPs for partner allow-lists, extreme connection counts |
| **API Gateway** | Managed API front door: auth, throttling, usage plans; common in front of Lambda | Per-request pricing gets expensive at high steady volume. See [proxies & gateways](/fundamentals/proxies-gateways-and-ingress). |

**Security groups vs NACLs** come up often:

| | Security group | Network ACL |
|---|---|---|
| Applies to | An individual resource (its network interface) | A whole subnet |
| State | **Stateful**: allow the request, the reply is allowed | **Stateless**: request and reply are judged separately |
| Rules | Allow only | Allow and deny, ordered by number |
| Typical use | The main control: "DB accepts 5432 only from the app SG" | Coarse guard rails, blocking a known bad CIDR range |

### 2. Compute

| Service | What it is | Use when | Watch out for |
|---|---|---|---|
| **EC2** | Virtual machines in many families (general, compute-, memory-, storage-optimised; Graviton ARM) | Full control of the OS; the nodes under EKS | You patch and replace them. Pricing models: on-demand, Savings Plans / Reserved (commit for a discount), **Spot** (spare capacity at a deep discount, reclaimable with a two-minute warning) |
| **Auto Scaling group** | Keeps N instances healthy across AZs from a launch template; scales on metrics | Any fleet of EC2 instances | Scaling takes minutes; scale on a leading signal (request count, queue depth), not only CPU |
| **EKS** | Managed Kubernetes control plane | Many containerised services, portability, the Kubernetes ecosystem ([Kubernetes](/fundamentals/kubernetes-essentials)) | You still own node groups (or Karpenter), add-ons, version upgrades. The VPC CNI gives **each pod a VPC IP**, so subnets can run out of addresses. |
| **ECS** | AWS's own, simpler container orchestrator | Containers without Kubernetes' learning curve | AWS-specific |
| **Fargate** | Serverless compute for ECS or EKS pods: no nodes to manage | Teams that don't want to run nodes; bursty workloads | Higher price per vCPU; no DaemonSets on EKS Fargate |
| **Lambda** | Functions run per event; scales to zero; pay per request and duration | Spiky, event-driven, short work: S3 triggers, webhooks, queue consumers, cron ([serverless](/fundamentals/serverless)) | Cold starts; 15-minute max run time; per-region concurrency quota; thousands of concurrent functions can exhaust database connections (use RDS Proxy) |

### 3. Storage and data

**S3** is object storage: buckets of objects addressed by key over HTTPS, designed for 99.999999999% (11 nines) durability by storing data redundantly across at least three AZs (except One Zone classes).

- **Consistency:** since December 2020 S3 gives **strong read-after-write consistency** for all PUTs, overwrites, deletes and LIST operations. Older material saying "S3 is eventually consistent" is out of date.
- **Not a filesystem:** no in-place edits or appends; you replace whole objects (multipart upload for big ones). "Folders" are just key prefixes.
- **Throughput scales per prefix:** at least 3,500 writes and 5,500 reads per second per prefix, and there's no limit on the number of prefixes.
- **Presigned URLs** let clients upload and download directly to S3 with a short-lived signed URL, so large files never pass through your servers.
- **Block Public Access** on by default, **versioning** against accidental overwrite, **Object Lock** for write-once backups, **lifecycle rules** to move or expire data.

| Storage class | For | Trade-off |
|---|---|---|
| Standard | Frequently accessed data | Highest storage price, no retrieval fee |
| Intelligent-Tiering | Unknown or changing access patterns | Small monitoring fee per object; moves objects between tiers automatically |
| Standard-IA / One Zone-IA | Infrequent access, needed quickly | Cheaper storage, per-GB retrieval fee, minimum storage duration; One Zone loses data if that AZ is lost |
| Glacier Instant Retrieval | Archives read a few times a year, in milliseconds | Higher retrieval cost |
| Glacier Flexible Retrieval / Deep Archive | Compliance archives, backups | Cheapest; retrieval takes minutes to hours (Deep Archive: up to about 12 hours or more) |

**Block and file storage:**

| | EBS | EFS | S3 |
|---|---|---|---|
| Type | Block device (a disk) | Shared NFS filesystem | Object store over HTTP |
| Attached to | One instance at a time, **in one AZ** | Many instances across AZs | Anything with network access and permission |
| Use for | Database data directories, a node's root volume, Kubernetes PersistentVolumes | Shared files several instances must read and write | Files, media, backups, data lakes, static sites |
| Gotcha | A pod using an EBS volume can only be scheduled in that volume's AZ | Higher latency than EBS; cost per GB higher | No partial updates |

**Databases and caches** (see [choosing a database](/fundamentals/choosing-a-database)):

| Service | What it is | Use when | Watch out for |
|---|---|---|---|
| **RDS** | Managed Postgres, MySQL, MariaDB, SQL Server, Oracle on instances with EBS storage: backups, point-in-time recovery, patching | A standard relational database | Instance size and IOPS limits; connection limits (use PgBouncer or RDS Proxy) |
| **Aurora** | AWS's re-engineered MySQL/Postgres-compatible engine on a distributed storage layer (below) | Relational workloads needing fast failover, many replicas, auto-growing storage | Higher price; I/O charges on the standard configuration; it's compatible with, not identical to, Postgres |
| **DynamoDB** | Serverless key-value/document store: partition key (+ sort key), single-digit-millisecond reads at any scale | Known access patterns at high scale: sessions, carts, idempotency keys, user state ([NoSQL deep dive](/fundamentals/nosql-deep-dive)) | Design tables around queries up front; hot partitions; GSIs are eventually consistent; scans are expensive |
| **ElastiCache** | Managed Redis/Valkey or Memcached | Caching, sessions, rate-limit counters, leaderboards ([Redis](/fundamentals/redis), [caching](/fundamentals/caching)) | Memory sizing and eviction; it's a cache, so plan for it to be empty (MemoryDB if you need durability) |
| **OpenSearch Service** | Managed OpenSearch (the Elasticsearch fork) | Full-text search, log analytics ([search](/fundamentals/search-and-inverted-indexes)) | Shard sizing, JVM memory pressure, cost; not a primary database |

#### How Aurora's storage works, and why it fails over faster

In classic RDS, the database engine writes data pages and its write-ahead log to an EBS volume, and Multi-AZ replicates that block-level storage synchronously to a standby instance with its own copy. Aurora separates **compute** from **storage**:

```
          writer instance            reader 1      reader 2   … up to 15 readers
                │  sends only redo-log records      │  (read the same shared volume)
                ▼                                   ▼
   ┌─────── shared, distributed storage volume (auto-grows) ───────┐
   │  AZ-a: copy 1, copy 2 │ AZ-b: copy 3, copy 4 │ AZ-c: copy 5, copy 6 │
   └──────────────────────────────────────────────────────────────────┘
        write succeeds when 4 of 6 copies acknowledge; reads need 3 of 6
```

- The volume is split into 10 GB segments, each stored **six times across three AZs**. A write is durable once **4 of 6** copies acknowledge, so it survives the loss of a whole AZ plus one more copy.
- The writer ships only **log records** to storage; the storage nodes apply them to pages themselves ("the log is the database"). That cuts network write traffic compared with shipping full pages.
- Readers attach to the **same volume** rather than holding their own copy, so replica lag is usually tens of milliseconds, and promoting a reader to writer doesn't involve copying data. Failover is typically well under a minute (AWS quotes under 30 seconds in most cases), compared with one to two minutes for RDS Multi-AZ.

### 4. Messaging and streaming

See [message queues & Kafka](/fundamentals/message-queues-and-kafka) and [event-driven architecture](/fundamentals/event-driven-architecture).

| Service | Model | Use when | Watch out for |
|---|---|---|---|
| **SQS** | Managed queue. **Standard**: at-least-once, best-effort order, near-unlimited throughput. **FIFO**: ordered per message group, deduplication, lower throughput. | Background jobs, buffering spikes, decoupling one producer from one consumer group | Visibility timeout must exceed processing time; configure a DLQ (redrive policy); consumers must be idempotent; max retention 14 days; no replay once deleted |
| **SNS** | Pub/sub push: one message fanned out to SQS queues, Lambda, HTTP, email/SMS, with filter policies | One event, many independent subscribers | No storage or replay; pair with SQS per subscriber ("SNS → SQS fan-out") |
| **EventBridge** | Event bus with content-based routing rules, schedules, SaaS integrations, archive and replay | Routing domain events between services and teams; cron-like schedules | Higher per-event latency and price than SQS; not for very high-volume streams |
| **Kinesis Data Streams** | Partitioned, ordered log split into shards; retention from 24 hours up to a year | Clickstreams, telemetry, ordered streams consumed by several readers | Shard capacity planning (or on-demand mode); Kinesis-specific APIs |
| **MSK** | Managed Apache Kafka (provisioned or serverless) | You want Kafka itself: its ecosystem (Connect, Streams), long retention, replay, existing Kafka skills | You still tune topics, partitions and consumer groups; cross-AZ client traffic costs |

### 5. Security and identity

**IAM** decides who can call which AWS API on which resource.

| Concept | Meaning |
|---|---|
| **User** | A long-lived identity with a password and/or access keys. For humans, prefer single sign-on (IAM Identity Center) over IAM users. |
| **Role** | An identity *assumed* temporarily via STS, which returns short-lived credentials. Used by services, pods, Lambda, CI pipelines and cross-account access. |
| **Policy** | A JSON document of `Allow`/`Deny` on actions and resources. Identity policies attach to users and roles; resource policies attach to resources (S3 bucket policy, KMS key policy, SQS queue policy). |
| **Evaluation** | Everything is denied by default; an explicit `Allow` grants; an explicit `Deny` anywhere always wins. Organisation-level SCPs and permission boundaries cap what any policy can grant. |

**Least privilege** means each workload gets exactly the actions and resources it needs: `s3:GetObject` on `arn:aws:s3:::invoices-prod/*`, not `s3:*` on `*`.

**Roles for workloads on EKS (IRSA).** Pods should never carry access keys. With IAM Roles for Service Accounts:

```
1. EKS cluster has an OIDC identity provider registered in IAM
2. Kubernetes ServiceAccount "orders" is annotated with role ARN arn:aws:iam::…:role/orders-prod
3. The pod gets a signed, short-lived service-account token mounted as a file
4. The AWS SDK calls STS AssumeRoleWithWebIdentity with that token
5. STS checks the role's trust policy (this cluster, this namespace, this service account)
   and returns temporary credentials; the SDK refreshes them automatically
```

**EKS Pod Identity** is a newer, simpler mechanism with the same result. Either way, credentials are scoped per service and expire on their own.

| Service | What it does | Key detail |
|---|---|---|
| **KMS** | Managed encryption keys, held in hardware security modules; keys never leave KMS in plaintext | **Envelope encryption**: KMS issues a data key, you encrypt the data locally with it, and store the data key encrypted by the KMS key. Services like S3, EBS and RDS do this for you. Access is controlled by key policies and logged in CloudTrail. |
| **Secrets Manager** | Encrypted secrets with IAM access control, **built-in rotation** (e.g. RDS passwords), versioning and cross-region replication | Charged per secret per month plus API calls; cache values in the app rather than fetching on every request |
| **SSM Parameter Store** | Hierarchical configuration (`/orders/prod/feature-x`) with optional KMS-encrypted SecureString values | Standard parameters are free; no built-in rotation. Good for config and simple secrets. |
| **CloudTrail** | Audit log of API calls in the account: who did what, when, from where | Turn it on organisation-wide; essential for incident investigation |
| **WAF / Shield** | Layer 7 filtering rules / DDoS protection on CloudFront, ALB and API Gateway | Shield Standard is automatic; WAF needs rules you maintain |

On Kubernetes, secrets usually reach pods through the **External Secrets Operator** (syncs Secrets Manager into Kubernetes Secrets) or the **Secrets Store CSI driver** (mounts them as files), so nothing is hard-coded and rotation doesn't need a code change.

### 6. Observability

| Service | What it does | Notes |
|---|---|---|
| **CloudWatch Metrics and Alarms** | Built-in metrics for every AWS service (ALB 5xx count, RDS CPU and connections, SQS age of oldest message), custom metrics, alarms to SNS | The only place many managed-service metrics exist; scrape them into Prometheus/Grafana with exporters if that's your main stack |
| **CloudWatch Logs** | Central log storage with Logs Insights queries | Ingestion is priced per GB and adds up fast; set retention on every log group (default is "never expire") |
| **X-Ray** | Distributed tracing for AWS services and your code | Accepts OpenTelemetry via the AWS Distro for OpenTelemetry. Many teams use an APM vendor or Tempo instead. |

See [reliability & observability](/fundamentals/reliability-and-observability) for how these fit with Prometheus, Grafana and APM tools.

## One request through AWS

```
 user ─▶ Route 53 (DNS: api.example.com → CloudFront alias)
          │
          ▼
       CloudFront edge (TLS, cache static assets, WAF)
          │  cache miss / API call
 ┌────────┼──────────────────────── VPC 10.0.0.0/16 ─────────────────────────────────────┐
 │        ▼                                                                               │
 │  public subnets   ┌── AZ-a ──────────┐ ┌── AZ-b ──────────┐ ┌── AZ-c ──────────┐      │
 │  (route → IGW)    │ ALB node   NAT-a │ │ ALB node   NAT-b │ │ ALB node   NAT-c │      │
 │                   └────┬───────▲─────┘ └────┬───────▲─────┘ └────┬───────▲─────┘      │
 │                        ▼       │ egress     ▼       │            ▼       │            │
 │  private subnets  ┌ EKS pods ──┘ ───┐  ┌ EKS pods ──┘ ───┐  ┌ EKS pods ──┘ ───┐       │
 │  (app)            │ orders, users   │  │ orders, users   │  │ orders, users   │       │
 │                   └───┬────────┬────┘  └───┬────────┬────┘  └───┬────────┬────┘       │
 │                       ▼        ▼           ▼        ▼           ▼        ▼            │
 │  private subnets  RDS/Aurora writer ◀──sync / shared storage──▶ standby / readers     │
 │  (data)           ElastiCache primary ◀── replication ──▶ replica (other AZ)           │
 │                                                                                        │
 │   S3 gateway endpoint ──▶ S3 (no NAT, no internet)    Secrets Manager via interface    │
 │                                                        endpoint, credentials via IRSA  │
 └────────────────────────────────────────────────────────────────────────────────────────┘
```

Step by step:

1. **Route 53** resolves the name to CloudFront.
2. **CloudFront** terminates TLS at the nearest edge, serves cached assets, and forwards API requests to the origin, the **ALB**.
3. The **ALB**, with nodes in a public subnet in each AZ, matches the host and path and forwards to healthy pod IPs in a target group (registered by the AWS Load Balancer Controller from an Ingress).
4. **EKS pods** in private subnets handle the request. Their security group allows traffic only from the ALB's security group. They read secrets fetched with IRSA credentials.
5. They query **ElastiCache** and then **Aurora/RDS** in the data subnets, whose security groups allow only the app's security group on the database port.
6. Calls to S3 go through a **gateway endpoint**; calls to an external payment API go out through the **NAT gateway in the same AZ**.
7. Logs, metrics and traces flow to CloudWatch, Prometheus or an APM agent.

### Worked example: sizing subnets for EKS

A VPC of `10.0.0.0/16` has 65,536 addresses. AWS reserves **5 addresses in every subnet**. Because the default VPC CNI gives each pod its own VPC IP, and by default each node also pre-allocates spare IPs (a "warm pool") to start pods quickly:

```
private /24 per AZ   = 256 − 5 = 251 usable IPs
30 nodes × (1 node IP + ~20 pods + warm spares) → easily 700+ IPs per AZ  ✗ pods stuck Pending

private /19 per AZ   = 8,192 − 5 = 8,187 usable IPs                        ✓ room to grow
```

Running out of pod IPs is a real and confusing failure (pods `Pending` with "failed to assign an IP address"). Size app subnets generously, tune the warm-pool settings, or use prefix delegation or a secondary CIDR for pods.

## Regions, AZs and designing for multi-AZ

Design rule: **survive the loss of one AZ without a human doing anything.** That means every tier has capacity in at least two, preferably three, AZs:

| Tier | Multi-AZ design |
|---|---|
| Load balancer | ALB/NLB enabled in subnets in every AZ |
| Compute | Auto Scaling groups or EKS node groups spread across AZs; Kubernetes topology spread constraints so replicas aren't all in one zone; enough headroom that two AZs can carry the full load (with three AZs, run each at ≤ 66% of what it can take) |
| Database | RDS Multi-AZ (synchronous standby in another AZ, automatic failover) or Aurora with a reader in another AZ |
| Cache | ElastiCache with replicas in other AZs and automatic failover |
| Egress | One NAT gateway **per AZ**, with each private subnet routing to its own AZ's NAT. A single shared NAT is a single point of failure and creates cross-AZ charges. |
| Storage | S3, DynamoDB, EFS and SQS are regional and already multi-AZ. EBS is not: it lives in one AZ. |

Multi-AZ protects against a data-centre failure. Surviving a **region** failure needs a multi-region design with cross-region replication (Aurora Global Database, DynamoDB global tables, S3 replication) and a DR strategy with stated RPO and RTO; see [reliability & observability](/fundamentals/reliability-and-observability).

## The shared-responsibility model

AWS is responsible for security **of** the cloud: data centres, hardware, the hypervisor, the global network, and the internals of managed services. You are responsible for security **in** the cloud: what you configure and put there. The line moves depending on how managed the service is:

| You manage… | EC2 | RDS / Aurora | Lambda / S3 |
|---|---|---|---|
| Physical hosts, hypervisor | AWS | AWS | AWS |
| Operating system patches | **You** | AWS | AWS |
| Database engine patches | **You** | AWS (you choose the maintenance window and major upgrades) | n/a |
| Network rules (SGs, public access) | **You** | **You** | **You** (bucket policies, Block Public Access) |
| IAM permissions, encryption choices | **You** | **You** | **You** |
| Your data and application code | **You** | **You** | **You** |

Most real cloud breaches are on the customer side: public S3 buckets, over-broad IAM policies, leaked access keys, databases open to `0.0.0.0/0`.

## Cost traps

| Trap | Why it bites | Fix |
|---|---|---|
| **NAT gateway data processing** | Every GB through a NAT gateway is charged on top of the hourly fee, so pulling container images, S3 objects or large API responses through NAT adds up | S3/DynamoDB **gateway endpoints** (free); interface endpoints for ECR and other heavy AWS APIs; a pull-through cache for images |
| **Cross-AZ data transfer** | Traffic between AZs is charged per GB **in each direction**. Chatty microservices, Kafka clients reading from brokers in another AZ, and cross-AZ database reads all pay it. | Topology-aware routing, rack-aware Kafka consumers, keeping chatty pairs together, but never at the expense of multi-AZ redundancy |
| **Internet egress** | Data in is free; data out to the internet is charged per GB | Serve downloads via CloudFront (often cheaper than direct egress, and cached); compress responses |
| **Logs** | CloudWatch Logs ingestion per GB, and log groups that never expire | Sample and lower log levels, set retention, ship bulk logs to S3 |
| **Idle and forgotten resources** | Unattached EBS volumes, old snapshots, idle load balancers, public IPv4 addresses (charged hourly since 2024), oversized dev databases running all weekend | Tagging, cost alerts (AWS Budgets), scheduled shutdown of non-production |
| **Per-request services at steady high volume** | API Gateway, Lambda, Secrets Manager API calls, KMS calls priced per request | Cache secrets and data keys; move steady high-throughput paths to containers behind an ALB |

## Which service for which need

| Need | Reach for | Instead of |
|---|---|---|
| Store user uploads, media, backups | S3 (+ presigned URLs, lifecycle rules) | EBS/EFS, or files on a pod's disk |
| Serve static assets globally | CloudFront in front of S3 | Serving from the app |
| Relational OLTP database | RDS Postgres; Aurora when you need fast failover, many readers or auto-growing storage | Self-managed Postgres on EC2 |
| Key-value at very high scale with known access patterns | DynamoDB | Stretching Postgres with sharding too early |
| Cache, sessions, rate-limit counters | ElastiCache (Redis/Valkey) | In-memory per-pod caches for shared state |
| Background jobs, buffer spikes | SQS (+ DLQ) | Running work inside the HTTP request |
| One event to many consumers | SNS → SQS per consumer, or EventBridge | Point-to-point HTTP calls to each consumer |
| Ordered, replayable stream with several consumers | MSK (Kafka) or Kinesis | SQS (no replay) |
| Many containerised services | EKS (portable, ecosystem) or ECS/Fargate (simpler) | Hand-managed EC2 fleets |
| Spiky, short, event-driven tasks | Lambda | Always-on containers sized for the peak |
| Database passwords, API keys | Secrets Manager (rotation) or Parameter Store SecureString | Env files, images, Git |
| AWS access from pods | IRSA / EKS Pod Identity | Long-lived access keys |
| Full-text search | OpenSearch Service | `LIKE '%term%'` on Postgres at scale |
| Audit who changed what | CloudTrail | Hoping someone remembers |

## Failure modes

| Failure | Why it happens | Mitigation |
|---|---|---|
| **An AZ goes down and so does the app** | Everything (or the only NAT gateway, or the only DB) was in one AZ | Spread every tier across AZs; one NAT per AZ; test by draining an AZ |
| **Pods stuck Pending after scaling** | Subnets out of IPs (VPC CNI), or EBS-backed pods can't move to another AZ | Bigger subnets, prefix delegation; zonal node groups for stateful pods |
| **Connection storms on the database** | Many pods or Lambdas each open their own pool; a failover makes them all reconnect at once | RDS Proxy or PgBouncer; small pools; reconnect with jitter |
| **Data leak from S3** | A bucket policy or ACL made objects public | Block Public Access at account level; least-privilege bucket policies; presigned URLs |
| **Credential leak** | Access keys committed to Git or baked into an image | Roles everywhere (IRSA, OIDC for CI pipelines), no long-lived keys, secret scanning |
| **Throttling** | Hitting a service quota or API rate limit (Lambda concurrency, KMS requests, DynamoDB hot partition) | Know the quotas, request increases in advance, retry with backoff and jitter |
| **Surprise bill** | NAT, cross-AZ and log costs that nobody watched | Cost allocation tags, budgets with alerts, review the bill by service monthly |

## Common misconceptions

| Myth | Reality |
|---|---|
| "S3 is eventually consistent." | Since December 2020, S3 is strongly read-after-write consistent for all operations, including overwrites, deletes and listings. |
| "A private subnet can't reach the internet." | It can't be reached *from* the internet. It can make outbound connections through a NAT gateway if routed to one. |
| "Security groups and NACLs are the same thing." | SGs are stateful, allow-only and per resource; NACLs are stateless, allow-and-deny and per subnet. |
| "RDS Multi-AZ gives me read scaling." | The classic Multi-AZ standby isn't readable; it's for failover. Read replicas (async) are for read scaling. (The newer Multi-AZ *DB cluster* option does have readable standbys.) |
| "Managed means AWS handles security." | AWS secures the platform. Public buckets, broad IAM policies and open security groups are your responsibility. |
| "Multi-AZ is disaster recovery." | It survives losing a data centre, not a region or a bad `DELETE` that replicates everywhere. |
| "Aurora is just RDS Postgres with a different name." | Aurora replaces the storage layer: six copies across three AZs, quorum writes, readers sharing one volume, which is why failover and replica lag differ. |
| "Lambda is always cheaper." | It's cheaper for spiky, low-average load. At steady high throughput, containers usually cost less per request. |
| "Data transfer is free inside AWS." | Within one AZ over private IPs it mostly is; across AZs, across regions and out to the internet it is charged per GB. |

## Interview questions

### Q: Walk me through what happens when a user's request hits your AWS-hosted API.
Route 53 resolves the domain to CloudFront, which terminates TLS at the nearest edge and forwards API calls to an ALB in public subnets across three AZs. The ALB routes by host and path to pods in private subnets, whose security group only accepts traffic from the ALB. The pods read from ElastiCache and RDS in private data subnets, reach S3 through a gateway endpoint, and call external APIs through the NAT gateway in their own AZ.

### Q: Security group vs network ACL?
A security group is a stateful firewall attached to an individual resource with allow rules only, so replies are allowed automatically and you can reference other security groups. A NACL is a stateless subnet-level filter with ordered allow and deny rules, so return traffic on ephemeral ports must be allowed explicitly. Security groups do most of the work; NACLs are coarse guard rails.

### Q: How should a pod on EKS get AWS credentials, and why not access keys?
Through IRSA or EKS Pod Identity: the pod's service account is mapped to an IAM role, and the SDK exchanges a short-lived Kubernetes token for temporary STS credentials that refresh automatically. Access keys are long-lived, end up in images, env files and Git, and can't be scoped per pod. Roles give least privilege per service and credentials that expire on their own.

### Q: Why does Aurora fail over faster than RDS Postgres? Explain from first principles.
In RDS, the standby keeps its own copy of the storage, and failover means promoting it, finishing crash recovery and moving the DNS name, which typically takes a minute or two. Aurora's readers share the same distributed volume as the writer, which keeps six copies across three AZs and commits writes on a 4-of-6 quorum, so a reader already sees nearly current data and promotion has nothing to copy. Storage durability is handled below the instances, so losing an instance doesn't threaten data.

### Q: SQS vs SNS vs Kinesis/MSK?
SQS is a work queue: each message is processed by one consumer and deleted, ideal for background jobs. SNS pushes each message to many subscribers but stores nothing, so it's usually paired with an SQS queue per subscriber. Kinesis and MSK are partitioned, ordered logs that retain data, so several consumer groups can read independently and replay from an offset.

### Q: How do you design an AWS deployment to survive losing an availability zone?
Put every tier in at least two, ideally three, AZs: load balancer subnets, node groups with topology spread, RDS Multi-AZ or an Aurora reader in another zone, ElastiCache replicas, and a NAT gateway per AZ. Keep enough headroom that the remaining AZs can carry full load, and test it by draining one AZ. Regional services like S3, SQS and DynamoDB already span AZs.

### Q: Your AWS bill jumped 40% with no traffic change. Where do you look?
Cost Explorer by service and usage type first. The usual suspects are NAT gateway data processing (something started pulling S3 data or images through NAT instead of an endpoint), cross-AZ data transfer from a new chatty service or Kafka consumers, CloudWatch Logs ingestion from a debug log level left on, and forgotten resources. Fix with gateway endpoints, zone-aware routing, log retention and sampling, and budgets with alerts.

### Q: Secrets Manager or Parameter Store?
Secrets Manager for credentials that should rotate automatically (database passwords) or be replicated across regions, at a per-secret monthly cost. Parameter Store for configuration and simple secrets, with standard parameters free and SecureString values encrypted by KMS, but no built-in rotation. Either way the app or the External Secrets Operator fetches values at runtime and caches them.

## Interview soundbites

- "Load balancers and NAT gateways in public subnets; pods and databases in private subnets; security groups reference each other, so the DB only accepts the app's SG."
- "Every tier spans three AZs, with one NAT gateway per AZ, so losing a zone needs no human."
- "Pods get AWS access through IRSA roles scoped per service; there are no access keys anywhere."
- "S3 traffic goes through a gateway endpoint: it's free and keeps the NAT bill down."
- "Aurora's readers share a six-way replicated volume, so failover is promotion, not a data copy."
- "Large files go straight to S3 with presigned URLs; the API only signs and records metadata."

## Further reading

- AWS, *Well-Architected Framework*: the six pillars (operational excellence, security, reliability, performance efficiency, cost optimisation, sustainability) and the per-pillar whitepapers.
- AWS whitepapers: *Overview of Amazon Web Services*, *Disaster Recovery of Workloads on AWS*, *Amazon Web Services: Overview of Security Processes* (shared responsibility).
- Verbitski et al., *Amazon Aurora: Design Considerations for High Throughput Cloud-Native Relational Databases* (SIGMOD 2017).
- DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store* (SOSP 2007), the ancestor of DynamoDB's ideas.
- Amazon EKS Best Practices Guide: networking (VPC CNI, IP planning), IAM (IRSA, Pod Identity) and reliability.
- Related: [Kubernetes essentials](/fundamentals/kubernetes-essentials), [Docker & containers](/fundamentals/docker-and-containers), [Terraform & IaC](/fundamentals/terraform-and-iac), [CI/CD with GitLab](/fundamentals/ci-cd-gitlab), [Database scaling](/fundamentals/database-scaling).
