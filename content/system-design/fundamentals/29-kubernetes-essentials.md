---
title: Kubernetes Essentials (and Why Kubernetes)
summary: The control loop idea, the objects you must know (pods, deployments, services, ingress, config, secrets, probes, HPA), how a request reaches a pod, debugging with kubectl, and Kubernetes vs ECS vs plain VMs vs serverless.
category: Compute & Services
order: 44
---

## The problem before Kubernetes

Containers solved *packaging*. But a real system runs hundreds of containers across dozens of machines, and someone has to answer, continuously:

- **Placement:** which machine has room for this container's CPU and memory?
- **Healing:** a container crashed, or a whole machine died. Who restarts the work elsewhere?
- **Scaling:** traffic doubled. Who starts more copies, and stops them later?
- **Discovery:** containers get new IPs every time they move. How does the orders service find the users service?
- **Rollouts:** how do you replace v1 with v2 across 40 containers without downtime, and roll back if it's bad?
- **Config and secrets:** how does each container get the right settings for its environment?

Doing that with scripts and SSH doesn't scale. Google had solved it internally for a decade with **Borg**, its cluster manager. In 2014 Google released **Kubernetes**, an open-source system built on Borg's lessons. It won the "container orchestration" race against Docker Swarm and Mesos, and every cloud now offers it managed (EKS, GKE, AKS).

## The core idea: desired state + control loops

You declare **what you want** ("3 replicas of `api:3f9a` with 512 Mi memory, reachable at `/api`"). Kubernetes controllers continuously **compare desired state to actual state and act** to close the gap — restart crashed containers, reschedule pods from a dead node, roll out new versions. You never say *how*.

## Architecture

| Part | Role |
|---|---|
| **Control plane** | API server (everything talks to it), etcd (state store), scheduler (places pods), controller manager (reconcile loops). Managed for you in EKS/GKE/AKS |
| **Worker nodes** | Machines (EC2 instances in EKS) running **kubelet** (starts containers, reports health), a container runtime, and **kube-proxy** (service networking) |

## Objects you must know

| Object | What it is |
|---|---|
| **Pod** | Smallest unit: one or more containers sharing network/storage. Disposable, gets a new IP when recreated |
| **Deployment** | Manages ReplicaSets → keeps N identical pods running, does rolling updates and rollbacks |
| **Service** | Stable virtual IP + DNS name that load-balances to matching pods (ClusterIP internal, NodePort, LoadBalancer) |
| **Ingress** | HTTP(S) routing rules (host/path → service) + TLS; an ingress controller implements it (on EKS, often an AWS ALB) |
| **ConfigMap / Secret** | Configuration and sensitive values injected as env vars or files (Secrets are base64, not encrypted by default — use KMS encryption or external secret managers) |
| **Namespace** | Logical isolation (per team / environment), with quotas and RBAC |
| **Probes** | **Liveness** (restart if hung), **readiness** (send traffic only when ready), **startup** (slow boot) |
| **Requests / limits** | Requests guide scheduling; limits cap usage — exceed memory limit → **OOMKilled** |
| **HPA** | Horizontal Pod Autoscaler: scales replicas on CPU, memory or custom metrics (e.g. queue lag) |
| **CronJob / Job** | Run-to-completion work on a schedule (minimum interval: one minute) |
| **StatefulSet** | Pods with stable identity and storage (databases, Kafka) |
| **DaemonSet** | One pod per node (log shippers, monitoring agents) |

## How a request reaches your code

```
DNS → AWS ALB (TLS, health checks) → Ingress rule (host/path) → Service (ClusterIP) → one ready Pod → your Node process
```

## What happens during a deploy

You change the image tag on a Deployment (directly, via Helm, or via GitOps):

```
Deployment api: image api:3f9a → api:7c21
  └─ Deployment controller creates a NEW ReplicaSet (7c21) and scales it up step by step,
     scaling the OLD ReplicaSet (3f9a) down:
       maxSurge: 25%        → up to 25% extra pods may exist during the rollout
       maxUnavailable: 0    → never drop below the desired count of ready pods
  for each step:
     scheduler places new pod → kubelet pulls image from registry → container starts
     → readiness probe passes → pod added to Service endpoints (gets traffic)
     → one old pod removed from endpoints → SIGTERM → graceful shutdown → deleted
```

- If new pods never become ready (crash, failing probe), the rollout **stalls**. Old pods keep serving, and `kubectl rollout undo` (or `helm rollback`) returns to the previous ReplicaSet.
- Pods are **replaced, not restarted.** Every pod is new, with a new name and IP.

