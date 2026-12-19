---
title: Syntax and arrays
summary: Spread, rest and destructuring, loops and control flow, the ternary and switch, dot vs bracket access, and working with arrays.
---

## What does ... do when you spread an array or an object? {basic}

**In one line:** `...value` expands an iterable (array, string, set) into separate elements or arguments, or an object's own properties into another object literal.

**Picture it:** emptying a bag onto the table so each item lies on its own.

```js
const a = [1, 2], b = [3];
const all = [...a, ...b, 4];            // [1, 2, 3, 4]
Math.max(...all);                       // 4, instead of Math.max.apply(null, all)
const copy = [...a];                    // shallow copy
const chars = [...'hey'];               // ['h', 'e', 'y']
const unique = [...new Set([1, 1, 2])]; // [1, 2]

const base = { theme: 'dark', size: 'm' };
const user = { ...base, size: 'l' };    // later keys win: { theme: 'dark', size: 'l' }
```

**Why it helps:** it replaces `concat`, `slice()`, `apply` and `Object.assign` with one readable syntax, and it makes immutable updates easy, which React state relies on.

**Traps:**
- Spread copies are **shallow**: nested objects are still shared.
- Object spread copies only own enumerable properties, not the prototype, getters (it calls them and copies the result) or non-enumerable keys.
- Spreading a very large array into a function call can exceed the argument limit.

## How is spread different from rest syntax? {basic}

**In one line:** both use `...`; spread expands one value into many (on the right side, in calls and literals), rest gathers many into one (in parameters and destructuring patterns).

```js
// rest: gather
function sum(...nums) { return nums.reduce((s, n) => s + n, 0); }
const [first, ...others] = [1, 2, 3];   // first = 1, others = [2, 3]
const { id, ...rest } = { id: 1, a: 2 }; // rest = { a: 2 }

// spread: expand
sum(...[1, 2, 3]);
```

**Picture it:** spread empties the bag; rest sweeps whatever is left on the table back into a bag.

**Traps:**
- A rest element must come last: `[...a, b] = arr` is a syntax error.

## How does a function accept any number of arguments with rest parameters? {basic}

**In one line:** `function f(a, ...rest)` collects all remaining arguments into a real array.

**Why they replaced `arguments`:** `arguments` is array-like (no `map`, `filter`), always holds every argument, and does not exist in arrow functions. Rest parameters are a real array, hold only the extras, and work everywhere.

```js
function log(level, ...messages) {
  console.log(`[${level}]`, messages.join(' '));
}
log('info', 'server', 'started');   // [info] server started

const wrap = (fn) => (...args) => fn(...args);   // forward any arguments
```

**Traps:**
- Only one rest parameter, and it must be last.
- `fn.length` does not count the rest parameter (or parameters with defaults).

## What is destructuring assignment? {basic}

**In one line:** a pattern on the left side that unpacks values from arrays (by position) or objects (by name) into variables.

```js
const [x, y = 0, , z] = [1, undefined, 2, 3];  // x=1, y=0 (default), skip one, z=3
[x, y] = [y, x];                               // swap without a temp

const { name, age: years = 18, address: { city } = {} } = user;
// renamed age → years with a default, nested city with a fallback object

function draw({ width = 100, height = 50 } = {}) {}   // named options with defaults
```

**Why it helps:** it reads like the data's shape, makes options objects clean, and is how React hooks return values (`const [count, setCount] = useState(0)`).

**Traps:**
- Defaults apply only for `undefined`, not `null`.
- Destructuring `null` or `undefined` throws: `const { a } = null`. Add a `= {}` default.
- A statement that starts with `{` is a block, so assigning to existing variables needs parentheses: `({ a } = obj);`.

## What constructs do you use to iterate over object properties and array items? {basic}

**In one line:** for arrays, `for...of`, `forEach`, `map`/`filter`/`reduce`, or an index `for` loop; for objects, `Object.keys/values/entries` with `for...of`, or `for...in` with care.

```js
const arr = ['a', 'b'];
for (const item of arr) {}                    // values; supports break
for (const [i, item] of arr.entries()) {}     // index and value
arr.forEach((item, i) => {});                 // no break

const obj = { a: 1, b: 2 };
for (const [key, value] of Object.entries(obj)) {}  // own enumerable keys only
for (const key in obj) {
  if (Object.hasOwn(obj, key)) {}             // for...in also walks inherited keys
}
```

**Traps:**
- `for...in` on an array gives string indexes, includes inherited enumerable keys, and has no guaranteed order for some keys. Use it for objects only, if at all.
- `for...of` does not work on plain objects (they are not iterable).
- `forEach` ignores `return` values and cannot be stopped with `break`; it also does not wait for `async` callbacks.

## What are the different ways to iterate over an array? {basic}

