---
title: Modules and tooling
summary: Why modules exist, CommonJS vs ES modules, import and export, bundlers and tree shaking, import.meta, sharing code, organising a codebase, and compile-to-JavaScript languages.
---

## What problem do JavaScript modules solve? {basic}

**In one line:** a module is a file with its own private scope that chooses what to export and declares what it imports, so code is split into reusable pieces with explicit dependencies.

**Why they exist:** before modules, every script shared one global scope, load order was managed by hand with `<script>` tags, and name clashes were common. Workarounds (IIFEs, namespaces, AMD, CommonJS) came first; ES modules made it part of the language in 2015.

**What you get:**
- **Encapsulation:** only exports are visible; everything else is private.
- **Explicit dependencies:** the import list shows what a file needs, and tools can build a graph from it.
- **Reuse and testing:** a module can be imported into tests or other projects.
- **Loaded once:** a module runs once and every importer shares the same instance.

## What are the differences between CommonJS and ES modules? {intermediate}

**In one line:** CommonJS (`require`/`module.exports`) is Node's original, synchronous, run-time system; ES modules (`import`/`export`) are the language standard, statically analysable, asynchronous to load and supported in browsers and Node.

| | CommonJS | ES modules |
|---|---|---|
| Syntax | `const x = require('x')`, `module.exports = ...` | `import x from 'x'`, `export ...` |
| When resolved | At run time, can be conditional | Before running (static), except `import()` |
| Loading | Synchronous | Asynchronous |
| Exports | A copy of the value at `require` time | Live bindings (importers see updates) |
| `this` at top level | `module.exports` | `undefined` |
| Strict mode | Opt-in | Always |
| Top-level `await` | No | Yes |
| Tree shaking | Hard | Easy, because imports are static |
| Browsers | Needs a bundler | Native (`<script type="module">`) |

```js
// CommonJS
const { readFile } = require('fs');
module.exports = { parse };

// ESM
import { readFile } from 'node:fs/promises';
export function parse() {}
export default class Parser {}
const lazy = await import('./heavy.js');   // dynamic import works in both systems
```

**My take:** use ESM for new code; it is the standard, works in browsers and Node, and enables tree shaking. CommonJS still matters for older packages and tooling. In Node, `.mjs` files or `"type": "module"` in `package.json` turn on ESM; ESM can import CommonJS packages, and newer Node versions can also `require()` synchronous ES modules.

**Traps:**
- `__dirname` and `require` do not exist in ESM; use `import.meta.dirname` (Node 20.11+) or `fileURLToPath(import.meta.url)`.

## Named or default: how do import and export work? {basic}

```js
// math.js
export const PI = 3.14159;                    // named export
export function area(r) { return PI * r * r; }
export default function circle() {}           // one default per module

// app.js
import circle, { PI, area as circleArea } from './math.js';   // default, named, renamed
import * as math from './math.js';            // namespace object
export { area } from './math.js';             // re-export (barrel files)

// load on demand: returns a promise, creates a separate chunk in bundlers
button.onclick = async () => {
  const { draw } = await import('./chart.js');
  draw();
};
```

**Named vs default:** named exports keep names consistent across the codebase, help auto-imports and tree shaking, and make renames safer. Default exports suit modules with one main thing (a React page component for lazy loading).

**Traps:**
- In the browser, import paths need the file extension and a relative or absolute URL (or an import map).
- Barrel files that re-export everything can pull a lot into a bundle and slow down tooling.

## What are the benefits of a module bundler? {intermediate}

**In one line:** a bundler (Vite/Rollup, webpack, esbuild) follows the import graph from an entry file and produces a few optimised files for the browser, with transforms, splitting and minification along the way.

What it does:
- **Fewer requests:** combines many modules into chunks.
- **Transforms:** TypeScript, JSX, modern syntax for older browsers, CSS and assets.
- **Tree shaking and minification:** removes unused code and shortens what remains.
- **Code splitting:** separate chunks for routes and `import()` calls, loaded on demand.
- **Cache-friendly names:** content hashes in file names (`app.3f9a1c.js`) so browsers can cache them forever.
- **Dev server:** hot module replacement for instant updates while coding.

