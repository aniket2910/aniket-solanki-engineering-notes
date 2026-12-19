---
title: Async and the event loop
summary: Sync vs async, the event loop and the microtask queue, promises and their states, the combinators, async/await, error handling, timers, and iterators and generators.
---

## How does the event loop decide what runs next? {basic}

**In one line:** JavaScript runs on one thread with one call stack; the event loop is the mechanism that, whenever the stack is empty, first runs every queued microtask, then takes the next task (macrotask) from the task queue, and in browsers renders in between.

**Picture it:** a single chef (the call stack) cooking one dish at a time. Waiters (browser or Node APIs) handle the slow work, like waiting for the oven, and pin finished tickets on two rails: an urgent rail (microtasks: promise callbacks) and a normal rail (tasks: timers, clicks, network events). Whenever the chef's hands are free, they clear the whole urgent rail first, then take one normal ticket.

**Why it exists:** the language was built for the browser, where a single thread avoids locks around the DOM. Long operations (network, timers, disk) are handed to the host environment, which queues a callback when they finish, so the thread is never blocked waiting.

```js
console.log('1 sync');
setTimeout(() => console.log('4 task'), 0);
Promise.resolve().then(() => console.log('3 microtask'));
console.log('2 sync');
// 1 sync, 2 sync, 3 microtask, 4 task
```

One turn of the loop:
1. Run the current script or task until the stack is empty.
2. Run all microtasks (promise reactions, `queueMicrotask`, `MutationObserver`), including any that are added meanwhile.
3. Browser: if it is time, render (`requestAnimationFrame` callbacks, style, layout, paint).
4. Take the next task and repeat.

**Traps:**
- `setTimeout(fn, 0)` is not immediate: it runs after all current sync code and microtasks, and browsers clamp nested timers to at least 4 ms.
- A long synchronous loop or an endless chain of microtasks freezes the page, because rendering never gets a turn.

## What is the difference between synchronous and asynchronous functions? {basic}

**In one line:** a synchronous function finishes its work before returning, so the next line waits; an asynchronous function starts the work, returns immediately (usually a promise), and delivers the result later.

```js
const text = fs.readFileSync('a.txt', 'utf8');   // blocks the thread until done
console.log(text);

fs.promises.readFile('a.txt', 'utf8').then((t) => console.log(t));   // returns at once
console.log('runs first');
```

**Why it matters:** with one thread, a blocking call freezes the whole page or the whole Node server. Async lets one thread keep many slow operations in flight.

**Traps:**
- Marking a function `async` does not move CPU-heavy work off the thread; a long loop inside it still blocks. Use a Web Worker or worker thread for that.

## What does a promise represent, and how does it settle? {basic}

Also asked: Explain the different states of a Promise

**In one line:** a promise is an object standing for a value that will exist later; it starts pending and settles once, either fulfilled with a value or rejected with a reason, and callbacks attached with `then`/`catch` run when it settles.

**Picture it:** a restaurant buzzer. You get it immediately, carry on with your day, and it goes off exactly once: food ready, or order cancelled.

**States:**

| State | Meaning | Can change? |
|---|---|---|
| pending | Not settled yet | Yes, once |
| fulfilled | Finished with a value | No |
| rejected | Failed with a reason | No |

"Settled" means fulfilled or rejected. "Resolved" means its fate is locked in, which can include being tied to another promise that is still pending.

```js
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

fetch('/api/user')
  .then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();             // returning a promise: the chain waits for it
  })
  .then((user) => console.log(user))
  .catch((err) => console.error(err))   // one place for errors from any step
  .finally(() => hideSpinner());
```

How chaining works: every `then` returns a **new** promise that settles with whatever its callback returns (or throws), which is what makes flat chains possible.

**Traps:**
- `then` callbacks always run asynchronously (as microtasks), even if the promise is already settled.
- Forgetting to `return` inside a `then` breaks the chain: the next step gets `undefined` and does not wait.
- An unhandled rejection is reported as an error (and crashes Node by default).

