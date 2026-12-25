---
title: Docker
summary: Images, containers and layers, a production Node.js Dockerfile explained line by line, small and safe images, memory limits, signals, and the debugging questions that show you really ship containers.
---

## What is Docker, and what problem does it solve? {basic}

**In one line:** Docker puts your app, its runtime and its libraries into one image. This image runs in the same way on every machine.

**The problem:** "it works on my machine". For example, your laptop has Node 24 and the server has Node 20, or one system library is missing on the server. With Docker, you ship the full environment, not only the code.

**If you know JavaScript:** `package-lock.json` fixes the versions of your npm packages, so everyone gets the same ones. A Docker image does the same for everything below npm also: Node itself, the system libraries and the files.

**How a team uses it:** a developer writes the Dockerfile. CI (Continuous Integration, the automatic build and test) builds the image one time and pushes it to a registry. Then the same image runs in staging, and after that in production.

## Image vs container {basic}

**In one line:** an image is a template that you cannot change. A container is a running copy of that image.

**If you know JavaScript:** an image is like a class, and a container is like an instance. From one image you can create many containers.

A container adds a thin layer on top of the image where it can write files. If you delete the container, this layer is also deleted. So if some data is important, keep it in a volume, in a database or in S3 (Simple Storage Service, AWS's file store).

## Container vs virtual machine {basic}

**In one line:** a VM (Virtual Machine) has its own full operating system. A container is a normal process that uses the kernel of the host machine, but it sees only its own files, network and processes.

| | Container | VM (Virtual Machine) |
|---|---|---|
| What is inside | App and libraries | App, libraries and a full operating system |
| Start time | Around a second or less | Tens of seconds or more |
| Size | Tens to hundreds of MB | GBs |
| Isolation | Weaker, because the kernel is shared | Stronger |

**How the isolation works:** Linux has two features for this. **Namespaces** limit what the process can *see*. **Cgroups** limit what it can *use*, like CPU and memory.

**Follow-up: "Then how does Docker run on a Mac?"** Docker Desktop runs a small Linux VM, and the containers run inside it.

## Write a production Dockerfile for a Node.js app and explain each line {intermediate}

```dockerfile
# Stage 1: build, with all the tools
FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# Stage 2: only what runs
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

**Why each line is there:**
- **`package*.json` is copied before the source code:** Docker caches each step. The code changes every day, but the dependencies change rarely. So if we install first, most builds can skip the install step.
- **`npm ci`, not `npm install`:** it installs exactly what is in the lockfile. If the lockfile does not match `package.json`, it fails.
- **Two stages:** TypeScript, the test tools and the source code stay in the first stage. So the final image is smaller, and an attacker has fewer things to use.
- **`USER node`:** the default user is root. If someone breaks into the app, they should not get root access in the container.
- **`CMD` as an array:** Node becomes the main process, so it gets the stop signal. With `CMD npm start`, there are other processes in between, and Node may never get the signal.
- **`EXPOSE`** is only documentation. It does not open the port.

**Also needed:** a `.dockerignore` file with `node_modules`, `.git` and `.env`. Then the build is fast, and secrets are not copied into the image.

## What are layers, and how does caching work? {intermediate}

Also asked: Your Docker build takes 10 minutes. How do you speed it up?

**In one line:** `RUN`, `COPY` and `ADD` each create one layer. Docker uses the cached layer again until something changes. After the first change, all the steps below it run again.

**So write the file in this order, from things that change rarely to things that change often:** base image, system packages, dependency files, install, source code, build.

**If the build is slow, check in this order:**
1. Is `COPY . .` above the install step? Then every code change installs everything again.
2. Is there a `.dockerignore`? Without it, `node_modules` and `.git` are sent to Docker in every build.
3. Does CI (Continuous Integration, the automatic build) start with an empty cache? CI machines are often new, so they have no cache. Pull the cache from the registry.
4. Can some steps run in parallel? BuildKit can build stages at the same time if they don't depend on each other.

## Your image is 1.5 GB. How do you make it smaller? {intermediate}

1. **First check what is big:** `docker history <image>` shows the size of each layer.
2. **Use a multi-stage build,** so the build tools are not in the final image.
3. **Use a smaller base image:** `node:24-slim` and not the full image.
4. **Install only the production dependencies.**
5. **Clean up in the same `RUN` step.** If you delete files in a later layer, they are hidden, but the image size does not reduce.

**"Why not alpine? It's the smallest."** Alpine uses a different C library, musl, and not glibc. Most apps work fine. But some packages have native binaries, like image processing or some database drivers. These can fail or may need compiling. So `slim` is a safer default. You can use alpine after you test it.

**Why size matters:** new pods start faster because they download less. Also, fewer packages means fewer security alerts.

## How do you handle secrets in Docker? {intermediate}

**In one line:** never put a secret in the image. Give it when the container runs, from a secret store.

**A trap that interviewers like to ask:**

```dockerfile
COPY .env .
RUN ./setup.sh && rm .env     # still in the image: the COPY layer keeps the file
```

Layers are permanent. Anyone who can pull the image can open the earlier layer and read the file. The values of `ARG` and `ENV` are also visible in the image history or config.

**If the build itself needs a secret,** like a private npm token, use a build secret. It is available only for that one step, and it is never saved in the image:

```dockerfile
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci
```

**If a secret is already in an image:** change the secret. Deleting the image is not enough, because someone may have already pulled it.

## Your container gets killed with exit code 137. What happened? {advanced}

Also asked: What is OOMKilled (Out Of Memory)? / Node heap limit vs container memory limit?

**In one line:** 137 means the process got SIGKILL, the "kill" signal that stops a process immediately (128 + 9). Most of the time, it happens because the container used more memory than its limit.

**There are two different limits, and you should know which one you reached:**

| | Heap limit of Node | Memory limit of the container |
|---|---|---|
| Where it is set | `--max-old-space-size` | Docker or Kubernetes |
| What you see | "JavaScript heap out of memory" with a stack trace, usually exit code 134 | No message from the app, exit code 137, `OOMKilled` |
| What it includes | JavaScript objects | Everything: heap, Buffers, native memory, threads |

**Keep the heap limit lower than the container limit,** around 75% of it. Then Node cleans the memory more often. And if it still fails, you get a clear error message, and the container does not just disappear.

**Usually the real reason is not a small limit.** The real reason is memory that increases with the input. For example, loading 10,000 rows at one time, reading a full file, a cache without a limit, or `Promise.all` on everything. If you give more memory, the problem only comes later. To fix it, process the data in fixed-size batches, or use streams.

## Your container takes exactly 10 seconds to stop. Why? {advanced}

Also asked: How do you shut down a Node.js container gracefully?

**In one line:** the app does not handle SIGTERM (the "terminate" signal, a polite request to stop). So Docker waits for 10 seconds, and then it kills the app.

**There are two possible reasons:**
- The process was started through a shell or npm, and that does not pass the signal to Node.
- The code does not listen for the signal. In a container, Node runs as process number 1. For process number 1, the normal behaviour of "stop on SIGTERM" does not work, so you have to handle it in the code.

```ts
process.on('SIGTERM', () => {
  server.close(async () => {        // stop taking new requests, finish current ones
    await pool.end();               // then close database connections
    process.exit(0);
  });
});
```

**Why it matters:** every deployment stops the old containers. If you don't handle the signal, some users will get an error in the middle of their request on each release.

## Two containers can't reach each other. How do you debug it? {advanced}

**Most common reason:** the app is calling `localhost`. Inside a container, `localhost` means the same container. It is not your laptop, and it is not the other container.

**Check these things:**
1. **Use the service name.** In Docker Compose, containers on the same network can call each other by name: `postgres://db:5432`, not `localhost:5432`.
2. **Are they on the same network?** Containers on different Docker networks cannot see each other.
3. **Is the port correct?** Between containers, use the port inside the container, not the published port. If the mapping is `8080:3000`, the other container should use `3000`.
4. **Is the app listening on all interfaces?** If the app listens on `127.0.0.1`, nobody outside the container can reach it. Use `0.0.0.0`.
5. **Is it ready?** `depends_on` waits only until the container starts, not until the app is ready. Add a health check with `condition: service_healthy`, and also retry the connection in the app.

**Useful commands:** `docker logs <name>`, `docker exec -it <name> sh`, `docker inspect <name>`.

## What is a registry? Why not deploy the `latest` tag? {intermediate}

**In one line:** a registry stores images, like npm stores packages. Examples are Docker Hub, Amazon ECR (Elastic Container Registry) and GitLab's registry. `latest` is only a label, and tomorrow it can point to a different image.

**What goes wrong with `latest`:** if two pods start at different times, they may run different code. Nobody can say which version is in production. And if you want to roll back, there is no clear version to go back to.

**What to do:** tag the image with the commit SHA, which is Git's unique ID for that commit (`api:7c21f9e`). SHA means Secure Hash Algorithm, and it creates a fingerprint of the content. Now the tag tells you exactly which code is running. To roll back, you deploy the previous tag. If you want a stronger guarantee, deploy by digest (`@sha256:…`), because a digest can never point to another image.
