---
title: Serverless & Functions as a Service
summary: What "serverless" removes from your job, how a function actually runs (cold vs warm starts, concurrency, limits), where it beats containers and where it hurts, event-driven patterns, and how to decide between Lambda, containers on Kubernetes and a PaaS.
category: Compute & Services
order: 45
---

## The problem serverless addresses

Even with containers and Kubernetes, someone still has to **decide how many instances to run**, keep them patched, pay for them while they sit idle at 3 a.m., and scale them up before a spike. For a small team, or a piece of work that runs rarely or in sudden bursts, that's a lot of operations for little benefit.

AWS Lambda (2014) introduced **Functions as a Service**: upload a function, connect it to a trigger, and the cloud runs it **only when an event arrives**, scales it automatically from zero to thousands of parallel copies, and bills **per request and per millisecond of execution**. There are still servers, but they're entirely the provider's problem.

"Serverless" now means any service where you don't manage capacity: Lambda, but also DynamoDB on-demand, S3, SQS, API Gateway, Aurora Serverless, Cloud Run.

## How a function actually runs

```
Event (HTTP request via API Gateway, S3 upload, SQS message, cron schedule, Kafka record)
   │
   ▼
Is a warm execution environment idle for this function?
   ├─ yes → WARM START: run the handler immediately (ms)
   └─ no  → COLD START: create a micro-VM (Firecracker), download code, start the runtime,
             run your init code (imports, DB clients) → then the handler      (100 ms – seconds)
   │
   ▼
Environment stays warm for a while (minutes) to reuse for the next event, then is reclaimed
```

Key mechanics:

- **One event per environment at a time** (on Lambda). 500 concurrent requests means 500 environments. Concurrency, not request rate, is the scaling unit.
- **Init code runs once per environment.** Create DB clients and load config *outside* the handler so warm invocations reuse them.
- **Stateless and ephemeral.** Local disk and memory may vanish between invocations. State goes in a DB, S3 or a cache.
- **Limits to design around** (Lambda): max **15 minutes** per invocation, memory up to ~10 GB (CPU scales with memory), request/response payload limits (~6 MB synchronous), and account-level concurrency limits.

### Cold starts: what drives them, and fixes

| Driver | Fix |
|---|---|
| Large deployment package, heavy imports | Bundle and tree-shake, lazy-load rarely used modules |
| Heavy runtimes (JVM, .NET) | Lighter runtimes (Node, Go), or snapshotting such as SnapStart |
| Attaching to a VPC (historically slow) | Much improved now. Avoid VPC unless you need private resources. |
| Latency-critical endpoints | **Provisioned concurrency**: pay to keep N environments warm |

## The database connection problem

Traditional servers keep a small **pool** of DB connections. A spike to 1,000 concurrent Lambdas opens **1,000 connections**, and Postgres falls over: each connection is a server process with real memory. Fixes:

- A connection proxy (**RDS Proxy**, PgBouncer) that multiplexes many function connections onto a few DB connections.
- **Cap function concurrency** below what the DB can handle.
- Use serverless-friendly stores over HTTP (DynamoDB, Aurora Data API).
- Put a **queue** between bursty events and the database, so the DB sees a steady rate.

## Where serverless wins and where it hurts

