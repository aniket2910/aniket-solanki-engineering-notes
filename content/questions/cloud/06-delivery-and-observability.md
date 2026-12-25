---
title: CI/CD, Terraform and observability
summary: How code gets from a merge request to production, what GitLab CI does, what Terraform is for, deployment strategies, and how to know a service is healthy with metrics, logs, traces and alerts.
---

## Walk me through how your code reaches production {basic}

Also asked: What is CI/CD?

**In one line:** CI (Continuous Integration) builds and tests every change automatically. CD (Continuous Delivery or Deployment) takes the result to staging and production, in the same way every time.

```
merge request → lint, type-check, tests → review → merge
   → build the Docker image, tagged with the commit SHA
   → push to the registry → deploy to staging → check
   → deploy the same image to production → watch the graphs
```

The commit SHA is Git's unique ID for a commit. SHA means Secure Hash Algorithm, and it creates a fingerprint of the content.

**A good phrase to use:** "build once, deploy many". The image that we tested in staging is the same image that goes to production. Only the configuration is different. If you build again for production, you are releasing something that nobody has tested.

**Delivery vs deployment:** in continuous *delivery*, every merge is ready to go live, but a person clicks the button. In continuous *deployment*, it goes live automatically, without any click.

**If another team manages the pipeline where you work:** explain the full flow first, and then say clearly which stages were yours.

## How does a GitLab CI pipeline work? {intermediate}

**In one line:** GitLab CI (Continuous Integration) runs your checks and builds automatically. You write a `.gitlab-ci.yml` file in the repo. It has a list of jobs, divided into stages, and machines called runners run each job in a new container.

```yaml
stages: [test, build, deploy]

test:
  stage: test
  image: node:24-slim
  cache: { key: { files: [package-lock.json] }, paths: [.npm/] }
  script:
    - npm ci --cache .npm
    - npm run lint && npm test

build:
  stage: build
  script: [./scripts/build-and-push.sh "$CI_COMMIT_SHA"]
  rules: [{ if: '$CI_COMMIT_BRANCH == "main"' }]

deploy_production:
  stage: deploy
  script: [./scripts/deploy.sh production "$CI_COMMIT_SHA"]
  environment: production
  rules: [{ if: '$CI_COMMIT_BRANCH == "main"', when: manual }]
```

- **Stages** run one after the other. The jobs inside one stage run in parallel. With `needs`, a job can start earlier.
- **Cache vs artifacts:** cache makes the next pipelines faster, but it may not always be there. Artifacts are the output of one job, and they are given to the later jobs.
- **Secrets** are saved as CI variables that are masked and protected. A better way is OIDC (OpenID Connect). With it, the job gets AWS credentials for a short time, so no keys are stored.

**"The pipeline takes 25 minutes. What do you do?"** First, find the slowest job. Then cache the dependencies, divide the tests into parallel jobs, and run the quick checks first. Also, don't run the full end-to-end tests on every push.

## Rolling vs blue-green vs canary {intermediate}

| | How it works | Good | Cost |
|---|---|---|---|
| **Rolling** | Replace a few pods at a time | No extra servers needed, and it is the default in Kubernetes | Old and new versions run together. To undo it, you need one more rollout |
| **Blue-green** | Two full environments, and you move all the traffic at one time | You can go back immediately | You need double the servers for some time |
| **Canary** | Send 5% of the traffic to the new version, check, then increase | If the release is bad, only a few users are affected | You need good metrics and a way to divide the traffic |

**Feature flags are the fourth option, and many times the best answer:** deploy the code with the feature turned off. Then turn it on for a few users. If there is a problem, turn it off in a few seconds, without a deployment. So *deploying* the code and *releasing* the feature become two separate steps. Remove the old flags later, or there will be too many of them.

## What is Terraform, and why do teams use it? {basic}

**In one line:** with Terraform, you write your infrastructure in files. Terraform then finds what it has to create, change or delete to match those files. This is called IaC (Infrastructure as Code).

**The problem:** if someone creates a server by clicking in the AWS console, there is no history and no review. And nobody can create exactly the same server again.

```hcl
resource "aws_s3_bucket" "uploads" {
  bucket = "course-uploads-prod"
}
```

**The flow:** `terraform plan` shows what will change. A person reviews it like code. Then `terraform apply` makes the change.

**Three words that you will hear:**
- **State:** Terraform's own record of what it has created. It is kept in shared storage with a lock, so two people cannot apply at the same time.
- **Drift:** someone changed a thing by hand, so the real setup and the files do not match. `plan` shows this.
- **Module:** a block that you can use again, like a function.

**If you have not written it:** say so in one line, and then show that you can read a plan: what will be created, what will change, and what will be destroyed.

## How do you know your service is healthy? {intermediate}

Also asked: What do you monitor? / Metrics vs logs vs traces?

**In one line:** metrics tell you that something is wrong, traces tell you where, and logs tell you why.

**Four things to watch in any service:**
- **Latency:** check p95 and p99, not the average. They mean the 95th and 99th percentile, so they show the slowest 5% and 1% of requests.
- **Traffic:** how many requests are coming.
- **Errors:** how many requests are failing.
- **Saturation:** how full the memory, CPU and connection pools are.

**For a background job, watch different things:** the time since the last successful run, the number of rows processed, the failures, and how much work is still waiting. If a cron job stops silently, it does not show any error.

| Tool | The question it answers |
|---|---|
| New Relic (APM, Application Performance Monitoring) | Which endpoint is slow? Is it because of the code, the database or another service? |
| Grafana | How does this change over time? It only draws the graphs. The data is stored somewhere else, like Prometheus |
| OpsGenie | Who gets the alert, and who is next if that person does not answer? |
| Structured logs | What exactly happened in this one request? |

**A recent change to know:** Atlassian stopped selling OpsGenie to new customers in 2025, and the support ends in April 2027. They are moving people to Jira Service Management. If someone asks what you would use today, say PagerDuty, Grafana's on-call tools or Jira Service Management.

## What makes a good alert? {intermediate}

**In one line:** a good alert comes only when users are affected, and when a person can do something about it now.

- **Alert on what the user feels:** "2% of requests are failing for 5 minutes", not "CPU is at 80%". If the CPU is high but the users are happy, it is not an emergency.
- **Add a time condition,** so nobody wakes up because of a problem of one second.
- **Add a link to a runbook:** it should say what the alert means, and the first three things to check.
- **Call or ticket:** wake someone up only if it cannot wait until morning. "The disk will be full in 10 days" is a ticket.

**Too many alerts (alert fatigue):** if most alerts don't need any action, people stop reading them. Then they also miss the real one. If an alert was ignored three times, fix it or delete it.

## Production is broken after a deploy. What do you do? {advanced}

**Say it in this order. The interviewer is checking the order:**

1. **Check the impact.** Who is affected, how badly, and since when?
2. **Inform people.** Accept the alert, and write in the incident channel.
3. **Bring the service back first.** The problem started just after a deployment, so roll back or turn off the flag. Don't debug in production while users are waiting.
4. **Check that it worked,** on the same graph where you saw the problem.
5. **Then find the reason,** using the logs and traces from that time.
6. **Write a review without blaming anyone:** what happened, why the tests did not catch it, and one or two changes that can stop it next time.

**"What if rolling back isn't possible?"** For example, a migration has already run. Then make the smallest safe fix and deploy it, or turn off the feature. This is the reason why migrations should also work with the previous version of the code.
