---
title: Kubernetes and pods
summary: What Kubernetes does, the objects an application developer must know, probes, requests and limits, rolling deploys, CronJobs, autoscaling, and debugging a broken pod step by step.
---

## What is Kubernetes, and what problem does it solve? {basic}

**In one line:** Kubernetes (also written as K8s: K, 8 letters, s) runs your containers on many machines. It decides where each container runs, restarts it if it fails, adds more copies when needed, and sends traffic to it.

**The problem:** Docker runs a container on one machine. Now think of 40 services and 20 machines. Someone has to decide what runs where, start again what has crashed, move the work when a machine fails, and release new versions without downtime. Kubernetes does this job.

**The main idea is desired state.** You don't say "start a container". You say "there should be 3 copies". Kubernetes checks again and again if this is true, and if not, it fixes it.

**If you know React:** it is the same idea as declarative UI. You describe the result, and React finds what to change. In Kubernetes, if one pod dies, there are 2 pods but you asked for 3. So it creates one more.

## Pod, Deployment, Service, Ingress: what is each one for? {basic}

| Object | What it does | Why we need it |
|---|---|---|
| **Pod** | Runs one or more containers together | It is the smallest thing that Kubernetes runs. It is temporary: a broken pod is replaced, not repaired |
| **Deployment** | Keeps N same pods running and releases new versions | You don't want to manage pods by hand |
| **Service** | Gives one fixed name and address for the pods | The IP of a pod changes every time it is replaced |
| **Ingress** | Sends HTTP traffic from outside, based on host and path | One entry point and TLS (Transport Layer Security, the S in HTTPS) for many services |
| **ConfigMap / Secret** | Gives settings and sensitive values to the pods | The same image can run in every environment |
| **CronJob** | Runs a job on a schedule | For work that repeats |
| **Namespace** | A folder for the objects of one team or one environment | To separate them, and to set access rules and limits |

```
internet → load balancer → Ingress (host/path) → Service (stable name) → one ready pod
```

**Follow-up: "Why can't I call the pod directly?"** You can, but after the next deployment the pod gets a new IP. The Service always has the latest list of ready pods. It finds them by their label.

**Follow-up: "When do two containers share a pod?"** When one helps the other and they must run together. For example, a proxy or a log collector next to the app. An API and its database should not be in one pod, because we scale and restart them separately.

## What are the main parts of a Kubernetes cluster? {intermediate}

**Control plane (it takes the decisions):**
- **API server:** the only entry point. `kubectl`, the pipelines and the nodes all talk to it.
- **etcd:** the database. It stores what you asked for and what is running now.
- **Scheduler:** chooses a node for each new pod.
- **Controllers:** they compare what you asked for with what is running, and fix the difference.

**Worker nodes (they do the work):**
- **kubelet:** the agent on each node. It starts the containers and reports their health.
- **Container runtime:** it runs the containers (usually containerd).
- **kube-proxy or something similar:** it makes the Service addresses work.

**On EKS** (Elastic Kubernetes Service), AWS runs the control plane. Your company manages the nodes, or gives more of that work to AWS with Fargate or Auto Mode.

**"If the control plane goes down, does my app go down?"** No, the running pods continue to serve requests. But nothing can change until it is back: no deployments, no scaling, and failed pods are not moved to another node.

## Liveness vs readiness vs startup probe {intermediate}

**In one line:** readiness decides if the pod should get traffic. Liveness decides if the container should be restarted. Startup gives a slow app enough time to start.

| Probe | The question it asks | If it fails |
|---|---|---|
| Readiness | Can you handle requests now? | The pod is removed from the Service, but not restarted |
| Liveness | Are you stuck and cannot recover? | The container is restarted |
| Startup | Have you finished starting? | The other probes wait. If it never passes, the container is restarted |

**The most common mistake:** checking the database in the liveness probe. Suppose the database has a problem for 30 seconds. Then the liveness check fails in every pod, and all the pods restart together. A small problem becomes a big outage. So the liveness probe should check only one thing: is the process responding?

**For Node:** if the event loop is blocked, Node cannot answer the probe. So one heavy synchronous task can restart a healthy pod. The correct fix is to move that heavy work out of the event loop, not only to increase the timeout.

## Requests vs limits, and what happens when a pod goes over {intermediate}