## What are the pros and cons of promises compared with callbacks? {intermediate}

**Pros:**
- **Flat chains** instead of nested pyramids ("callback hell").
- **One error path:** a `catch` at the end handles a failure in any step; with callbacks, every level checks `err`.
- **Trust:** a promise settles once; a callback given to third-party code might be called twice, never, or synchronously.
- **Composition:** `Promise.all`, `race`, `any` and `allSettled` combine work; with callbacks that needs counters.
- **`async/await`** builds on promises.

**Cons:**
- A promise cannot be cancelled by itself; you need an `AbortController`.
- It produces one value, so streams of events (clicks, websockets) still suit callbacks, event emitters or observables.
- A forgotten `catch` swallows errors quietly until the unhandled-rejection handler fires.
- Small overhead from allocations and microtask scheduling.

## What is Promise.all() used for? {basic}

**In one line:** it runs several promises in parallel and resolves with an array of all their results, in input order, or rejects as soon as any one rejects.

```js
const [user, orders, prefs] = await Promise.all([
  getUser(id),
  getOrders(id),
  getPrefs(id),
]);   // total time ≈ the slowest call, not the sum
```

**Traps:**
- On the first rejection it rejects, but the other operations keep running; abort them yourself if needed.
- Passing promise-returning functions instead of promises (`[getUser, getOrders]`) does nothing; call them.
- Hundreds of parallel requests can overload a server; limit concurrency in batches.

## How is Promise.all() different from Promise.allSettled()? {intermediate}

**In one line:** `all` fails fast on the first rejection; `allSettled` always waits for every promise and gives you each outcome, success or failure.

```js
const results = await Promise.allSettled([sendEmail(), sendSms(), sendPush()]);
results.forEach((r) => {
  if (r.status === 'fulfilled') console.log('sent', r.value);
  else console.warn('failed', r.reason);
});
```

All four combinators:

| | Resolves when | Rejects when |
|---|---|---|
| `Promise.all` | all fulfil (array of values) | the first one rejects |
| `Promise.allSettled` | all settle (array of `{status, value/reason}`) | never |
| `Promise.race` | the first one settles, either way | the first one settles with a rejection |
| `Promise.any` | the first one fulfils | all reject (`AggregateError`) |

**Pick:** `all` when every result is needed; `allSettled` for independent jobs where partial success is fine; `race` for timeouts; `any` for "fastest mirror wins".

## What is async/await and how does it simplify async code? {intermediate}

**In one line:** an `async` function always returns a promise, and inside it `await` pauses that function (not the thread) until a promise settles, so async code reads top to bottom like sync code, with normal `try/catch`.

```js
async function loadDashboard(id) {
  try {
    const user = await getUser(id);
    const [orders, prefs] = await Promise.all([getOrders(user.id), getPrefs(user.id)]);
    return { user, orders, prefs };
  } catch (err) {
    report(err);
    throw err;
  }
}
```

**How it works:** the function runs synchronously until the first `await`, then returns a pending promise; when the awaited promise settles, the rest of the function continues as a microtask.

**Traps:**
- Awaiting independent calls one after another makes them sequential. Start them together with `Promise.all`.
- `await` inside `forEach` does not wait; use `for...of` (sequential) or `Promise.all(arr.map(...))` (parallel).
- Forgetting `await` returns a promise where a value was expected, and errors escape the `try`.
- Returning `await` inside `try` matters: `return promise` without `await` skips the local `catch`.

## How do you handle errors in asynchronous code? {basic}

```js
// promises
doWork().then(use).catch(handle);

// async/await
try { use(await doWork()); } catch (err) { handle(err); }

// collect failures without stopping the rest
const results = await Promise.allSettled(tasks);

// last resort, so nothing fails silently
window.addEventListener('unhandledrejection', (e) => report(e.reason));
process.on('unhandledRejection', (reason) => { log(reason); process.exit(1); });   // Node
```

