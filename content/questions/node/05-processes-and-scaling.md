---
title: Processes, threads and scaling
summary: exec, execFile, spawn and fork, the cluster module, worker threads, how V8 runs code, memory leaks, and scalable architecture.
---

## What is the difference between exec, execFile, spawn and fork? {intermediate}

Also asked: What is the difference between spawn and fork?

**In one line:** all four start a child process; `spawn` streams the output of any command, `exec` runs a command in a shell and buffers the output, `execFile` runs a program directly without a shell and buffers, and `fork` starts another Node script with a built-in message channel.

| | Shell | Output | Best for |
|---|---|---|---|
| `spawn` | No (unless `shell: true`) | Streams | Long-running or large output (ffmpeg, builds) |
| `exec` | Yes | Buffered (1 MB default limit) | Short shell commands with pipes or globs |
| `execFile` | No | Buffered | Running a binary with arguments safely |
| `fork` | No | IPC channel plus streams | Other Node scripts: offloading work, child workers |

```js
const { spawn, exec, execFile, fork } = require('node:child_process');

const ff = spawn('ffmpeg', ['-i', 'in.mp4', 'out.webm']);
ff.stderr.on('data', (d) => process.stdout.write(d));
ff.on('close', (code) => console.log('exit', code));

exec('git log --oneline | head -5', (err, stdout) => console.log(stdout));
execFile('convert', [input, '-resize', '200x200', output], (err) => {});

const child = fork('./worker.js');
child.send({ job: 'resize', file });
child.on('message', (result) => console.log(result));
```

**Security trap:** never pass user input to `exec` (or `shell: true`): `` exec(`convert ${name}`) `` with `name = "a.png; rm -rf ~"` runs both commands. Use `execFile` or `spawn` with an argument array.

**Other traps:** `exec` kills the child if output exceeds `maxBuffer`; each `fork` is a whole new V8 instance (tens of MB), so do not fork per request.

## What is the cluster module? {intermediate}

**In one line:** `cluster` starts several Node processes (workers) from one primary process, all sharing the same server port, so a server can use every CPU core.

**Why it exists:** one Node process runs JavaScript on one core; an 8-core machine would otherwise sit 7/8 idle.

```js
const cluster = require('node:cluster');
const os = require('node:os');

if (cluster.isPrimary) {
  for (let i = 0; i < os.availableParallelism(); i++) cluster.fork();
  cluster.on('exit', (worker) => { console.log(`worker ${worker.process.pid} died`); cluster.fork(); });
} else {
  require('./server');            // each worker runs the HTTP server; connections are distributed
}
```

**How connections are shared:** on Linux and macOS the primary accepts connections and hands them out round-robin; workers are separate processes with separate memory.

**Things to know:**
- **No shared memory:** sessions, caches and rate-limit counters must live in Redis or a database, or every worker sees different state.
- **Today's alternatives:** PM2's cluster mode does this for you, and in containers it is usually simpler to run one process per container and let Kubernetes run several replicas behind a load balancer.

## When do worker threads help in Node.js? {intermediate}

**In one line:** `worker_threads` run JavaScript in parallel on separate threads within the same process, each with its own V8 isolate and event loop, for CPU-heavy work that would otherwise block the main thread.

```js
// main.js
const { Worker } = require('node:worker_threads');
function hashInWorker(password) {
  return new Promise((resolve, reject) => {
    const w = new Worker('./hash-worker.js', { workerData: password });
    w.once('message', resolve);
    w.once('error', reject);
  });
}

// hash-worker.js
const { parentPort, workerData } = require('node:worker_threads');
parentPort.postMessage(expensiveHash(workerData));
```

| | Worker threads | Cluster / child processes |
|---|---|---|
| Unit | Threads in one process | Separate processes |
| Memory | Can share (`SharedArrayBuffer`, transferred buffers) | Separate |
| Start-up cost | Lower | Higher |
| Purpose | CPU-bound tasks (image resizing, parsing, crypto, compression) | Scaling a server across cores, isolation |

**Traps:**
- They do not help I/O-bound work; the event loop already handles that well.
- Creating a worker per task is expensive; use a pool (Piscina).
- Messages are copied unless you transfer `ArrayBuffer`s.

