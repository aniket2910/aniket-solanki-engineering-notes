---
title: Objects
summary: Creating objects, copying (shallow and deep), checking properties, mutability, freeze, seal and preventExtensions, getters and setters, property descriptors, empty checks and proxies.
---

## What are the ways to create objects in JavaScript? {basic}

```js
const a = { name: 'Riya' };                    // object literal: the usual way

function User(name) { this.name = name; }      // constructor function
const b = new User('Riya');

class Account { constructor(id) { this.id = id; } }
const c = new Account(1);                      // class (syntax over constructor functions)

const proto = { greet() { return 'hi'; } };
const d = Object.create(proto);                // object with a chosen prototype
const dict = Object.create(null);              // no prototype at all: a clean map

const e = Object.assign({}, a, { age: 30 });   // copy and merge
const f = Object.fromEntries([['k', 1]]);      // from key/value pairs
const g = structuredClone(a);                  // deep copy of an existing object
const h = makeUser('Riya');                    // factory function returning a literal
```

**When to pick which:** literals for data; classes when you have many instances that share behaviour; factory functions when you want closures for privacy and no `new`; `Object.create(null)` for dictionaries keyed by user input.

## What are the different ways to copy an object or an array? {basic}

Also asked: Explain the difference between shallow copy and deep copy

**In one line:** a shallow copy creates a new outer object but shares everything nested inside; a deep copy recursively copies the nested objects too, so nothing is shared.

**Picture it:** a shallow copy is a photocopy of a folder's index page: the copy is new, but it points to the same documents. A deep copy duplicates every document.

```js
const original = { name: 'A', address: { city: 'Pune' }, tags: ['x'] };

// shallow
const s1 = { ...original };
const s2 = Object.assign({}, original);
const arr2 = [...arr]; arr.slice(); Array.from(arr);
s1.address.city = 'Goa';   // original.address.city is now 'Goa' too

// deep
const d1 = structuredClone(original);        // modern, built in
const d2 = JSON.parse(JSON.stringify(original));  // old trick, lossy
```

What each deep copy can handle:

| | `structuredClone` | `JSON` round trip |
|---|---|---|
| Date | Kept as Date | Becomes a string |
| Map, Set, typed arrays | Kept | Lost (become `{}`) |
| `undefined`, functions, symbols | Functions throw | Dropped silently |
| Circular references | Supported | Throws |
| Class instances | Become plain objects | Become plain objects |

**Traps:**
- Spread and `Object.assign` look like copies but are shallow.
- Neither deep copy keeps prototypes or methods; copy class instances with a method of their own.

## How do you check if an object has a property? {basic}

```js
const o = { a: undefined };
'a' in o;                    // true: own or inherited
'toString' in o;             // true: inherited from Object.prototype
Object.hasOwn(o, 'a');       // true: own only (ES2022)
o.hasOwnProperty('a');       // true, but breaks for Object.create(null) objects
o.a !== undefined;           // false: the key exists but holds undefined
```

**Pick:** `Object.hasOwn` for "does this object itself have the key"; `in` when inherited keys count (feature detection such as `'fetch' in window`).

**Traps:**
- Checking `o.a !== undefined` misses keys that exist with the value `undefined`.
- Calling `obj.hasOwnProperty` directly fails on objects without a prototype and can be shadowed by a key called `hasOwnProperty`.

## What is the difference between mutable and immutable objects? {intermediate}

**In one line:** a mutable object can be changed after it is created; an immutable one cannot, so every "change" produces a new object.

**Picture it:** a whiteboard (mutable) versus a printed page (immutable): to change the page you print a new one, and anyone holding the old page still sees the old text.

**In JavaScript:** primitives are immutable (`str.toUpperCase()` returns a new string). Objects and arrays are mutable by default; you make them immutable by convention (never mutate, always copy) or enforce it with `Object.freeze`.

```js
// mutating
state.items.push(item);

// immutable update: new objects along the changed path
const next = { ...state, items: [...state.items, item] };
```

**Why immutability helps:**
- **Cheap change detection:** `prev !== next` tells you something changed, which React, Redux and memoisation rely on.
- **No spooky action at a distance:** code holding an old reference is not surprised by changes.
- **Undo and time travel:** keep old versions.

**Cost:** copying more objects and memory churn; libraries like Immer let you write mutating code that produces immutable updates.

## Freeze, seal or preventExtensions: how far does each one lock an object? {intermediate}

**In one line:** three levels of locking an object: `preventExtensions` stops new properties, `seal` also stops deleting them, and `freeze` also makes every existing property read-only.

| | Add | Delete | Change values | Reconfigure |
|---|---|---|---|---|
| `Object.preventExtensions` | No | Yes | Yes | Yes |
| `Object.seal` | No | No | Yes | No |
| `Object.freeze` | No | No | No | No |

```js
const config = Object.freeze({ api: '/v1', retry: { max: 3 } });
config.api = '/v2';         // ignored (TypeError in strict mode)
config.retry.max = 10;      // works: freeze is shallow

Object.isFrozen(config); Object.isSealed(o); Object.isExtensible(o);
```