**Why it is still needed with native ESM:** hundreds of small module requests are slow on real networks, npm packages use bare specifiers browsers do not understand, and you still want minification and splitting. Vite serves native ESM during development and bundles with Rollup for production.

## What is tree shaking? {intermediate}

**In one line:** removing exports that nothing imports, so they never reach the final bundle.

**Picture it:** shaking a tree so the dead leaves fall: the bundler starts at the entry point, marks everything reachable through imports, and drops the rest.

```js
// utils.js
export const used = () => {};
export const unused = () => {};   // never imported: dropped from the production build

// app.js
import { used } from './utils.js';
```

**What makes it work:** ES module imports and exports are static, so the bundler knows the import graph without running code.

**What breaks it:**
- CommonJS (`require` can be dynamic).
- Side effects at module top level, which force the bundler to keep the module. Mark packages side-effect free with `"sideEffects": false` in `package.json`.
- Importing a whole namespace and using it dynamically, or a library that ships one big object.
- Importing `lodash` instead of `lodash-es` or per-function imports.

## What can a module find out about itself? {intermediate}

**In one line:** inside an ES module, `import.meta` is an object with information about the current module, provided by the host.

```js
import.meta.url                // file:///…/app.js or https://…/app.js: this module's URL
new URL('./data.json', import.meta.url)   // resolve a path relative to this file
import.meta.resolve('./x.js')  // resolve a specifier to a URL

// Node 20.11+
import.meta.dirname; import.meta.filename

// Vite
import.meta.env.MODE; import.meta.env.VITE_API_URL
import.meta.glob('./pages/*.tsx')
import.meta.hot               // hot module replacement API
```

**Why it exists:** CommonJS had `__dirname` and `__filename` injected into each module; ESM needed a standard place for the same kind of information.

## How do two JavaScript files use the same code? {basic}

- **ES modules:** `export` from one file, `import` in another. The standard answer.
- **CommonJS:** `module.exports` and `require` in older Node code.
- **Packages:** publish to npm, or use a monorepo with workspaces (npm, pnpm, Yarn) to share code between apps.
- **Globals (legacy):** attach one namespace object to `window` and load scripts in order. Avoid for new code.
- **Between threads or frames:** `postMessage` to workers and iframes; shared code is loaded in each.

## How do you organise your code? {intermediate}

**In one line:** by feature rather than by file type, with small single-purpose modules, clear boundaries between UI, state and data access, and pure functions for logic.

What that looks like in practice:
- **Feature folders:** `features/cart/{CartPage.tsx, useCart.ts, cartApi.ts, cart.test.ts}` rather than global `components/`, `hooks/`, `services/` folders that every change touches.
- **Layers:** UI components render; hooks or stores hold state; plain modules hold business logic and API calls. Logic in pure functions is easy to test.
- **Small files and functions** with one job; a shared `lib/` for truly generic helpers.
- **Consistent conventions:** naming, a formatter (Prettier), a linter (ESLint), TypeScript for contracts between modules.
- **Explicit public APIs:** an `index.ts` per feature that exports only what others should use.

**Patterns worth naming:** the module pattern, separation of concerns, dependency injection for testability, and composition over inheritance.

## What are the pros and cons of writing in a language that compiles to JavaScript? {advanced}

**In one line:** languages like TypeScript (and historically CoffeeScript, Elm, ReasonML) add types or nicer syntax and catch errors early, at the cost of a build step, a learning curve and a layer between your code and what runs.

**Pros:**
- **Type safety** (TypeScript): many bugs caught before running; refactoring large codebases becomes safe.
- **Better tooling:** autocomplete, go-to-definition, inline docs.
- **Self-documenting contracts** between modules and teams.
- **Modern features** compiled down for older environments.

**Cons:**
- **A build step** and its configuration; source maps needed for debugging.
- **Learning curve** and occasional fights with the type system (complex generics).
- **Types are erased:** no run-time checking, so input from APIs and users still needs validation (zod, valibot).
- **Lag:** some languages trail new JavaScript features, and niche languages have small ecosystems and hiring pools.

**My view:** TypeScript is now the default for serious frontend and Node work; the cost is small and the safety on large codebases is large. Other compile-to-JS languages are mostly historical.