| Method | Returns | Use for |
|---|---|---|
| `for (let i...)` | nothing | full control, going backwards, fastest in hot loops |
| `for...of` | nothing | readable loop with `break`/`continue` and `await` |
| `forEach` | `undefined` | a side effect per item |
| `map` | new array, same length | transforming each item |
| `filter` | new array, subset | keeping some items |
| `reduce` | any single value | sums, grouping, building objects |
| `find` / `findIndex` / `findLast` | first match or index | lookups that stop early |
| `some` / `every` | boolean | checks that stop early |
| `flatMap` | new flat array | map and flatten one level |

```js
const total = orders.filter((o) => o.paid).map((o) => o.amount).reduce((s, n) => s + n, 0);
```

**Traps:**
- Using `map` just to loop (it builds an array you throw away). Use `forEach` or `for...of`.
- `reduce` with no initial value fails on an empty array.

## How do you access the index of an element while iterating? {basic}

```js
arr.forEach((item, index) => {});
arr.map((item, index) => `${index}: ${item}`);
for (const [index, item] of arr.entries()) {}
for (let i = 0; i < arr.length; i++) { arr[i]; }
```

**Traps:**
- `for...of` on the array itself gives values only; use `.entries()` for pairs.
- `for...in` gives the index as a string (`'0'`), so `index + 1` becomes `'01'`.

## Which array methods add, remove or replace items, and which ones change the original? {basic}

**In one line:** the classic methods change the array in place (`push`, `pop`, `shift`, `unshift`, `splice`, `arr[i] =`); the non-mutating versions return a new array (spread, `slice`, `filter`, `map`, and ES2023's `toSpliced`, `with`, `toSorted`, `toReversed`).

```js
const a = [1, 2, 3];
a.push(4);            // end      → [1, 2, 3, 4]
a.pop();              // end      → [1, 2, 3]
a.unshift(0);         // start    → [0, 1, 2, 3]
a.shift();            // start    → [1, 2, 3]
a.splice(1, 1, 9);    // at index 1 remove 1, insert 9 → [1, 9, 3]
a[0] = 7;             // update

// without mutating (what React state needs)
const added = [...a, 4];
const removed = a.filter((x) => x !== 9);
const updated = a.map((x, i) => (i === 0 ? 10 : x));
const replaced = a.with(1, 5);       // ES2023
```

**Traps:**
- `sort` and `reverse` mutate too; `toSorted`/`toReversed` do not.
- `delete arr[i]` leaves a hole and does not change `length`.
- `shift`/`unshift` are O(n) because every index moves.

## What are break and continue for? {basic}

**In one line:** `break` leaves the nearest loop or `switch` entirely; `continue` skips the rest of the current iteration and moves to the next.

```js
for (const n of [1, 2, 3, 4, 5]) {
  if (n === 2) continue;   // skip 2
  if (n === 4) break;      // stop at 4
  console.log(n);          // 1, 3
}

outer: for (const row of grid) {
  for (const cell of row) if (cell === target) break outer;   // labels exit nested loops
}
```

**Traps:**
- Neither works inside `forEach`, because each iteration is a separate function call. Use `for...of`, `some` or `find` when you need to stop early.

## When is a ternary clearer than if/else? {basic}

**In one line:** `condition ? a : b` is an expression that evaluates to `a` when the condition is truthy and `b` otherwise.

```js
const label = count === 1 ? 'item' : 'items';
return <p>{loading ? 'Loading…' : data.title}</p>;   // in JSX, where if statements are not allowed
```

**Why it exists:** `if` is a statement, so it cannot sit inside an expression (a template literal, an argument, JSX). The ternary can.

**Traps:**
- Nesting ternaries quickly becomes unreadable; switch to `if` or a lookup object.
- Do not use it only for side effects (`ok ? save() : null`); use `if`.

## What is the switch statement for? {basic}

**In one line:** it compares one value against several `case` values using strict equality and runs the matching branch, falling through to the next case unless you `break`.

```js
switch (status) {
  case 'draft':
  case 'review':        // two cases share one branch
    return 'editable';
  case 'published':
    return 'live';
  default:
    return 'unknown';
}
```

A lookup object is often cleaner for simple mappings:

```js
const label = { draft: 'editable', review: 'editable', published: 'live' }[status] ?? 'unknown';
```

**Traps:**
- Forgetting `break` runs the next case too.
- `case` uses `===`, so `'1'` does not match `1`.
- `let` declarations in different cases share one block; wrap a case in braces if it declares variables.

## What is the difference between dot notation and bracket notation? {basic}

**In one line:** `obj.key` needs a fixed, valid identifier written in the code; `obj[expr]` takes any expression, so it handles variables, keys with spaces or dashes, numbers and symbols.

```js
user.name;               // fixed key
user['first-name'];      // not a valid identifier
const field = 'email';
user[field];             // key chosen at run time
user[Symbol.iterator];   // symbol keys
const obj = { [`id_${n}`]: 1 };   // computed key in a literal
```

**Traps:**
- `user.field` reads the key literally called `"field"`, not the variable's value.
- Bracket access with user-controlled keys can reach `__proto__` or `constructor`. Validate keys, or use a `Map` or `Object.create(null)`.