## How does V8 make JavaScript run fast? {advanced}

**In one line:** V8 parses JavaScript into an abstract syntax tree, compiles it to bytecode that an interpreter (Ignition) runs immediately, watches which functions are hot and what types they see, and compiles hot code into optimised machine code (Sparkplug, Maglev, TurboFan), falling back to bytecode if its type assumptions turn out wrong.

```
source → parser → AST → Ignition bytecode (runs now, collects type feedback)
                              │ hot code
                              ▼
               Sparkplug → Maglev → TurboFan optimised machine code
                              ▲ deoptimise if assumptions break
```

**Ideas worth knowing:**
- **Just-in-time compilation:** start fast with an interpreter, spend compile time only where code runs often.
- **Hidden classes (shapes) and inline caches:** objects with the same properties added in the same order share a shape, so property access becomes a fixed memory offset. Adding properties in different orders, or `delete`, creates new shapes and slows things down.
- **Deoptimisation:** a function optimised for numbers that suddenly gets strings is thrown back to bytecode.
- **Garbage collection (Orinoco):** generational: a fast scavenger for short-lived young objects, mark-sweep-compact for the old generation, mostly concurrent and incremental.

**Practical takeaways:** initialise all object fields in the constructor, keep types consistent in hot paths, avoid `delete` on hot objects, and measure with `--cpu-prof` before micro-optimising.

## What are memory leaks in Node.js, and how do you debug them? {advanced}

**In one line:** a leak is memory that stays reachable (so the garbage collector cannot free it) although the app no longer needs it; in a long-running server, heap use creeps up until the process slows down from constant GC or crashes with out-of-memory.

**Common causes:**
- Unbounded caches or maps keyed by request data (`const cache = {}` that only grows).
- Event listeners added per request and never removed.
- Timers and intervals never cleared.
- Closures holding large objects (request bodies) after they are needed.
- Global arrays used as queues or logs.
- Unconsumed streams and sockets that are never destroyed.

**How to find one:**
1. **Confirm:** heap used (`process.memoryUsage().heapUsed` or metrics) rising steadily under constant load, not just growing to a plateau.
2. **Snapshots:** run with `--inspect`, open Chrome DevTools, take a heap snapshot, apply load, take another, and compare: look for object types whose count keeps growing and follow their retainer chains to see what holds them.
3. **Allocation sampling or timeline** in DevTools to see where allocations come from; `--heapsnapshot-signal=SIGUSR2` or `v8.writeHeapSnapshot()` in production; tools like Clinic.js.
4. **Fix and verify** under the same load.

**Prevention:** bounded caches (LRU with a max size and TTL), `WeakMap` for per-object metadata, removing listeners (`AbortSignal`), clearing timers, and memory metrics with alerts.

## How do you design a scalable architecture in Node.js? {advanced}

**In one line:** keep each Node process stateless and non-blocking, run many of them behind a load balancer, move shared state into external stores, push slow work into queues, and scale the database and caching layers to match.

**Inside each process:**
- Never block the event loop: async I/O, streams for large data, worker threads for CPU-heavy work.
- Connection pools for databases; timeouts and retries with backoff for every outbound call.
- Validate input and fail fast; limit request body sizes.

**Across processes:**
- **Horizontal scaling:** many stateless instances (cluster, PM2 or containers) behind a load balancer.
- **Shared state outside the process:** sessions and rate limits in Redis, files in object storage.
- **Caching:** Redis for hot reads, HTTP caching and a CDN for static and public responses.
- **Queues and background jobs** (BullMQ, RabbitMQ, SQS, Kafka) for emails, image processing and reports, so requests return quickly.
- **Database scaling:** indexes, read replicas, partitioning, and query optimisation.

**Structure:**
- A modular monolith first, split into services only where team size or scaling needs it; communicate over HTTP, gRPC or events.
- Layered code (routes → services → data access) so logic is testable.

**Operations:** health checks, graceful shutdown, structured logging, metrics (latency, error rate, event loop lag), tracing, and autoscaling on those metrics.
