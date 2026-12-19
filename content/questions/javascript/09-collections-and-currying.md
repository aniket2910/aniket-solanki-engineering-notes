---
title: Collections, currying and partial application
summary: Map and Set, their weak versions, Map vs plain objects, equality for object keys, and currying vs partial application.
---

## When do you reach for a Set or a Map? {basic}

**In one line:** a `Set` holds unique values; a `Map` holds key/value pairs where the key can be any value (including objects), keeps insertion order and knows its size.

```js
const tags = new Set(['js', 'react', 'js']);
tags.size;              // 2
tags.has('react');      // true, in O(1) on average
tags.add('node'); tags.delete('js');

const visits = new Map();
visits.set(userObj, 3);                       // an object as a key
visits.get(userObj);                          // 3
for (const [user, count] of visits) {}        // iterates in insertion order

// common one-liners
const unique = [...new Set(list)];
const common = [...a].filter((x) => new Set(b).has(x));
const counts = words.reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map());
```

**Why they were added (ES2015):** plain objects used as maps had string-only keys, inherited keys like `toString` that caused bugs, no `size`, and arrays used as sets needed slow `indexOf` checks.

**Traps:**
- `JSON.stringify` turns a Map or Set into `{}`; convert with `Object.fromEntries(map)` or `[...set]` first.

## What are the differences between Map/Set and WeakMap/WeakSet? {basic}

**In one line:** weak versions hold their keys (WeakMap) or values (WeakSet) weakly: if nothing else references an object, the garbage collector can remove it and its entry disappears; in exchange, keys must be objects (or non-registered symbols) and you cannot iterate or count them.

| | Map / Set | WeakMap / WeakSet |
|---|---|---|
| Keys | Any value | Objects only |
| Keeps keys alive | Yes | No |
| Iterable, has `size` | Yes | No |
| Typical use | General collections | Data attached to objects you do not own |

```js
const meta = new WeakMap();
function track(el) { meta.set(el, { clicks: 0 }); }
// when el is removed from the DOM and dropped, its entry is freed automatically

const seen = new WeakSet();
function visit(node) { if (seen.has(node)) return; seen.add(node); /* … */ }   // cycle detection
```

**Uses:** private data per instance (before `#private` fields), caches keyed by objects (memoising by argument), tagging DOM nodes, cycle detection in deep-copy and graph walks.

**Traps:**
- You cannot list what is inside a WeakMap; it is not a cache you can inspect or clear by size.

## How do you get from a Set back to an array? {basic}

```js
const set = new Set([1, 2, 3]);
[...set];
Array.from(set);
Array.from(set, (x) => x * 2);     // convert and map in one step
```

## What is the difference between a Map and a plain object? {basic}

| | Map | Object |
|---|---|---|
| Key types | Any value | Strings and symbols (numbers become strings) |
| Inherited keys | None | `toString`, `constructor` and so on, unless `Object.create(null)` |
| Order | Insertion order | Mostly insertion, but integer-like keys come first in numeric order |
| Size | `map.size` | `Object.keys(o).length` |
| Iteration | Directly iterable | Through `Object.entries` |
| Frequent add and delete | Optimised for it | Can be slower |
| JSON | Not directly | Native |

**Pick:** a Map for dynamic dictionaries (keys from data or users, object keys, frequent changes, counting); an object for fixed-shape records and anything you send as JSON.

**Traps:**
- `map[key] = value` sets a property on the Map object, not an entry; use `set` and `get`.
- Objects with keys from user input are open to prototype pollution (`__proto__`).

## How do Sets and Maps check equality for object keys? {basic}

**In one line:** they use SameValueZero: primitives by value, objects by reference, `NaN` equals `NaN`, and `+0` equals `-0`.

```js
const s = new Set();
s.add({ id: 1 });
s.add({ id: 1 });
s.size;               // 2: two different objects

const key = { id: 1 };
const m = new Map([[key, 'a']]);
m.get({ id: 1 });     // undefined
m.get(key);           // 'a'

new Set([NaN, NaN]).size;   // 1
```

**What to do when you want value equality:** use a primitive key derived from the object (`` m.set(`${x},${y}`, v) `` or `JSON.stringify(sortedKeys)`), or a Map keyed by an id.

## What does it mean to curry a function? {intermediate}

**In one line:** currying turns a function that takes several arguments into a chain of functions that each take one: `f(a, b, c)` becomes `f(a)(b)(c)`.

**Picture it:** a coffee machine that asks one question at a time (size, then milk, then sugar), and you can stop after the first answer and keep a "large" machine for later.

```js
const add = (a) => (b) => (c) => a + b + c;
add(1)(2)(3);            // 6

// a general curry helper, which also accepts several arguments at once
function curry(fn) {
  return function curried(...args) {
    return args.length >= fn.length
      ? fn.apply(this, args)
      : (...more) => curried.apply(this, [...args, ...more]);
  };
}
const volume = curry((l, w, h) => l * w * h);
volume(2)(3)(4); volume(2, 3)(4);   // 24
```

**Why it works:** each returned function is a closure that remembers the arguments given so far.

**Traps:**
- The helper relies on `fn.length`, which ignores default and rest parameters.
- The "infinite curry" interview variant (`sum(1)(2)(3)()`) stops on an empty call:

```js
const sum = (a) => (b) => (b === undefined ? a : sum(a + b));
sum(1)(2)(3)();   // 6
```

## What is partial application? {intermediate}

**In one line:** fixing some of a function's arguments now and getting back a function that takes the rest later.

```js
function request(method, baseUrl, path) { return fetch(`${baseUrl}${path}`, { method }); }

const getFromApi = request.bind(null, 'GET', 'https://api.example.com');
getFromApi('/users');

const partial = (fn, ...preset) => (...later) => fn(...preset, ...later);
const logError = partial(console.log, '[error]');
logError('disk full');
```

## How do currying and partial application differ, and when are they useful? {intermediate}

**In one line:** currying always produces one-argument steps, one per original parameter; partial application fixes any number of arguments in one go and returns a function for all the rest.

| | Currying | Partial application |
|---|---|---|
| Shape | `f(a)(b)(c)` | `g = f(a, b); g(c)` |
| Arguments per step | Exactly one | Any number |
| Result | A chain of unary functions | One function with fewer parameters |

**Benefits of both:**
- **Reuse:** build specific functions from general ones (`const isAdult = minAge(18)`).
- **Config first, data last:** fits `map`, `filter` and pipelines.
- **Composition:** one-argument functions chain cleanly with `pipe` and `compose`.

Real examples:

```js
// event handlers per item without inline closures
const handleSelect = (id) => (event) => select(id, event);
items.map((i) => <li onClick={handleSelect(i.id)}>{i.name}</li>);

// logging with fixed context
const log = (level) => (scope) => (msg) => console.log(`[${level}] ${scope}: ${msg}`);
const dbWarn = log('warn')('db');

// Express-style middleware factories
const requireRole = (role) => (req, res, next) => (req.user?.role === role ? next() : res.sendStatus(403));
```

**Traps:**
- Overusing it makes stack traces and code harder to read for a team that is not used to the style.
