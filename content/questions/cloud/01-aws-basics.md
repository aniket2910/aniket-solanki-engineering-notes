---
title: AWS basics and who owns what
summary: What the cloud gives you, regions and availability zones, the network in one picture, IAM roles, managed services, shared responsibility, and how to talk about AWS when a platform team ran it.
---

## What is AWS, and why do companies use it instead of their own servers? {basic}

**In one line:** AWS (Amazon Web Services) gives you computers, storage, databases and networking on rent. You create them through an API in a few minutes, and you pay only for what you use.

**Picture it:** think about electricity at home. You don't buy your own generator. You take electricity from the grid, you use more on a hot day, and you pay the bill for what you used. AWS is the same, but for servers.

**The services a full-stack developer uses:**

| Need | AWS service | Without AWS, you would use |
|---|---|---|
| Run code on a machine | EC2 (Elastic Compute Cloud) | A physical server |
| Run containers | EKS (Elastic Kubernetes Service) or ECS (Elastic Container Service) | Docker on your own machines |
| Run one function when an event comes | Lambda | A small service that is always running |
| Store files | S3 (Simple Storage Service) | A disk or a file server |
| Relational database | RDS (Relational Database Service) | Postgres that you install and back up yourself |
| Store passwords and keys | Secrets Manager | `.env` files |
| Keep work in a queue | SQS (Simple Queue Service) | RabbitMQ on your own server |
| Decide who can do what | IAM (Identity and Access Management) | Shared passwords |

**What the names tell you:** in Amazon's names, *Elastic* means it can grow and shrink when you need it. *Simple* means you just use it, and there is no server to manage. Lambda and Secrets Manager are only names, not short forms.

**Also say the trade-off:** managed services cost more, and it becomes harder to move to another provider. But your team does not have to do patching, backups and failover.

## What is the difference between a region and an availability zone? {basic}

Also asked: How do you make an application highly available on AWS?

**In one line:** a region is a place in the world, like Mumbai (`ap-south-1`). An availability zone (AZ) is one or more separate data centres inside that region, with its own power and network.

**Why it matters:** one data centre can lose power. If your app runs in two or three AZs, the users will not notice it. The AZs in one region are close to each other (a few milliseconds), so a database can be copied between them at the same time as the write.

**What "highly available" means in practice:**
- The app pods run in at least two AZs. A load balancer in front checks their health.
- The database is Multi-AZ. This means there is a standby database in another zone, and it takes over automatically.
- No important data is kept inside one server, so any copy of the app can handle any request.

**Follow-up: "What if the whole region goes down?"** Multi-AZ does not help in this case. You need a second region with a copy of the data, and that costs much more. So the business has to decide two things. How long can we be down? This is called RTO (Recovery Time Objective). And how much data can we lose? This is called RPO (Recovery Point Objective).

## Walk me through how a request reaches your code on AWS {intermediate}

Also asked: Explain VPC, public subnet and private subnet.

Two short forms in this picture: DNS (Domain Name System) changes a name into an address. RDS (Relational Database Service) is a database that AWS runs for you.

```
browser
  → Route 53 (DNS: name to address)
  → Application Load Balancer      public subnet   (reachable from the internet)
  → your container / pod           private subnet  (reachable only from inside)
  → RDS Postgres, Redis            private subnet  (accepts only the app)
```

**The words you need:**
- **VPC (Virtual Private Cloud):** your own private network inside AWS.
- **Public subnet:** a part of the network that is connected to the internet through the internet gateway. Only load balancers and NAT gateways (explained below) should be here.
- **Private subnet:** nobody on the internet can open a connection to it. Apps and databases are kept here.
- **NAT (Network Address Translation) gateway:** it lets private servers call *out*, for example to a payment API. But nobody from outside can call them.
- **Security group:** a firewall on each resource. The good way is to give access by group: "the database accepts port 5432 only from the security group of the app". This is better than allowing a range of IP (Internet Protocol) addresses. Such a range is written in CIDR (Classless Inter-Domain Routing, pronounced "cider") format, like `10.0.0.0/16`.

**Why interviewers ask this:** they want to know if you understand where your service runs. If you can draw these four steps and say what each one protects, that is enough for an application engineer.

**How it helps in debugging:**
- The connection *times out*: usually a network problem, like the security group or the route.
- The connection is *refused*: you reached the machine, but nothing is running on that port.
- *Authentication failed*: the network is fine, but the username or password is wrong.

## What is IAM? Role vs user vs policy {intermediate}

**In one line:** IAM (Identity and Access Management) decides who can do which action on which AWS resource.

- A **policy** is the rule.
- A **user** is a permanent identity.
- A **role** is a temporary identity. A person or a service takes it when needed.

**Picture it:** a user is like an employee ID card. A role is like a visitor pass. Only allowed people can take it, it opens only some doors, and it expires after some time.

```json
{
  "Effect": "Allow",
  "Action": ["s3:GetObject", "s3:PutObject"],
  "Resource": "arn:aws:s3:::course-uploads-prod/*"
}
```

This policy allows reading and writing files in one S3 (Simple Storage Service) bucket. The `arn:` line is an ARN (Amazon Resource Name). It is the unique full name of one thing in AWS.