**In one line:** the request is what Kubernetes reserves for you. The limit is the maximum you can use.

```yaml
resources:
  requests: { cpu: 250m, memory: 256Mi }   # 250m = a quarter of a core
  limits:   { memory: 512Mi }
```

- **If you go over the memory limit:** the container is killed. You see `OOMKilled` (Out Of Memory) and exit code 137.
- **If you go over the CPU limit:** the container becomes slow (this is called throttling), but it is not killed. You see high latency and no errors.
- **If the requests are too high:** money is wasted, and pods can stay in `Pending`.
- **If the requests are too low:** too many pods run on one node. When the memory is low, your pod is one of the first to be removed.

**"How do you pick the numbers?"** By measuring. Check the usage at normal time and at peak time. Set the memory request near the normal usage. Set the limit above the peak, with some extra space. If the memory keeps increasing even after you increase the limit, then the problem is in the code, not in the number.

## A pod isn't working. How do you debug it? {intermediate}

Also asked: What is CrashLoopBackOff? / What kubectl commands do you use?

**Always follow the same four steps:**

```bash
kubectl get pods -n team-a                      # 1. what state is it in?
kubectl describe pod api-7c9f -n team-a         # 2. events: scheduling, image, probes, memory
kubectl logs api-7c9f -n team-a --previous      # 3. the output of the container that crashed
kubectl rollout history deploy/api -n team-a    # 4. what changed recently?
```

| State | What it usually means | What to check |
|---|---|---|
| `Pending` | No node has enough space for its requests | The events in `describe` |
| `ImagePullBackOff` | The tag is wrong, or there is no permission to pull | Image name, registry access |
| `CrashLoopBackOff` | It starts, then crashes, and Kubernetes waits longer before each retry | `logs --previous`: missing config, wrong secret, failed connection |
| `OOMKilled` | Out Of Memory: it used more than its memory limit | Memory graph, batch sizes |
| `Running` but not ready | The readiness probe is failing | Path and port of the probe, other services it needs |

**The point that shows real experience:** `--previous`. The current container has just started, so its log is almost empty. The error is in the container that crashed.

**A good habit to mention:** "I use kubectl to check things, not to change them. I make the fix through the pipeline, so the code in Git always matches what is running."

## What happens during a rolling deployment? How do you roll back? {intermediate}

**In one line:** Kubernetes starts some new pods, waits until they are ready, and then removes some old pods. It repeats this until all pods are new.

1. The image tag in the Deployment changes, so Kubernetes creates a new ReplicaSet.
2. A new pod starts, pulls the image, and must pass the readiness check.
3. The new pod is added to the Service, and one old pod is told to stop.
4. This repeats until all pods are new. `maxSurge` and `maxUnavailable` control the speed.

**If the new version is broken:** its pods never become ready. So the rollout stops, and the old pods continue to serve users. But this protects you only if the readiness probe really checks that the app is working.

**Rollback:** deploy the previous image tag through the pipeline. In an emergency, use `kubectl rollout undo deployment/api`.

**"What can't you roll back easily?"** Database changes. During a rollout, the old code and the new code run at the same time, so a migration must work with both. For example, first add the new column, then deploy the code that uses it, and remove the old column in a later release.

**"Why do a few requests fail on every deploy?"** The pod is told to stop, and at the same time it is removed from routing. But routing takes a little longer to update, so some requests still come to the old pod. To fix this, handle SIGTERM (the "terminate" signal, a polite request to stop) and finish the current requests. Also add a short `preStop` wait.

## How does autoscaling work in Kubernetes? {intermediate}

**There are two levels, and you need both:**
- **Horizontal Pod Autoscaler (HPA)** adds pods when a metric goes above the target. The metric can be CPU or requests per second.
- **A node autoscaler** (Cluster Autoscaler or Karpenter) adds machines when pods are in `Pending` because there is no space.

**The formula of HPA:** `desired = ceil(current × currentMetric ÷ target)`. For example, there are 4 pods at 90% CPU and the target is 60%. So the result is 6 pods.

**Cross-questions:**
- **"CPU is low but users are waiting?"** The app is waiting on I/O (input/output, like a database or network call). So scale on the number of running requests or on latency, not on CPU.
- **"Queue workers?"** Scale on the number of messages in the queue or on consumer lag. KEDA (Kubernetes Event-Driven Autoscaling) can do this. For Kafka, if you have more pods than partitions, the extra pods do nothing.
- **"What can scaling make worse?"** The database, because more pods open more connections.

