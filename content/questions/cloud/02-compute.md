---
title: EC2, ECS, EKS and Lambda
summary: The four ways to run code on AWS, what each one makes you responsible for, how to choose between them, and the cross-questions on scaling, access and cost.
---

## EC2 vs ECS vs EKS vs Lambda: what is the difference? {basic}

**In one line:** EC2 (Elastic Compute Cloud) gives you a server on rent. ECS (Elastic Container Service) and EKS (Elastic Kubernetes Service) run your containers on many machines. Lambda runs one function when an event comes.

**Picture it like getting food:**
- **EC2** is renting a kitchen. You do everything yourself.
- **ECS and EKS** are kitchens with a manager. The manager decides which cook makes which dish, and finds a new cook if one is sick.
- **Lambda** is ordering one dish. You don't need a kitchen, but there are limits. For example, it must finish in 15 minutes.

| | EC2 | ECS | EKS | Lambda |
|---|---|---|---|---|
| You give | Anything that runs on an operating system | A container image | A container image | A function |
| Who restarts it after a crash | You | ECS | Kubernetes | AWS |
| You still manage | Operating system, patching, scaling | Task definitions | Manifests, upgrades, add-ons | Code and limits |
| Best for | Special software, full control | Simple containers on AWS | Many services, and a team that knows Kubernetes | Short work that comes on an event |

**What many people miss:** ECS and EKS do not replace EC2. The containers still need machines to run on. These can be EC2 servers in your account, or **Fargate**, where AWS manages the machine and you don't see it.

## What is EC2? What should an application developer know about it? {basic}

**In one line:** EC2 (Elastic Compute Cloud) is a virtual machine. You choose the size and the operating system, and you get a server that you can log in to. *Compute* means processing power, and *elastic* means you can add or remove it.

**The words to know:**
- **Instance type:** the size and the family of the server. `t` is small and can handle short peaks, `m` is balanced, `c` has more CPU, `r` has more memory.
- **AMI (Amazon Machine Image):** the template from which the server starts.
- **EBS (Elastic Block Store):** the disk of the server. It is connected over the network, and it stays in one availability zone.
- **Security group:** the firewall of the server.
- **Instance role:** the code on the server gets its permissions from this role. It comes from IAM (Identity and Access Management), the permission system of AWS.
- **Auto Scaling group:** it keeps N healthy servers running. It adds or removes servers based on a metric.

**Ways to pay:**
- **On-demand:** pay for what you use.
- **Savings Plans or Reserved:** you commit for one or three years and get a discount.
- **Spot:** extra capacity of AWS at a big discount. But AWS can take it back with a two-minute warning. So it is good for batch work that can be retried, and not good for your only API server.

**Follow-up: "Does EKS use EC2?"** EKS (Elastic Kubernetes Service) is Kubernetes managed by AWS. Usually yes: the worker nodes are EC2 servers, and the pods run on them. With Fargate, AWS runs the pods and you don't see any servers.

## What is ECS, and what are a task definition, a task and a service? {intermediate}

**In one line:** ECS (Elastic Container Service) is AWS's own tool to run containers. You describe the container and say how many copies you want, and ECS keeps them running.

- **Task definition:** the recipe. It has the image, CPU, memory, ports, environment, secrets and roles.
- **Task:** one running copy of that recipe. It is similar to a Kubernetes pod.
- **Service:** "keep 3 tasks running and connect them to the load balancer". It is similar to a Kubernetes Deployment and Service together.
- **Cluster:** the machines where the tasks run. These are EC2 (Elastic Compute Cloud) servers, or Fargate, where you don't see the machine.

**Two roles that people mix up:**
- **Execution role** is used by ECS itself. With it, ECS pulls the image, writes the logs and gets the secrets before the container starts.
- **Task role** is used by your code, when it calls S3 (Simple Storage Service, files) or SQS (Simple Queue Service, a queue).

If the container does not start because it cannot pull the image, check the execution role. If it is running but gets `AccessDenied` from S3, check the task role.

## ECS or EKS: how would you choose? {intermediate}

Also asked: When is Kubernetes too much?

**In one line:** choose ECS (Elastic Container Service) when you want to run containers on AWS and learn as little as possible. Choose EKS (Elastic Kubernetes Service) when you really want Kubernetes: its tools, the option to run on other clouds, and one standard for many teams.

| Question | Choose ECS | Choose EKS |
|---|---|---|
| How many services and teams? | A few | Many, and they want one common platform |
| Is there a platform team? | No | Yes |
| Do you need Helm, Argo CD or operators? | No | Yes |
| Other clouds or your own data centre? | Only AWS | Maybe |
| Upgrades | Very little work | Regular Kubernetes version upgrades |

**A good way to decide out loud:** "For a small team with three services, I would start with ECS on Fargate, because Kubernetes would take more time than it saves. With many teams who need one common platform, and people to run it, I would choose EKS."

**Trap:** "Kubernetes is better because it is the industry standard." This is not enough. The interviewer wants to hear in which case it is better.

