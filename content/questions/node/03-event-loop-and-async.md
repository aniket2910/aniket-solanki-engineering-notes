---
title: The event loop and async patterns
summary: Concurrency on one thread, the event loop phases, nextTick vs setImmediate, microtasks vs macrotasks, the reactor pattern, libuv, error-first callbacks, callback hell, promisify, and unhandled errors.
---

## How does Node.js handle concurrency if it is single-threaded? {basic}

**In one line:** your JavaScript runs on one thread, but slow I/O is never waited on: Node hands it to the operating system (or libuv's thread pool), keeps running other code, and runs your callback when the result is ready, so thousands of connections share one thread.

**Picture it:** one waiter serving a whole restaurant. They take an order, hand it to the kitchen, and serve other tables meanwhile; they never stand at the kitchen door waiting for one dish.

**Why it was designed this way (2009):** servers at the time often used one thread per connection, which costs memory and context switching, and most of a web server's time is spent waiting on I/O (databases, files, networks). An event loop with non-blocking I/O handles that pattern with far less overhead.

**What actually runs in parallel:**
- Network I/O uses the operating system's async mechanisms (epoll, kqueue, IOCP): no extra threads.
- File system calls, DNS lookups, some crypto and zlib run on libuv's **thread pool** (4 threads by default, `UV_THREADPOOL_SIZE`).
- CPU-heavy JavaScript needs `worker_threads`; multiple cores need `cluster` or several processes.

**Traps:**
- "Single-threaded" means one JavaScript thread, not one thread in the process.
- A CPU-heavy loop (big JSON parsing, image processing, a bad regex) blocks every request.

## Walk through one full turn of the Node.js event loop {intermediate}

**In one line:** the event loop is libuv's loop that cycles through phases (timers, pending callbacks, poll for I/O, check, close callbacks), running the callbacks queued in each, and draining `process.nextTick` and promise microtasks after every callback.

```
   ┌───────────────────────────┐
┌─▶│ timers                    │  setTimeout / setInterval callbacks whose time has come
│  ├───────────────────────────┤
│  │ pending callbacks         │  some system errors deferred from the last loop
│  ├───────────────────────────┤
│  │ idle, prepare             │  internal
│  ├───────────────────────────┤
│  │ poll                      │  wait for and run I/O callbacks (sockets, files)
│  ├───────────────────────────┤
│  │ check                     │  setImmediate callbacks
│  ├───────────────────────────┤
└──┤ close callbacks           │  'close' events (socket.on('close'))
   └───────────────────────────┘
   after each callback: process.nextTick queue, then the promise microtask queue
```

**The poll phase is the heart:** it runs ready I/O callbacks; if nothing is ready, it waits for I/O, but not past the next timer, and moves on early if `setImmediate` callbacks are queued.

**The process exits** when no timers, I/O handles or pending work keep the loop alive (`timer.unref()` stops a timer from holding it open).

```js
const fs = require('fs');
fs.readFile(__filename, () => {
  setTimeout(() => console.log('timeout'), 0);
  setImmediate(() => console.log('immediate'));
  process.nextTick(() => console.log('nextTick'));
  Promise.resolve().then(() => console.log('promise'));
});
// nextTick, promise, immediate, timeout  (inside an I/O callback, check comes before timers)
```

**Monitoring:** event loop lag (`perf_hooks.monitorEventLoopDelay`) is the key health metric: if it rises, something is blocking the thread.

## What is the difference between process.nextTick() and setImmediate()? {basic}

**In one line:** `process.nextTick` runs the callback right after the current operation, before any I/O, timers or even promise callbacks; `setImmediate` runs it in the check phase of the next loop iteration, after I/O.

```js
setImmediate(() => console.log('immediate'));
process.nextTick(() => console.log('nextTick'));
console.log('sync');
// sync, nextTick, immediate
```

| | `process.nextTick` | `setImmediate` |
|---|---|---|
| Runs | Before the loop continues | Check phase, after I/O polling |
| Priority | Higher than promises | Normal |
| Recursive use | Starves I/O | Safe: other work runs in between |

**When to use which:**
- `nextTick`: to run something after the current function but before anything else, for example to emit an event after the caller has had a chance to attach listeners, or to make an API consistently asynchronous.
- `setImmediate`: to defer or break up work while letting I/O continue. Node's docs recommend it in most cases.

The names are famously backwards: "nextTick" fires sooner than "immediate".

## What are microtasks and macrotasks? {advanced}

**In one line:** macrotasks are the callbacks the event loop takes from its phase queues (timers, I/O, `setImmediate`, close events); microtasks (`process.nextTick` callbacks and promise reactions) run immediately after each macrotask, and the microtask queues are drained completely before the loop moves on.

Order after each macrotask in Node:
1. The whole `process.nextTick` queue.
2. The whole promise microtask queue (`then`, `await` continuations, `queueMicrotask`).
3. Repeat if either added more, then continue to the next macrotask.

```js
setTimeout(() => console.log('macrotask: timeout'));
setImmediate(() => console.log('macrotask: immediate'));
Promise.resolve().then(() => console.log('microtask: promise'));
process.nextTick(() => console.log('microtask: nextTick'));
console.log('sync');
// sync, nextTick, promise, then timeout and immediate (their order varies from the main module)
```

**Why it matters:** an `await` chain or a recursive `nextTick` can keep the microtask queue from ever emptying, which blocks I/O and timers as completely as a `while (true)` loop.

## What is the reactor pattern in Node.js? {advanced}

**In one line:** the reactor pattern is the design behind Node's I/O: the application registers interest in an I/O operation with a handler, an event demultiplexer watches all operations at once, and when one completes, its event goes to a queue and the event loop calls the handler.

**Picture it:** a hotel front desk with a board of bells. Guests (requests) ring when they need something; the single receptionist (event loop) looks at which bell rang and calls the right handler, rather than standing at each guest's door.

The pieces in Node:
1. **Resources:** sockets, files, timers.
2. **Event demultiplexer:** libuv over epoll (Linux), kqueue (macOS) or IOCP (Windows), plus the thread pool for file operations; it watches many resources without blocking on any one.
3. **Event queue:** completed operations with their callbacks.
4. **Event loop:** takes events and runs their handlers, one at a time, to completion.

**Consequence:** handlers must be short and non-blocking; a slow handler delays every other one.

## What is libuv? {intermediate}

**In one line:** libuv is the C library under Node that provides the event loop, asynchronous I/O across operating systems, and a thread pool for operations that have no non-blocking OS interface.

It provides:
- The **event loop** and its phases.
- **Cross-platform async I/O:** epoll, kqueue and IOCP behind one API.
- A **thread pool** (4 threads by default, up to 1024 via `UV_THREADPOOL_SIZE`) for file system operations, `dns.lookup`, and CPU-heavy parts of `crypto` (pbkdf2, scrypt) and `zlib`.
- Timers, child processes, TTY, signals, pipes, and TCP/UDP sockets.

**Why it exists:** each operating system exposes non-blocking I/O differently, and file I/O is not truly asynchronous on most of them. libuv (written for Node, now also used by others) hides those differences.

**Practical trap:** many simultaneous `fs` or `crypto.pbkdf2` calls queue up behind 4 threads, so a burst of password hashing can delay unrelated file reads. Raise the pool size or use the async APIs carefully.

## Why do Node.js callbacks take the error first? {basic}

**In one line:** Node's convention that an async callback's first argument is an error (or `null` on success) and the following arguments are the results, so every caller must deal with failure first.

```js
const fs = require('fs');
fs.readFile('config.json', 'utf8', (err, text) => {
  if (err) {
    console.error('Could not read config:', err.code);   // handle and stop
    return;
  }
  const config = JSON.parse(text);
});

function getUser(id, callback) {
  db.query('SELECT …', [id], (err, rows) => {
    if (err) return callback(err);
    callback(null, rows[0]);
  });
}
```

**Why this convention:** an error thrown in an async callback cannot be caught by the caller's `try/catch` (that stack frame is long gone), so the error has to be passed as a value; putting it first makes it hard to ignore.

**Traps:**
- Forgetting the `return` after handling the error, so the success path also runs.
- Calling the callback twice, or both throwing and calling it.
- Throwing inside the callback crashes the process.

## How do you handle errors in promises compared with callbacks? {intermediate}

**In one line:** with callbacks you check `err` at every level and pass it on by hand; with promises a rejection flows down the chain to the nearest `catch`, and with `async/await` you use ordinary `try/catch`.

```js
// callbacks: every level handles or forwards
readConfig((err, cfg) => {
  if (err) return done(err);
  connect(cfg, (err, db) => {
    if (err) return done(err);
    done(null, db);
  });
});

// promises: one handler for the whole chain
readConfig().then(connect).then(useDb).catch(handleError);

// async/await
try {
  const db = await connect(await readConfig());
} catch (err) {
  handleError(err);
}
```

**Differences that matter:**
- A **throw** inside a `then` becomes a rejection automatically; a throw inside a callback crashes the process unless caught there.
- An **unhandled rejection** terminates Node (since v15), so every promise chain needs a `catch` somewhere.
- Promises settle once; a buggy callback API can call back twice.

## How do deeply nested callbacks happen, and how do you flatten them? {intermediate}

**In one line:** callback hell is deeply nested callbacks, each depending on the previous result, which makes code hard to read, handle errors in, and change; avoid it with promises and `async/await`, or by flattening into named functions.

```js
// the pyramid
getUser(id, (err, user) => {
  if (err) return fail(err);
  getOrders(user.id, (err, orders) => {
    if (err) return fail(err);
    getInvoice(orders[0].id, (err, invoice) => {
      if (err) return fail(err);
      send(invoice, (err) => { /* … */ });
    });
  });
});

// the same with async/await
async function sendFirstInvoice(id) {
  const user = await getUser(id);
  const orders = await getOrders(user.id);
  const invoice = await getInvoice(orders[0].id);
  await send(invoice);
}
```

**Ways out:**
- `async/await` (best), promise chains.
- `util.promisify` or the promise versions of core APIs (`fs/promises`).
- Named functions and early returns to flatten nesting.
- Run independent steps in parallel with `Promise.all`.

## How do you prevent callback nesting without promises? {intermediate}

- **Name and extract functions** so each step is a separate, flat function:

```js
function start(id) { getUser(id, onUser); }
function onUser(err, user) { if (err) return fail(err); getOrders(user.id, onOrders); }
function onOrders(err, orders) { if (err) return fail(err); render(orders); }
```

- **Return early** on errors instead of nesting the success path in an `else`.
- **Control-flow helpers** (the `async` library's `series`, `parallel`, `waterfall`):

```js
async.waterfall([
  (cb) => getUser(id, cb),
  (user, cb) => getOrders(user.id, cb),
], (err, orders) => { /* single error handler */ });
```

- **Events:** an `EventEmitter` that emits `'user'`, `'orders'` and so on, with listeners for each stage.
- **Generators with a runner** (the approach behind libraries like co, before `async/await`).

## How does util.promisify turn a callback function into a promise? {advanced}

**In one line:** `util.promisify(fn)` takes a function that uses an error-first callback and returns a version that returns a promise, by calling the original with an extra callback that resolves or rejects.

```js
const { promisify } = require('node:util');
const sleep = promisify(setTimeout);           // core functions define custom versions
const readFile = promisify(require('fs').readFile);
const text = await readFile('a.txt', 'utf8');

// roughly how it works
function myPromisify(fn) {
  return function (...args) {
    return new Promise((resolve, reject) => {
      fn.call(this, ...args, (err, value) => (err ? reject(err) : resolve(value)));
    });
  };
}
```

**Details:**
- Functions can define `fn[util.promisify.custom]` to supply their own promise version (`setTimeout` and `exec` do; `exec`'s resolves `{ stdout, stderr }`).
- `util.callbackify` does the reverse.
- Methods need their `this`: `promisify(client.get.bind(client))`.
- Prefer the built-in promise APIs where they exist (`fs/promises`, `timers/promises`, `stream/promises`).

## What should a Node.js process do when an error escapes every catch? {intermediate}

**In one line:** catch errors where they happen and add global last-resort handlers that log and then exit, because after an unexpected exception the process may be in a broken state; let a process manager restart it.

```js
process.on('uncaughtException', (err, origin) => {
  logger.fatal({ err, origin }, 'uncaught exception');
  process.exit(1);                         // do not keep serving in an unknown state
});

process.on('unhandledRejection', (reason) => {
  logger.fatal({ reason }, 'unhandled rejection');
  process.exit(1);                         // Node already crashes by default since v15
});

// Express: errors in handlers go to an error middleware
app.use((err, req, res, next) => {
  logger.error(err);
  res.status(err.status ?? 500).json({ error: 'Something went wrong' });
});
```

**The full picture:**
- `try/catch` around `await`, `.catch` on promise chains, error-first checks in callbacks, `'error'` listeners on streams and emitters (an unhandled `'error'` event throws).
- Framework error middleware for request handlers (Express 5 forwards rejected promises automatically).
- Graceful shutdown: stop accepting connections, finish in-flight requests, close the database, then exit.
- A supervisor (Kubernetes, systemd, PM2) restarts the crashed process; run several instances so one crash does not take the service down.

**Traps:**
- Using `uncaughtException` to keep running "as if nothing happened": open connections and half-done work can leak and corrupt state.
