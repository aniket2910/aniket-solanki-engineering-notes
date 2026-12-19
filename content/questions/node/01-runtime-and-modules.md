---
title: The runtime and modules
summary: module.exports vs exports, how require works, the global object, core modules, process, the REPL, NODE_ENV, exit codes, and null vs undefined.
---

## What is the difference between module.exports and exports? {basic}

**In one line:** `module.exports` is the object `require()` actually returns; `exports` is just a variable that starts out pointing at the same object, so adding properties to it works, but reassigning it breaks the link.

**Picture it:** `module.exports` is the parcel that gets shipped; `exports` is a sticky note with the parcel's address. Writing on the parcel through the note works; pointing the note at a different parcel does not change what ships.

```js
// works: both point to the same object
exports.add = (a, b) => a + b;
module.exports.sub = (a, b) => a - b;

// works: replaces the exported object
module.exports = class Calculator {};

// does NOT work: exports now points elsewhere, module.exports is unchanged
exports = { add };
```

Under the hood each CommonJS file is wrapped like this, which is where both names come from:

```js
(function (exports, require, module, __filename, __dirname) {
  // your file
  return module.exports;
});
```

**Rule of thumb:** use `module.exports = …` when exporting one thing (a class or function), `exports.name = …` for several named helpers, and never mix a reassignment with `exports.x` in the same file. In ES modules the equivalent is `export` and `export default`.

## What happens, step by step, when you call require()? {intermediate}

**In one line:** `require(id)` resolves the id to a file path, returns the cached module if it was loaded before, otherwise reads the file, wraps it in a function, runs it synchronously and caches and returns its `module.exports`.