**Uses:** constants and enums, configuration objects, protecting shared defaults, catching accidental mutation in development.

**Traps:**
- All three are **shallow**. Deep freeze needs a recursive helper.
- In sloppy mode the failed writes are silent; in strict mode they throw.
- They cannot be undone.

## What are getters and setters for? {intermediate}

**In one line:** they let a property run code when it is read (`get`) or assigned (`set`), while callers still use plain property syntax.

```js
class Temperature {
  #celsius = 0;
  get fahrenheit() { return this.#celsius * 9 / 5 + 32; }     // computed on read
  set fahrenheit(f) {
    if (typeof f !== 'number') throw new TypeError('number expected');   // validation on write
    this.#celsius = (f - 32) * 5 / 9;
  }
}
const t = new Temperature();
t.fahrenheit = 212;
t.fahrenheit;     // 212
```

**Uses:** computed or derived values, validation, keeping an old property name working after a refactor, lazy initialisation, and change tracking (Vue 2's reactivity used setters).

**Traps:**
- A getter that does heavy work looks like a cheap field read.
- A setter that assigns to the same property name calls itself forever; store the value elsewhere (a private field).
- `JSON.stringify` and spread call getters and copy the values, not the accessor.

## What are property flags and descriptors? {advanced}

**In one line:** every property has hidden settings: a data property has `value`, `writable`, `enumerable` and `configurable`; an accessor property has `get`, `set`, `enumerable` and `configurable`.

| Flag | When false |
|---|---|
| `writable` | the value cannot be changed |
| `enumerable` | hidden from `for...in`, `Object.keys`, JSON and spread |
| `configurable` | cannot be deleted, and its flags cannot be changed again |

```js
const user = {};
Object.defineProperty(user, 'id', { value: 7, writable: false, enumerable: false, configurable: false });
user.id = 8;              // ignored (throws in strict mode)
Object.keys(user);        // []

Object.getOwnPropertyDescriptor(Math, 'PI');
// { value: 3.14159…, writable: false, enumerable: false, configurable: false }
```

**Traps:**
- `defineProperty` defaults every flag to `false`, while a normal assignment makes them all `true`.
- This is how built-ins hide their methods (array methods are non-enumerable), and how `freeze` works under the hood.

## How do you reliably check whether an object is empty? {basic}

```js
const isEmpty = (o) => Object.keys(o).length === 0;            // own enumerable string keys

const isReallyEmpty = (o) => Reflect.ownKeys(o).length === 0;  // includes symbols and hidden keys

function isEmptyFast(o) {                                     // no array allocation
  for (const k in o) if (Object.hasOwn(o, k)) return false;
  return true;
}
```

**Traps:**
- `obj === {}` is always false: different objects.
- `JSON.stringify(o) === '{}'` is slow and misses symbol keys and keys holding `undefined` or functions.
- `Object.keys(null)` throws; check for `null` first. A `Map` or `Set` uses `.size`, and a `Date` has no keys but is not "empty".

## What are proxies used for? {advanced}

**In one line:** a `Proxy` wraps an object and lets you intercept basic operations on it (get, set, has, delete, function calls and more) through handler functions called traps.

**Picture it:** a receptionist in front of an office: every visitor and every delivery goes through them, and they can log, check, redirect or refuse.

```js
const target = { name: 'Riya' };
const logged = new Proxy(target, {
  get(obj, key, receiver) {
    console.log('read', key);
    return Reflect.get(obj, key, receiver);     // Reflect does the default behaviour
  },
  set(obj, key, value) {
    if (key === 'age' && !Number.isInteger(value)) throw new TypeError('age must be an integer');
    return Reflect.set(obj, key, value);
  },
});
logged.name;        // logs "read name"
logged.age = 'x';   // TypeError
```

**Real uses:**
- **Reactivity:** Vue 3 and MobX track which properties a component reads and re-render when they are set.
- **Immutable-update helpers:** Immer records writes to a draft proxy.
- **Validation and defaults:** reject bad writes, return a default for missing keys.
- **Negative array indexes**, API clients that build URLs from property access, access logging and mocks in tests.

**Traps:**
- Proxies add overhead to every operation; keep them off hot paths.
- Some built-ins (Map, Date, objects with private fields) break when proxied, because their methods expect the real object as `this`.
- A proxy is a different object: `proxy !== target`.

## Why is extending built-in objects not a good idea? {intermediate}

**In one line:** adding methods to `Array.prototype` or `String.prototype` changes them for all code on the page, and your method can clash with other libraries or with a future version of the language.

**The famous example:** the MooTools library added `Array.prototype.flatten`. When the language later added `flat`, it could not be called `flatten`, because shipping it would have broken sites using MooTools. A similar clash forced `contains` to be renamed `includes`.

Other problems:
- Two libraries can define the same method differently; the last one loaded wins.
- Enumerable additions show up in `for...in` loops.
- Readers expect built-ins to behave as documented.

**Do instead:** write a utility function (`flatten(arr)`), a subclass (`class Stack extends Array`), or a wrapper. The one accepted exception is a polyfill that adds a standard method, exactly as specified, only when it is missing.