| Wins | Hurts |
|---|---|
| **Spiky or unpredictable** traffic: scales from 0 to thousands with no capacity planning | **Steady high traffic**: per-invocation pricing becomes more expensive than always-on containers |
| **Event glue:** react to S3 uploads, queue messages, schedules, webhooks | **Latency-critical** paths where cold starts matter (unless you pay for provisioned concurrency) |
| **Low or idle traffic:** pay nothing when nothing happens | **Long-running** work over 15 minutes, or persistent connections (WebSockets need API Gateway's managed WebSocket support) |
| **Small teams:** no servers, patching or autoscaling to run | **Local development and debugging** are harder; observability is spread across many functions |
| Built-in retries and dead-letter queues for async triggers | **Vendor lock-in:** triggers, IAM and limits are provider-specific |

## Common serverless patterns

| Pattern | Flow | Example |
|---|---|---|
| **Upload processing** | S3 upload → event → Lambda → write thumbnail / transcode job → DB | Profile photos, document scanning |
| **Queue worker** | SQS → Lambda (batches, partial-batch retries, DLQ) | Sending emails, webhooks to partners |
| **Scheduled job** | EventBridge cron → Lambda | Nightly reports, cleanup |
| **API backend** | API Gateway → Lambda → DynamoDB | Low-to-medium traffic APIs, internal tools |
| **Stream processing** | Kinesis/Kafka/DynamoDB Streams → Lambda | Fan-out of change events |
| **Workflow** | Step Functions orchestrating several Lambdas with retries | Order processing sagas |

## Choosing a compute model

| Option | You manage | Scaling | Cost model | Best for |
|---|---|---|---|---|
| **VMs (EC2)** | OS, runtime, scaling, deploys | You configure autoscaling groups | Per hour, always on | Legacy apps, special hardware, full control |
| **Kubernetes (EKS)** | Containers and manifests; the platform team runs the cluster | HPA + node autoscaling | Per node, always on | Many services, a standard platform for many teams |
| **Managed containers (ECS Fargate, Cloud Run)** | Container image + settings | Automatic, some scale to zero | Per vCPU/GB-second | Containers without running a cluster |
| **Functions (Lambda)** | Just the code | Per event, from zero | Per request + ms | Event-driven glue, spiky or low traffic |

A common real-world mix: **core services on Kubernetes**, with Lambdas for event glue around them (S3 triggers, scheduled jobs, small integrations).

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Serverless means no servers." | It means no servers *you* manage or pay for when idle. |
| "Serverless is always cheaper." | Only for spiky or low traffic. At steady high load, containers usually cost less. |
| "Lambda scales infinitely." | Account concurrency limits exist, and the database behind it usually breaks first. |
| "Cold starts make serverless unusable." | They matter for latency-critical paths. For async work they're irrelevant, and provisioned concurrency removes them. |

## Interview questions

### Q: What is a cold start and how do you reduce it?
The first invocation in a new execution environment has to create the sandbox, load your code and run init before the handler. Reduce it with smaller bundles and lighter runtimes, initialise clients outside the handler for reuse, avoid unnecessary VPC attachment, and use provisioned concurrency for latency-critical functions.

### Q: When would you choose Lambda over a service on Kubernetes?
For event-driven, spiky or low-volume work: processing S3 uploads, queue consumers with bursty load, scheduled jobs, webhooks. For steady high-throughput APIs, long-running work or persistent connections, containers are cheaper and more predictable.

### Q: 1,000 Lambdas hit Postgres at once and it falls over. Why, and what do you do?
Each concurrent function opens its own connection, and Postgres can't hold thousands. Put RDS Proxy or PgBouncer in front, cap the function's reserved concurrency, or buffer the work through a queue so the database sees a steady rate.

### Q: How do retries work for asynchronous Lambda triggers?
Async invocations are retried automatically and then sent to a dead-letter queue or failure destination. Queue triggers retry by making messages visible again, ideally with partial-batch failure reporting. Either way, delivery is at least once, so handlers must be idempotent.

### Q: Can you run a WebSocket server on Lambda?
Not as a long-lived process. API Gateway's WebSocket API holds the connections and invokes a Lambda per message. You store connection IDs in a database and post back through the API, which works for moderate scale.

### Q: Why, from first principles, is serverless cheaper for spiky traffic but more expensive for steady traffic?
You pay per request and per millisecond of execution, with nothing for idle time. Spiky or low traffic means a server would sit idle most of the day, so paying only for use wins. At steady high load an always-on container is fully used, and its per-hour price works out much lower than the per-invocation premium.

## Interview soundbites

- "Lambda for the event glue (uploads, schedules, webhooks); containers for the steady core API."
- "Concurrency is the scaling unit, so the database needs RDS Proxy or a queue in front."
- "Init outside the handler, so warm invocations reuse connections."
- "Serverless is cheap when traffic is spiky and expensive when it's flat. I'd check the traffic shape first."

## Further reading

- AWS Lambda documentation: execution environment lifecycle, concurrency, best practices.
- Agache et al., *Firecracker: Lightweight Virtualization for Serverless Applications* (NSDI 2020).
- Related: [Docker](/fundamentals/docker-and-containers), [Kubernetes](/fundamentals/kubernetes-essentials), [AWS core services](/fundamentals/aws-core-services), [Message queues](/fundamentals/message-queues-and-kafka).