The steps:
1. **Resolve:** core module (`fs`, `node:fs`) → relative or absolute path (trying `.js`, `.json`, `.node`, then `index.js` or `package.json`'s `main`/`exports`) → `node_modules` folders walking up from the current directory.
2. **Cache check:** `require.cache[resolvedPath]`; if present, return its exports immediately.
3. **Create** a `Module` object and put it in the cache **before** running it (this is what makes circular requires return a partial object instead of looping forever).
4. **Load:** read the file; wrap `.js` code in the function wrapper (`exports, require, module, __filename, __dirname`); parse `.json`; load `.node` native add-ons.
5. **Execute** synchronously and return `module.exports`.

```js
require.resolve('express');     // the path that would be loaded
delete require.cache[require.resolve('./config')];   // force a fresh load (tests, hot reload)
```

**Consequences:**
- **Modules are singletons:** every `require('./db')` returns the same instance.
- **It blocks:** requiring is synchronous file I/O, so do it at start-up, not inside request handlers.
- **Circular dependencies** see a half-initialised `exports` object.

## What lives on global in Node.js, and why use it rarely? {basic}

**In one line:** `global` (and the standard alias `globalThis`) is Node's global object, holding built-ins available everywhere without importing, like `setTimeout`, `process`, `Buffer`, `console`, `URL` and `fetch`.

```js
globalThis === global;        // true in Node; in browsers globalThis === window
global.setTimeout === setTimeout;

var x = 1;
global.x;                     // undefined: top-level variables are module-scoped, unlike browser scripts
```

**Not actually globals:** `require`, `module`, `exports`, `__filename` and `__dirname` look global but are parameters of the module wrapper, so they differ per file (and do not exist in ES modules).

**Trap:** attaching your own values to `global` creates hidden shared state across the app; export and import instead.

## Which modules come built into Node.js? {basic}

**In one line:** modules built into Node itself, available without installing anything, imported with or without the `node:` prefix.

| Module | Used for |
|---|---|
| `fs`, `fs/promises` | Files and directories |
| `path` | Joining and normalising file paths |
| `http`, `https`, `http2` | Servers and clients |
| `net`, `dgram`, `tls` | TCP, UDP, TLS sockets |
| `events` | `EventEmitter` |
| `stream` | Readable, writable, transform streams, `pipeline` |
| `os` | CPU count, memory, platform |
| `crypto` | Hashing, random bytes, encryption, `randomUUID` |
| `child_process` | Running other programs |
| `worker_threads`, `cluster` | Parallelism |
| `url`, `querystring`, `util`, `zlib`, `buffer`, `assert`, `readline`, `timers` | Utilities |
| `node:test` | Built-in test runner |

```js
import { readFile } from 'node:fs/promises';   // the prefix makes it unambiguous and cannot be shadowed by an npm package
```

## What can the process object tell you and do for you? {intermediate}

**In one line:** `process` is a global object describing and controlling the running Node process: its environment, arguments, standard streams, exit, signals and resource use.

```js
process.env.DATABASE_URL           // environment variables (strings or undefined)
process.argv                       // ['/usr/bin/node', '/app/cli.js', '--port', '3000']
process.cwd(); process.pid; process.platform; process.version
process.memoryUsage(); process.cpuUsage(); process.uptime()
process.stdout.write('no newline');
process.exitCode = 1;              // set the exit code and let Node finish naturally
process.nextTick(fn);

process.on('SIGTERM', async () => { await server.close(); await db.end(); process.exit(0); });   // graceful shutdown
process.on('uncaughtException', (err) => { log(err); process.exit(1); });
process.on('unhandledRejection', (reason) => { log(reason); process.exit(1); });
```

It is also an `EventEmitter`, which is how signals and the `exit` and `beforeExit` events are delivered.

## What is the REPL? {basic}

**In one line:** the Read-Eval-Print Loop is Node's interactive shell (run `node` with no file): it reads a line of JavaScript, evaluates it, prints the result and waits for the next one.

**Useful for:** trying out an API, checking language behaviour, or debugging a snippet.

- `_` holds the last result; `_error` the last error.
- Top-level `await` works.
- `.help`, `.editor` (multi-line mode), `.load file.js`, `.save file.js`, `.exit`; Tab completes names.
- `node -p "expr"` evaluates and prints once; `node --inspect` plus the REPL module lets apps expose their own REPL.

## What is the role of NODE_ENV? {intermediate}

**In one line:** `NODE_ENV` is an environment variable, by convention `development`, `production` or `test`, that frameworks and your own code read to switch behaviour, most importantly to turn on production optimisations.

```bash
NODE_ENV=production node server.js
```

What changes in `production`:
- Express caches view templates and returns less detailed errors.
- React and other libraries drop development warnings and checks (bundlers replace `process.env.NODE_ENV` at build time and strip dead code).
- `npm ci --omit=dev` (or the older `--production`) skips dev dependencies.
- Logging becomes structured and less verbose.

**Traps:**
- It is not a general "which environment" variable: staging should usually run with `NODE_ENV=production` plus a separate variable (`APP_ENV=staging`) for its own settings.
- Forgetting to set it in production silently runs slower, chattier code.

## What is the difference between process.exit(0) and process.exit(1)? {advanced}

**In one line:** the exit code tells whoever started the process how it went: `0` means success, any non-zero code (usually `1`) means failure, so shells, CI pipelines, Docker and process managers can react.

```js
if (!config.valid) {
  console.error('Invalid configuration');
  process.exit(1);          // CI fails the job; the orchestrator may restart the container
}
```

**Good practice:**
- Prefer `process.exitCode = 1` and let the process end naturally; `process.exit()` stops immediately, which can cut off pending writes to stdout, logs or the network.
- Exit with a non-zero code after an uncaught exception, once you have logged it.
- Known conventions: `130` after Ctrl+C (SIGINT), `137` when killed (often out of memory in containers).

## What is the difference between null and undefined? {intermediate}

**In one line:** `undefined` means a value was never assigned (missing variable value, missing property, missing argument, a function with no return); `null` is a value you assign on purpose to mean "empty".

```js
let a;               // undefined
const o = {};
o.missing;           // undefined
function f(x) { return x; }
f();                 // undefined

let user = null;     // deliberately empty

typeof undefined;    // 'undefined'
typeof null;         // 'object' (a historic bug)
null == undefined;   // true
null === undefined;  // false
JSON.stringify({ a: undefined, b: null });   // '{"b":null}': undefined keys are dropped
```

**In Node APIs:** error-first callbacks pass `null` as the error on success; databases return `null` for "no row". Use `??` to provide defaults for both, and `== null` to check for either.