**How your app should get access:** use a role. Never put access keys in the code. The AWS SDK (Software Development Kit) is the library that your code uses to call AWS. It finds the temporary credentials of the role automatically, so there is no secret in the code:

```ts
const s3 = new S3Client({ region: 'ap-south-1' });   // no keys here, and that is the point
```

- On EC2 (Elastic Compute Cloud, a virtual server), the role is attached to the server.
- On ECS (Elastic Container Service, AWS's own way to run containers), it is called the **task role**.
- On EKS (Elastic Kubernetes Service, Kubernetes managed by AWS), a Kubernetes service account is connected to a role. This is done by IRSA (IAM Roles for Service Accounts) or EKS Pod Identity.

**Rules to know:** by default, everything is denied. An `Allow` gives access. If there is a `Deny` anywhere, it always wins.

**Follow-up: "Your service gets AccessDenied from S3. What do you check?"**
1. Which role is the service really using?
2. Does the policy of that role allow this action on this exact resource? `bucket` and `bucket/*` are two different resources.
3. Is the bucket policy denying it?
4. Is the file encrypted with a KMS (Key Management Service) key that the role cannot use?

## What is the shared responsibility model? {basic}

**In one line:** AWS protects the cloud itself: the buildings, the hardware, and the inside of the managed services. You protect what you put in it: access rules, data and code.

| | EC2 (Elastic Compute Cloud, a server) | RDS (Relational Database Service) | S3 (Simple Storage Service, files) |
|---|---|---|---|
| Hardware | AWS | AWS | AWS |
| Operating system patching | You | AWS | AWS |
| Database engine patching | You | AWS, in the maintenance time you choose | Not needed |
| Who can access it | You | You | You |
| Your data and queries | You | You | You |

**Remember this:** "managed" does not mean that AWS takes care of your access rules. Most data leaks in the cloud happen because of public buckets, too many permissions, or leaked keys. All three are the customer's responsibility.

## IaaS vs PaaS vs SaaS, with an example of each {basic}

- **IaaS (Infrastructure as a Service):** you rent the machines. You manage the OS (operating system) and everything above it. Example: EC2 (Elastic Compute Cloud), the virtual servers of AWS.
- **PaaS (Platform as a Service):** you give your code or container, and the platform runs it. Examples: Elastic Beanstalk, Heroku.
- **SaaS (Software as a Service):** a ready product, and people just log in and use it. Examples: Gmail, Jira.

**Where do managed services come?** RDS (Relational Database Service, databases run by AWS) and EKS (Elastic Kubernetes Service, Kubernetes managed by AWS) are between IaaS and PaaS. You don't manage the servers below them, but you still choose the size and the settings.

**A good follow-up answer:** "A normal product is SaaS for its users. Internally, it is built on IaaS and managed services."

## Your company had a platform team. How do you answer "how much AWS have you done?" {intermediate}

Also asked: Did you set up the infrastructure yourself? / What was your role versus DevOps?

**What they are testing:** three things. Are you honest? Do you know which part was yours? Can you work without the platform team?

**How to answer:**

1. **Say the split in one sentence, as a normal thing.** "[Team] owned [infrastructure]. I owned [application part]."
2. **Then directly say what you did.** One real example for each service is better than a list of names.
3. **Explain how the two teams worked together.** The platform team cannot guess what a service needs, so the developer has to tell them.
4. **Say the gap one time, and end with what you can do.** "I have not done [X] in production. I understand [how it works], and I would start with [first step]."

**What a developer tells the platform team:**

| The platform team asks | What a good developer answers |
|---|---|
| How much memory and CPU? | The real usage at normal time and at peak time, not a guess |
| How many copies? | Requests per second, and how many one pod can handle |
| How do we know it is healthy? | A readiness endpoint, and what it checks |
| What does it need to connect to? | Database, topics, buckets, outside APIs |
| Which secrets? | The names and who reads them. Never write the values in a ticket |
| What access does it need? | Only what is needed: read this bucket, write to that schema |
| What if it fails? | Is it safe to restart, and who gets the alert |

**Two mistakes to avoid:** the first is saying "I built the cluster", and then failing the next question. The second is saying "DevOps did everything", and then there is nothing to discuss. The truth is between these two, and it is a good answer.

## How do you keep an AWS bill under control as a developer? {advanced}

**In one line:** know which of your choices cost money, and check them before you ask for a bigger machine.

- **Ask only for what you use:** if a pod asks for 2 GB and uses only 300 MB, the remaining memory is wasted.
- **NAT traffic:** private servers call the outside world through a NAT (Network Address Translation) gateway, and it charges for each GB. By default, calls to S3 (Simple Storage Service) from a private subnet also go through it. An S3 gateway endpoint is free and avoids this cost.
- **Logs:** debug logs in production are also charged per GB. Set the correct log level, and delete old logs after some days.
- **Old data in S3:** lifecycle rules can move it to cheaper storage or delete it. They can also delete multipart uploads that were never finished.
- **Traffic between zones:** traffic between AZs (Availability Zones, separate data centres in a region) is also charged. If two services talk to each other a lot, the cost increases.

**A good example to give:** an image service that resizes the same picture on every request. Saving the resized copy once costs less than adding servers.