Good habits:
- Throw `Error` objects (they carry a stack), not strings.
- Handle errors at the level that can do something useful (retry, show a message, fall back), and rethrow otherwise.
- Check `response.ok` after `fetch`; it only rejects on network failure, not on 404 or 500.
- Add timeouts with `AbortSignal.timeout(ms)` so a hung request does not wait forever.

**Traps:**
- A `try/catch` around code that only schedules a callback (`setTimeout(() => { throw ... })`) cannot catch it.

## What is the microtask queue? {intermediate}

**In one line:** a high-priority queue that the event loop drains completely after the current task finishes, before taking the next task or rendering; promise reactions, `await` continuations, `queueMicrotask` and `MutationObserver` callbacks go there.

```js
setTimeout(() => console.log('timeout'), 0);
queueMicrotask(() => console.log('micro 1'));
Promise.resolve().then(() => {
  console.log('micro 2');
  Promise.resolve().then(() => console.log('micro 3'));   // added during draining: still runs first
});
console.log('sync');
// sync, micro 1, micro 2, micro 3, timeout
```

**Why it exists:** promise callbacks must run asynchronously (for consistency) but as soon as possible, before the outside world (timers, input, rendering) can observe a half-finished state.

**Traps:**
- A microtask that keeps scheduling more microtasks starves timers and rendering, freezing the page just like an infinite loop.

## What is the difference between setTimeout(), setImmediate() and process.nextTick()? {intermediate}

**In one line:** `process.nextTick` (Node) runs before any other queued work, even promise microtasks; `setImmediate` (Node) runs in the check phase right after I/O; `setTimeout(fn, 0)` runs in the timers phase after at least about 1 ms.

```js
setTimeout(() => console.log('timeout'));
setImmediate(() => console.log('immediate'));
Promise.resolve().then(() => console.log('promise'));
process.nextTick(() => console.log('nextTick'));
// nextTick, promise, then timeout and immediate in either order (from the main module)
```

| | Where | Runs |
|---|---|---|
| `process.nextTick` | Node only | Right after the current operation, before promise microtasks |
| `queueMicrotask` / promises | Browser and Node | After nextTick callbacks, before the next phase |
| `setImmediate` | Node (not standard in browsers) | Check phase, after I/O polling |
| `setTimeout(fn, 0)` | Both | Timers phase, after the delay |

Inside an I/O callback, `setImmediate` always fires before `setTimeout(fn, 0)`, because the check phase comes straight after the poll phase.

**Traps:**
- Recursive `process.nextTick` starves I/O completely; Node's docs recommend `setImmediate` for deferring work.

## What are iterators and generators, and what are they used for? {advanced}

**In one line:** an iterator is any object with a `next()` method returning `{ value, done }`; an iterable is an object with a `[Symbol.iterator]()` method that returns one; a generator (`function*`) is the easy way to write both, because `yield` pauses the function and resumes it on the next `next()` call.

**Picture it:** a Pez dispenser: each press gives the next sweet, and it remembers where it was.

```js
function* idMaker(start = 1) {
  let id = start;
  while (true) yield id++;          // infinite, but lazy: nothing runs until asked
}
const ids = idMaker();
ids.next();    // { value: 1, done: false }
ids.next();    // { value: 2, done: false }

function* take(iter, n) { for (const x of iter) { if (n-- <= 0) return; yield x; } }
[...take(idMaker(), 3)];            // [1, 2, 3]

// make your own object work with for...of and spread
const range = {
  from: 1, to: 3,
  *[Symbol.iterator]() { for (let i = this.from; i <= this.to; i++) yield i; },
};
```

**Uses:**
- **Lazy sequences:** paging through API results, infinite ranges, processing large data one item at a time.
- **Custom iteration:** trees, linked lists and collections that work with `for...of`, spread and destructuring.
- **Async iteration:** `for await (const chunk of stream)` with async generators, for paginated APIs and Node streams.
- **History:** generators plus a runner were how async/await was emulated before it existed (co, redux-saga still uses them).

**Traps:**
- A generator object can be iterated only once.
- Arrays, strings, Maps, Sets and NodeLists are iterable; plain objects are not.
