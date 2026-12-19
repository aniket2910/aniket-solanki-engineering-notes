---
title: Docker, Images & Container Registries
summary: Containers vs VMs, images and layers, writing a good Dockerfile (multi-stage, caching, small images), registries and tags, and the questions interviewers use to check you really ship containers.
category: Compute & Services
order: 43
---

## The problem before containers

Shipping software used to mean: "it works on my machine", then it breaks on the server, because the server has a different Node version, a different OpenSSL, a missing system library, or another app that needs a conflicting version of the same dependency.

| Era | How apps were shipped | Problem |
|---|---|---|
| Bare metal | Install the app and its dependencies directly on a shared server | Dependency conflicts between apps, snowflake servers nobody can rebuild |
| **Virtual machines** (2000s) | Each app gets a whole guest OS on a hypervisor | Isolation solved, but each VM boots a full OS: GBs of disk, minutes to start, and RAM wasted on duplicate kernels |
| Configuration management (Chef, Puppet) | Scripts converge servers to a described state | Still mutable servers that drift over time |
| **Containers** (Docker, 2013) | Package the app **with its entire userland** (runtime, libraries, files) into an image that runs as an isolated process on any Linux kernel | — |

The Linux pieces already existed (chroot since 1979, namespaces and cgroups by 2008, LXC). Docker's contribution was a **developer experience**: a simple `Dockerfile`, a layered image format, and a registry to `push` and `pull` images. The image became **the** unit of deployment: build once, run identically on a laptop, in CI and in production.

## What a container is

A **container** is a process isolated with Linux **namespaces** (its own view of processes, network, filesystem) and limited with **cgroups** (CPU, memory). It shares the host kernel.

| | Container | Virtual machine |
|---|---|---|
| Isolation | Process-level, shared kernel | Full OS, hypervisor |
| Startup | Milliseconds–seconds | Tens of seconds–minutes |
| Size | MBs | GBs |
| Density | Many per host | Fewer per host |
| Use | Packaging and running services | Strong isolation, different OS kernels |

### How the isolation actually works

A container isn't a mini-VM. It's an **ordinary Linux process** that the kernel shows a restricted view of the system:

| Kernel feature | What it isolates or limits | Effect inside the container |
|---|---|---|
| **PID namespace** | Process IDs | Your app sees itself as PID 1 and can't see host processes |
| **Network namespace** | Interfaces, IPs, ports | The container has its own IP and port space; `-p 8080:3000` maps a host port into it |
| **Mount namespace** | Filesystem view | It sees the image's filesystem as `/` |
| **UTS / IPC / user namespaces** | Hostname, shared memory, user IDs | Its own hostname; root inside can be mapped to an unprivileged user outside |
| **cgroups** | CPU, memory, I/O amounts | `--memory=512m`: exceed it and the kernel's OOM killer kills the process (what Kubernetes reports as **OOMKilled**) |
| **Union filesystem (overlayfs)** | Stacks read-only image layers plus one writable layer | Many containers share the same base layers on disk |

**Shared kernel** is the key trade-off: it's why containers start in milliseconds and pack densely, and also why isolation is weaker than a VM's. A kernel vulnerability affects every container on the host. Multi-tenant platforms that run untrusted code add sandboxes such as gVisor or Firecracker microVMs.

### PID 1 and signals

Your process runs as **PID 1** inside the container, and PID 1 is special in Linux: it gets no default signal handlers, and it's responsible for reaping zombie child processes. That's why:

- `CMD npm start` (shell form) puts a shell at PID 1 that **doesn't forward SIGTERM**, so your app never hears the stop signal and is SIGKILLed after the grace period, cutting off in-flight requests.
- Use the exec form `CMD ["node", "dist/main.js"]`, handle `SIGTERM` (stop accepting requests, finish in-flight ones, close DB pools, exit), or use a tiny init like `tini` (`docker run --init`).

## Images and layers

- An **image** is a read-only stack of **layers**, each produced by a Dockerfile instruction. A **container** is an image plus a thin writable layer.
- Layers are **cached and shared**: if `package.json` didn't change, the `npm ci` layer is reused.
- Order instructions from **least to most frequently changing** so caching works.

## A good Node.js Dockerfile

