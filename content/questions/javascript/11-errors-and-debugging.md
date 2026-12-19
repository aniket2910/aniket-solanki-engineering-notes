---
title: Errors and debugging
summary: The built-in error types, try, catch and finally, custom errors, how errors propagate, and the tools for debugging.
---

## What are the different types of errors in JavaScript? {intermediate}

**In one line:** syntax errors stop a script before it runs; run-time errors are thrown as `Error` objects of a few built-in kinds; logical errors throw nothing and just give wrong results.

| Type | When | Example |
|---|---|---|
| `SyntaxError` | Code cannot be parsed (also `JSON.parse` on bad input) | `if (` |
| `ReferenceError` | Using a name that does not exist or is in the TDZ | `undefinedVar` |
| `TypeError` | A value is the wrong kind for the operation | `null.x`, `undefined()` |
| `RangeError` | A number is out of range | `new Array(-1)`, stack overflow |
| `URIError` | Bad input to URI functions | `decodeURIComponent('%')` |
| `EvalError` | Legacy, almost never thrown | |
| `AggregateError` | Several errors at once | `Promise.any` when all reject |

Every error has `name`, `message` and (in practice) `stack`, and ES2022 added `cause` for wrapping.

## How do you handle errors with try...catch? {basic}

```js
try {
  const config = JSON.parse(text);
  start(config);
} catch (err) {
  if (err instanceof SyntaxError) showError('The config file is not valid JSON.');
  else throw err;                 // not ours to handle: let it go up
} finally {
  hideSpinner();                  // always runs
}

try { risky(); } catch { /* ES2019: the error variable can be left out */ }
```

**Good practice:**
- Catch only where you can do something useful: retry, fall back, show a message, add context.
- Narrow by type or code, and rethrow what you do not expect.
- Never swallow errors silently with an empty `catch`.

**Traps:**
- `try/catch` only catches errors thrown synchronously in its block, or from an `await` inside it. A callback scheduled with `setTimeout` or an un-awaited promise escapes it.

## When does finally run, and what belongs in it? {basic}

**In one line:** `finally` runs after the `try` (and `catch`) whatever happened, whether the code finished, threw or returned, so it is the place for clean-up.

```js
async function withConnection(work) {
  const conn = await pool.connect();
  try {
    return await work(conn);
  } finally {
    conn.release();               // runs on success, error, or early return
  }
}
```

**Traps:**
- A `return` inside `finally` overrides the `try`'s return value and swallows a thrown error. Do not return from `finally`.

## How do you create custom error objects? {intermediate}

```js
class HttpError extends Error {
  constructor(status, message, options) {
    super(message, options);          // options.cause keeps the original error
    this.name = 'HttpError';
    this.status = status;
  }
}

class NotFoundError extends HttpError {
  constructor(what) { super(404, `${what} not found`); this.name = 'NotFoundError'; }
}

try {
  await getUser(7);
} catch (err) {
  if (err instanceof NotFoundError) return res.status(404).end();
  throw new Error('Loading the profile failed', { cause: err });
}
```

**Why bother:** callers can branch on the error's class or fields (`status`, `code`) instead of matching message strings, and errors carry the data needed for logging and HTTP responses.

**Traps:**
- Forgetting to set `name`, so logs say `Error` instead of the real kind.
- Throwing strings or plain objects: no stack trace, and `instanceof Error` checks fail.

## What is error propagation? {intermediate}

**In one line:** a thrown error travels up the call stack, through each calling function, until a `try/catch` handles it; if none does, it reaches the top as an uncaught error.

```js
function parse(text) { return JSON.parse(text); }        // throws here
function load(text) { return parse(text); }               // passes through
function main() {
  try { load('{bad'); } catch (e) { console.error('caught in main', e); }   // handled here
}
```

For async code, a rejected promise propagates down the `.then` chain to the next `catch`, and an `await` rethrows it in the awaiting function, so `try/catch` works across async calls too.

**Design idea:** low-level code throws (or wraps with `cause`), middle layers usually let errors pass, and a top-level boundary (an Express error middleware, a React error boundary, a global handler) logs it and decides what the user sees.

## What tools and techniques do you use to debug JavaScript? {intermediate}

**Browser DevTools:**
- **Sources panel:** breakpoints, conditional breakpoints, logpoints (log without editing code), stepping, the call stack, scope variables, and "pause on exceptions".
- **`debugger;`** statement to break from code.
- **Console:** `console.table`, `console.dir`, `console.trace`, `console.time`/`timeEnd`, `console.group`.
- **Network panel:** request and response bodies, headers, timing, throttling, blocking requests.
- **Performance and Memory panels:** long tasks, layout thrashing, heap snapshots for leaks.
- **Elements panel:** DOM breakpoints ("break on subtree modification"), event listeners.
- **Framework tools:** React DevTools (component tree, props, profiler), Redux DevTools.

**Node:** `node --inspect` and Chrome's `chrome://inspect` or VS Code's debugger; `--trace-warnings`; `NODE_DEBUG`.

**Technique:**
1. Reproduce reliably, ideally with a failing test.
2. Read the full error and stack trace; source maps map minified code back to the source.
3. Narrow it down: binary search with breakpoints, `git bisect` for regressions.
4. Check assumptions about inputs (log or inspect the actual values).
5. In production, rely on error tracking (Sentry and similar) with source maps and breadcrumbs.