## What is EKS? What does AWS manage and what is left to you? {intermediate}

**In one line:** EKS (Elastic Kubernetes Service) is Kubernetes where AWS runs the control plane for you. The control plane is the API server and its database.

**AWS manages:** the control plane in several availability zones, with its patching and backups.

**Your company manages:** the worker nodes, cluster add-ons, version upgrades, access rules, and everything you deploy. Fargate and EKS Auto Mode can take more of this work.

**How EKS is different from normal Kubernetes:**
- When you create an Ingress, a controller usually creates an AWS **Application Load Balancer** for it.
- Pods get **real IP addresses from your VPC** (Virtual Private Cloud, your private network in AWS). So if the subnet is small, the IPs can finish and new pods cannot start.
- Pods get AWS permissions through a **service account connected to an IAM role**, not through keys. IAM means Identity and Access Management, the permission system of AWS.
- Disks for pods that store data come from EBS (Elastic Block Store). Each disk stays in one availability zone.

Kubernetes itself (pods, deployments, probes, debugging) has its own section in this track.

## What is Fargate? {basic}

**In one line:** Fargate runs your container, and you don't have to manage any machine. It works with both ECS (Elastic Container Service) and EKS (Elastic Kubernetes Service).

**Use it when** the team does not want to patch the servers or decide their size, or when the load is not regular.

**What it costs you:**
- **Price:** each CPU and GB costs more than on EC2 (Elastic Compute Cloud, a server you rent), if you use that server fully.
- **Start time:** it starts slower, because there is no ready machine with your image already downloaded.
- **Control:** you get less control. For example, EKS on Fargate does not support DaemonSets or GPUs (Graphics Processing Units).

## When would you use Lambda, and when not? {intermediate}

Also asked: What is a cold start?

**In one line:** Lambda is good for short work that starts on an event, when the traffic is not regular. It is not good for long work, for constant traffic, or when every millisecond matters.

**Good uses:** create a thumbnail when a file comes to S3 (Simple Storage Service), handle a webhook, read messages from a queue in SQS (Simple Queue Service), or run a clean-up every night.

**Not good for:** work longer than 15 minutes, a busy API with constant traffic (a container is usually cheaper), WebSocket servers that keep connections open, or a lot of data kept in memory.

**Cold start:** sometimes there is no ready copy of your function. Then AWS creates a new copy, loads your code and runs the setup code, and only after that it handles the event. This can add from about a hundred milliseconds to more than one second. To reduce it, make the bundle smaller and do less work at the start. Or use provisioned concurrency, which keeps some copies ready, but you pay for it.

```ts
const db = createClient();            // runs once per warm copy, then gets reused

export const handler = async (event) => {
  return db.query(/* … */);           // runs for every event
};
```

**The database problem:** if 500 functions run at the same time, they can open 500 database connections, and Postgres can go down. To avoid it, put RDS Proxy between them (RDS means Relational Database Service, AWS's managed databases), or limit how many functions can run at the same time.

**When not to use it:** for a service that is busy all the time, for work longer than 15 minutes, or when a cold start is too slow for the user. Containers are a better choice there.

## Traffic to your service doubles. How does it scale on AWS? {advanced}

**Answer layer by layer, and say what can break in each layer:**

1. **Pods or tasks:** an autoscaler adds more copies based on CPU. It is better to use something closer to the user, like requests per pod or the number of messages in the queue.
2. **Machines:** if there is no space for the new pods, they stay in `Pending`. Then the node autoscaler adds an EC2 (Elastic Compute Cloud) server. This takes a minute or more, so keep some extra space ready.
3. **Database:** usually this breaks first. If there are 20 pods and each has a pool of 20, that is 400 connections. So first make the pools smaller, then add a pooler, then cache the data that is read often, and then add read replicas.
4. **Other services you call:** they have rate limits. Those limits do not increase because your traffic increased.

**A strong last line:** "Adding more app servers is easy, because they don't keep any data. Before I increase the maximum, I would check what the extra copies will do to the database."

## Your service is slow on AWS. How do you find out why? {advanced}

**Start from the user side and go inside step by step. Measure first, and change things only after that:**

1. **Is everything slow, or only one endpoint?** Check the p95 and p99 latency of each route in the APM (Application Performance Monitoring) tool, not the average. p95 and p99 mean the 95th and 99th percentile. They show the slowest 5% and 1% of requests.
2. **What changed?** Check for a deployment, a config change or a sudden increase in traffic. Compare the graph with the deployment time.
3. **Where is the time going?** A trace shows how much time is spent in our code, in the database and in outside calls.
4. **Does the container have enough resources?** If the CPU limit is reached, everything becomes slow but there are no errors. If the memory is near the limit, garbage collection runs a lot, and then the container is `OOMKilled` (killed because it is Out Of Memory).
5. **Is it waiting for the database?** Check the slow queries, the number of connections, and whether requests are waiting to get a connection from the pool.

**Then say what you will do:** if a deployment caused it, roll back first, and find the exact reason after that. First bring the service back to normal, then investigate.