## How do CronJobs work, and what goes wrong with them? {advanced}

**In one line:** a CronJob creates a pod on a schedule. The pod runs your task and then stops. The shortest interval is one minute.

**What can go wrong:**
- **Two runs at the same time.** One run takes longer than the interval, and the next one starts. With `concurrencyPolicy: Forbid`, the new run is skipped.
- **A run can be missed, and in rare cases it can happen twice.** Kubernetes says that jobs should be idempotent. This means running it again should not change the result.
- **It stops in the middle.** Save the progress in the database, not in memory. Mark a row as done in the same transaction that saves its result.
- **It fails and nobody knows.** Add an alert for "no successful run in the last N minutes", not only for errors.
- **Time zone.** Set `timeZone` clearly.

**"How would you switch a job off without a deploy?"** There are two ways. You can suspend the CronJob. Or the job can check an on/off flag in the database when it starts. With the flag, a person who does not know Kubernetes can also do it from a small admin page. The cost is small: when the job is "off", a pod still starts, but it stops immediately.

**"When would you not use a CronJob?"** When work comes all the time, or when it must start in a few seconds. For that, a worker that is always running and reads from a queue is better.

## What is an Ingress, and how is it different from a load balancer? {intermediate}

**In one line:** a load balancer divides the traffic between servers. An Ingress is a set of HTTP rules that says which host and path goes to which service.

An Ingress object alone does nothing. An **ingress controller** reads it and applies the rules. On EKS (Elastic Kubernetes Service), this is usually the AWS Load Balancer Controller. It creates an **ALB (Application Load Balancer)** from the rules.

```
learn.example.com/api   → api-service
learn.example.com/admin → admin-service
```

**Why not one load balancer for each service?** Each load balancer costs money, and needs its own certificate and its own DNS (Domain Name System) name. One Ingress can serve many services.

**ALB vs NLB:** an ALB (Application Load Balancer) understands HTTP, like paths, headers and redirects. An NLB (Network Load Balancer) works with plain connections, TCP (Transmission Control Protocol) or UDP (User Datagram Protocol). Use an NLB when the traffic is not HTTP, or when the traffic is very high.

**A recent change to know:** the community **ingress-nginx** controller was retired in March 2026. The Kubernetes project now suggests the **Gateway API**, which is newer and has more features than Ingress. The Ingress API itself still works.

## Are Kubernetes Secrets safe? How should a pod get AWS access? {advanced}

**Secrets:** by default, they are only base64-encoded, and anyone can decode that. To make them safer, encrypt etcd with a key from KMS (Key Management Service), and limit the access with RBAC (Role-Based Access Control). Many teams keep the real value in AWS Secrets Manager. Then they copy it into the cluster with the External Secrets Operator or a CSI (Container Storage Interface) driver, which is a storage plug-in.

**"I rotated the secret. Why does the app use the old one?"** Environment variables are read only one time, when the container starts. So the container needs a restart. If the secret is mounted as a file, the file is updated, but your app must read the file again.

**AWS access:** never put access keys in the pod. Connect the **service account** of the pod to a role in IAM (Identity and Access Management, AWS's permission system). There are two ways to connect them: IRSA (IAM Roles for Service Accounts), or Pod Identity, which is a feature of EKS (Elastic Kubernetes Service). Then the AWS SDK (Software Development Kit) gets temporary credentials. Each service gets only its own permissions.

## When would you not use Kubernetes? {advanced}

**In one line:** when you have only a few services, and nobody in the team has the job of managing the cluster.

Kubernetes needs a lot of time: version upgrades some times every year, add-ons, networking, and many YAML files. YAML is a simple text format for settings (the name is a joke: "YAML Ain't Markup Language"). For a team of five people with three services, ECS (Elastic Container Service) on Fargate or a platform like Render is a better choice. Kubernetes is useful when there are many services and many teams. Then one common way to deploy, scale and monitor saves more time than it takes.

**If they ask about databases, Deployment or StatefulSet?** A StatefulSet gives each pod a fixed name and its own disk. Databases and Kafka need this. But most companies still use RDS (Relational Database Service) and don't run Postgres in the cluster.