### Graceful shutdown, done right

When a pod is terminated, two things happen **in parallel**: the kubelet sends `SIGTERM` to the container, and the pod is removed from the Service's endpoints. The endpoint removal takes a moment to propagate to every node and load balancer, so a pod that exits instantly on SIGTERM can still receive a few requests and drop them. The fix:

1. A short `preStop` sleep (a few seconds) so routing updates before shutdown starts.
2. On SIGTERM: stop accepting new connections, finish in-flight requests, close DB pools, exit.
3. `terminationGracePeriodSeconds` (default 30 s) long enough for that. After it, SIGKILL.

## Helm: packaging Kubernetes manifests

A service needs several YAML objects (Deployment, Service, Ingress, ConfigMap, HPA) that differ slightly per environment (replicas, URLs, resources). Copy-pasting them per environment drifts. **Helm** is the package manager for Kubernetes:

- A **chart** = templated manifests (`deployment.yaml` with `{{ .Values.image.tag }}`) plus a default `values.yaml`.
- Per-environment **values files** (`values-staging.yaml`, `values-prod.yaml`) override what differs.
- `helm upgrade --install api ./chart -f values-prod.yaml --set image.tag=7c21` renders the templates and applies them as a **release**. Helm keeps release history, so `helm rollback api 41` returns to the previous revision.
- Alternatives: **Kustomize** (patch plain YAML, no templates), and **GitOps** tools (Argo CD, Flux) that keep the cluster in sync with a Git repository instead of a pipeline pushing changes.

**Build once, deploy many:** the same image tag goes to staging and production. Only the values differ.

## Config, secrets and access control

| Concern | Kubernetes mechanism | Production practice |
|---|---|---|
| Non-secret config | **ConfigMap** → env vars or files | Per-environment values in Helm |
| Secrets | **Secret** (base64 encoded, *not* encrypted by default) | Enable etcd encryption with KMS, or sync from a real secret store (AWS Secrets Manager) via the External Secrets Operator or a CSI driver, or have the app read Secrets Manager at runtime |
| Pod's identity to AWS | **ServiceAccount** | On EKS, IRSA / Pod Identity maps a ServiceAccount to an IAM role, so pods get scoped, temporary AWS credentials and no static keys |
| Who may do what in the cluster | **RBAC**: `Role`/`ClusterRole` (allowed verbs on resources) + `RoleBinding` (to users, groups or ServiceAccounts) | Developers get read-only (`get`, `list`, `logs`) in their namespace; deploys use a pipeline identity; humans come in through an access proxy (e.g. Teleport) with short-lived, audited credentials |
| Network access between pods | **NetworkPolicy** | Default-deny, then allow only the expected service-to-service paths |

## Autoscaling: two levels

| Autoscaler | Scales | Trigger |
|---|---|---|
| **HPA** | Number of **pods** in a Deployment | CPU/memory, or custom metrics like requests per second or Kafka consumer lag (via KEDA) |
| **Cluster Autoscaler / Karpenter** | Number of **nodes** (EC2 instances) | Pods stuck `Pending` because no node has room |

They work together: HPA adds pods, the pods don't fit, so the node autoscaler adds a machine, which takes a minute or more. Keep some headroom for spikes.

## Debugging with kubectl (read-only first)

```bash
kubectl get pods -n team-api                 # status: Running, Pending, CrashLoopBackOff, ImagePullBackOff, OOMKilled
kubectl describe pod api-7c9f -n team-api    # events: scheduling, probes, pulls, OOM
kubectl logs api-7c9f -n team-api --previous # logs of the crashed container
kubectl rollout status deploy/api -n team-api
kubectl top pods -n team-api                 # CPU / memory usage
```

| Status | Usual cause |
|---|---|
| `Pending` | No node has enough CPU/memory for the requests, or volume can't attach |
| `ImagePullBackOff` | Wrong tag or missing registry credentials |
| `CrashLoopBackOff` | App exits on start — bad config, missing env/secret, failing migration |
| `OOMKilled` | Container exceeded its memory limit |
| Running but no traffic | Readiness probe failing, or Service selector doesn't match pod labels |

## Why Kubernetes — and when not