```dockerfile
# --- build stage ---
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci                      # cached unless dependencies change
COPY . .
RUN npm run build && npm prune --omit=dev

# --- runtime stage ---
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node                       # don't run as root
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

- **Multi-stage builds:** compilers and dev dependencies stay in the build stage; the final image only has what runs.
- **`.dockerignore`** keeps `node_modules`, `.git`, secrets out of the build context.
- **Non-root user**, minimal base image (alpine/distroless), pinned versions.
- **One process per container**; handle SIGTERM for graceful shutdown (use `CMD ["node", …]` exec form so signals reach Node).
- **Config via environment variables**, never baked-in secrets.

## Registries and tags

- A **registry** stores images: Docker Hub, GitLab Container Registry, Amazon ECR, GCR. Private registries need credentials to pull.
- Image reference: `registry/namespace/name:tag` or `@sha256:digest`.
- **Tags are mutable pointers; digests are immutable.** Deploy by commit-SHA tag or digest, not `latest`.
- Scanning images for vulnerabilities and signing them are common registry features.

## Docker Compose

A `docker-compose.yml` declares several containers and how they connect, for **local development and CI integration tests**:

```yaml
services:
  api:
    build: .
    ports: ["3000:3000"]
    environment: { DATABASE_URL: postgres://app:app@db:5432/app }
    depends_on: { db: { condition: service_healthy } }
  db:
    image: postgres:16
    environment: { POSTGRES_USER: app, POSTGRES_PASSWORD: app, POSTGRES_DB: app }
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck: { test: ["CMD", "pg_isready", "-U", "app"], interval: 2s }
volumes: { pgdata: {} }
```

- Services reach each other **by name** (`db:5432`) on a private network that Compose creates. That's container DNS, the same idea as Kubernetes Service names.
- **Why it matters:** dev/prod parity. Integration tests run against the *same* Postgres major version as production, not an in-memory fake.
- It's **not a production orchestrator.** It runs on one host, with no rescheduling when a machine dies and no rolling deploys across nodes. That's what Kubernetes or ECS add ([Kubernetes](/fundamentals/kubernetes-essentials)).

## Interview questions

### Q: Why did containers replace VMs as the unit of deployment?
A container packages the app with its whole userland but shares the host kernel, so it's megabytes instead of gigabytes and starts in milliseconds instead of minutes. The image is immutable and runs identically on a laptop, in CI and in production. VMs are still used underneath (EKS nodes are EC2 VMs) for stronger isolation.

### Q: What actually limits a container's memory, and what happens when it's exceeded?
A cgroup memory limit set by the runtime (from `--memory` or the Kubernetes limit). When the process exceeds it, the kernel's OOM killer terminates it, which Kubernetes reports as OOMKilled and then restarts. Node also needs `--max-old-space-size` set below the limit, or V8 won't know it should collect garbage sooner.

### Q: What's the difference between an image and a container?
An image is the immutable template (layers); a container is a running instance of it with its own writable layer. You can run many containers from one image.

### Q: How do you make Docker builds fast?
Order Dockerfile steps so rarely-changing layers come first (copy `package*.json` and install before copying source), use a `.dockerignore`, multi-stage builds, and registry/CI layer caching.

### Q: How do you make an image small and secure?
Multi-stage builds, minimal base images, production dependencies only, non-root user, no secrets in layers (they persist in history even if deleted later), and vulnerability scanning.

### Q: Why does my container take 30 seconds to stop?
The process isn't handling SIGTERM — often because it's started via a shell (`CMD npm start`) that doesn't forward signals — so Docker waits for the timeout and sends SIGKILL. Use the exec form and handle SIGTERM.

### Q: Where does data go when a container is deleted?
The writable layer is deleted with it. Persist data in volumes or, better for services, in external stores (databases, object storage) — containers should be disposable.

## Interview soundbites

- "Containers share the host kernel; that's why they start in milliseconds."
- "Multi-stage build, non-root user, SHA-tagged image pushed to a private registry."
- "Containers are cattle, not pets — state lives outside them."
- "Secrets never go into image layers. Layers are forever, even after a later `rm`."

## Common misconceptions

| Misconception | Reality |
|---|---|
| "A container is a lightweight VM." | It's a process with namespaces and cgroups on a shared kernel. There's no guest OS. |
| "Deleting a secret in a later layer removes it." | Earlier layers keep it, and anyone with the image can extract it. Use build secrets or runtime injection. |
| "`latest` is the newest image." | It's just a tag name someone moved last. Deploy immutable SHA tags or digests. |
| "Docker Compose is fine for production." | It runs on one host with no failover or rolling updates. Use an orchestrator. |
| "Containers are secure by default." | Shared kernel, root by default. Run as non-root, drop capabilities, scan images. |

## Further reading

- Docker documentation: Dockerfile best practices, multi-stage builds, Compose.
- Liz Rice, *Container Security*: namespaces, cgroups and isolation explained from first principles.
- Related: [Kubernetes](/fundamentals/kubernetes-essentials), [From commit to production](/fundamentals/from-commit-to-production), [CI/CD](/fundamentals/ci-cd-gitlab).