| Option | Good for | Costs |
|---|---|---|
| **Kubernetes (EKS/GKE/AKS)** | Many services, standard portable API, rich ecosystem (Helm, Argo CD, autoscaling, service mesh) | Complexity, a platform team to run it, YAML sprawl |
| **ECS / Cloud Run / App Runner** | Running containers simply on one cloud | Less portable, smaller ecosystem |
| **Plain VMs (EC2 + autoscaling groups)** | A few services, legacy apps | You build deploys, health and scheduling yourself |
| **Serverless (Lambda)** | Spiky, event-driven, short jobs; scale to zero | Cold starts, 15-minute limit, vendor lock-in |
| **Nomad / Swarm** | Simpler orchestration | Smaller ecosystem |

> **Say:** *"Kubernetes pays off when you run many services and want one standard way to deploy, scale, heal and observe them. For a handful of services, ECS or a PaaS is simpler."*

## Interview questions

### Q: Walk me through what happens when you deploy a new image.
The Deployment's pod template changes, so its controller creates a new ReplicaSet and shifts replicas over within maxSurge and maxUnavailable. Each new pod is scheduled, pulls the image and must pass its readiness probe before joining the Service endpoints. Only then is an old pod removed from endpoints, sent SIGTERM and drained. A failing new version stalls the rollout and can be undone to the previous ReplicaSet.

### Q: What does Helm add on top of plain manifests?
Templating with per-environment values, so one chart serves staging and production, plus release history and one-command rollback. The same image tag is promoted between environments, and only values change.

### Q: Are Kubernetes Secrets secure?
By default they're only base64-encoded in etcd, and anyone with read access to Secrets in the namespace can decode them. Enable encryption at rest with KMS, restrict them with RBAC, or keep secrets in a dedicated manager like AWS Secrets Manager and sync or read them at runtime.

### Q: Why do some requests fail during a rolling deploy even with readiness probes?
Endpoint removal and SIGTERM happen in parallel, so an old pod may get a few requests after it starts shutting down. Add a short preStop sleep, handle SIGTERM by draining in-flight requests, and make the grace period long enough.

### Q: What happens when a node dies?
Its pods are marked lost; the Deployment controller sees fewer replicas than desired and creates replacements, and the scheduler places them on healthy nodes. Services stop routing to the dead pods.

### Q: Liveness vs readiness probe?
Readiness decides whether a pod receives traffic (fail it while warming up or when a dependency is down). Liveness decides whether to restart it (only fail it when the process is truly stuck). A wrong liveness probe causes restart loops.

### Q: How does a Service find its pods?
By label selector. It keeps a list of endpoints — the IPs of ready pods whose labels match — and kube-proxy routes the Service's virtual IP to them.

### Q: Requests vs limits?
Requests are what the scheduler reserves for the pod; limits are hard caps. Exceeding the CPU limit throttles; exceeding the memory limit kills the container (OOMKilled).

### Q: Why is the minimum CronJob interval a problem for batch processing?
CronJobs run at most once a minute, so sub-minute work needs a long-running worker or a queue consumer. Also handle overlap with `concurrencyPolicy` (Forbid/Replace) or make the job idempotent.

### Q: Ingress vs Service of type LoadBalancer?
A LoadBalancer Service creates one cloud load balancer per service (L4). An Ingress shares one HTTP load balancer across many services with host/path routing and TLS.

## Interview soundbites

- "Kubernetes is a set of control loops reconciling desired state with actual state."
- "Traffic goes ALB → Ingress → Service → ready pods; readiness probes gate it."
- "I debug read-only with get, describe, logs --previous; fixes ship through the pipeline, not kubectl edit."
- "A deploy is a new ReplicaSet scaled up behind readiness probes. Pods are replaced, not restarted."
- "One chart, per-environment values, the same SHA-tagged image promoted from staging to prod."

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Kubernetes restarts my pods on deploy." | It creates new pods from the new template and deletes old ones. |
| "Secrets are encrypted." | Base64 isn't encryption. Turn on KMS encryption or use an external secret store. |
| "HPA makes us handle any spike." | HPA adds pods in seconds, but new nodes take minutes. Keep headroom. |
| "Liveness probes should check the database." | Then a DB blip restarts every pod. Liveness checks the process; readiness checks dependencies. |
| "Kubernetes is needed for containers." | ECS, Cloud Run or a PaaS run containers with far less to operate. |

## Further reading

- Burns, Beda & Hightower, *Kubernetes: Up and Running*.
- Verma et al., *Large-scale cluster management at Google with Borg* (EuroSys 2015).
- Kubernetes documentation: Deployments, Pod lifecycle and termination, RBAC.
- Related: [Docker](/fundamentals/docker-and-containers), [Proxy, LB, gateway & Ingress](/fundamentals/proxies-gateways-and-ingress), [From commit to production](/fundamentals/from-commit-to-production).
