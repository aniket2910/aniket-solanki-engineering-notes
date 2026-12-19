---
title: Types and values
summary: The eight types, checking them, null vs undefined, converting strings to numbers, == vs ===, symbols and template literals.
---

## What are the data types in JavaScript? {basic}

**In one line:** seven primitive types (string, number, bigint, boolean, undefined, null, symbol) plus one structural type, object, which covers arrays, functions, dates, maps and everything else.

**Picture it:** a primitive is a value written on a sticky note; an object is a locker, and your variable holds only the locker number.

**Why it matters:** the split decides how values are copied and compared. Primitives are copied by value and compared by value. Objects are copied and compared by reference.

| Type | Example | Note |
|---|---|---|
| string | `'hi'` | Immutable; every "change" makes a new string |
| number | `42`, `3.14`, `NaN`, `Infinity` | One 64-bit float type for all numbers |
| bigint | `9007199254740993n` | Integers beyond 2^53 − 1 |
| boolean | `true` | |
| undefined | `undefined` | "No value was assigned" |
| null | `null` | "Deliberately empty" |
| symbol | `Symbol('id')` | A unique value, mostly used as a property key |
| object | `{}`, `[]`, `() => {}`, `new Date()` | Everything that is not a primitive |

```js
let a = 1;
let b = a; b++;            // a is still 1: the number was copied
const x = { n: 1 };
const y = x; y.n++;        // x.n is 2: both point at the same object
```

**Traps:**
- Saying "array" or "function" is a separate type. Both are objects (functions are callable objects).
- Forgetting `bigint` and `symbol`, which interviewers use to check that your list is current.
- Thinking `typeof null === 'object'` means null is an object. It is a primitive; that result is a bug from the first version of the language, kept for compatibility.

## How do you check the type of a value? {basic}

**In one line:** `typeof` for primitives and functions, `Array.isArray` for arrays, `=== null` for null, and `instanceof` or `Object.prototype.toString` for the kind of object.

**Picture it:** `typeof` reads the label on the box. It can tell "box" from "letter", but every box says "object" whatever is inside.

```js
typeof 'a'            // 'string'
typeof 1n             // 'bigint'
typeof undefined      // 'undefined'
typeof Symbol()       // 'symbol'
typeof (() => {})     // 'function'
typeof null           // 'object'  (historic bug)
typeof []             // 'object'

Array.isArray([])                         // true
value === null                            // the only reliable null check
new Date() instanceof Date                // true
Object.prototype.toString.call([])        // '[object Array]'
Object.prototype.toString.call(null)      // '[object Null]'
Number.isNaN(NaN)                         // true; typeof NaN is 'number'
```

**Traps:**
- `instanceof` fails across realms: an array from an iframe is not `instanceof Array` in the parent page. `Array.isArray` works everywhere.
- `typeof undeclaredVariable` returns `'undefined'` instead of throwing, which is why it was the old way to feature-detect globals.
- Using the global `isNaN('abc')` (true, because it converts first). `Number.isNaN` does not convert.

## What is the difference between null, undefined and undeclared? {basic}

**In one line:** undeclared means the name was never declared (reading it throws), undefined means it exists but holds nothing yet, and null is an empty value you set on purpose.

**Picture it:** undeclared is a room that was never built; undefined is a built room nobody has moved into; null is a room someone deliberately emptied.

```js
console.log(missing);        // ReferenceError: missing is not defined
let a;  console.log(a);      // undefined (declared, never assigned)
let b = null;                // empty on purpose

typeof missing               // 'undefined' (no error)
null == undefined            // true  (loose equality treats them as the same)
null === undefined           // false
```

How to check each:
- **undeclared:** `typeof x === 'undefined'` without an error, or wrap the read in `try/catch`.
- **undefined:** `x === undefined`.
- **null:** `x === null`.
- **either of the last two:** `x == null` or `x ?? fallback`.

**Why it matters:** assigning to an undeclared name in sloppy mode silently creates a global variable. Strict mode turns that into a `ReferenceError`, one of the main reasons to use it.

**Traps:**
- Using `undefined` yourself to mean "empty". Use `null` for "deliberately empty" so the two stay distinguishable.
- JSON has `null` but no `undefined`: `JSON.stringify({ a: undefined })` drops the key entirely.

## Number(), parseInt() or unary plus: how do you turn text into a number? {basic}

**In one line:** `Number(str)` (or unary `+str`) for a whole-string conversion, and `parseInt(str, 10)` / `parseFloat(str)` when the string may carry trailing text.

```js
Number('42')        // 42
Number('42px')      // NaN: the whole string must be numeric
Number('')          // 0   (surprise)
+'3.5'              // 3.5

parseInt('42px', 10)   // 42: reads digits until the first non-digit
parseInt('0x1A')       // 26: radix guessed from the prefix
parseFloat('3.5kg')    // 3.5
Math.trunc(Number('7.9'))  // 7
```

**Picture it:** `Number` is a strict inspector who rejects the whole crate if one item is wrong; `parseInt` is a forklift that takes the crates it can from the front of the line.

**Traps:**
- Leaving out the radix in `parseInt`. Always pass `10`.
- `['1', '2', '3'].map(parseInt)` gives `[1, NaN, NaN]`, because `map` passes the index as the radix.
- `Number('')` and `Number(' ')` are `0`, and `Number(null)` is `0`, but `Number(undefined)` is `NaN`. Validate before converting user input.
- Check the result with `Number.isNaN`, not `=== NaN` (NaN is not equal to itself).

## What is the difference between == and ===? {basic}

**In one line:** `===` compares type and value with no conversion; `==` first converts the two sides to a common type using a set of rules, then compares.

**Picture it:** `===` is a passport check (same person, same passport); `==` lets people through if they look similar enough after a quick costume change.

**Why `==` exists:** the early language aimed at casual scripting, where `'5' == 5` being true felt friendly. The conversion rules turned out to be hard to remember, so most style guides now ban `==`.

```js
0 == ''           // true   ('' becomes 0)
0 == '0'          // true
'' == '0'         // false  (both strings: compared as strings)
null == undefined // true
null == 0         // false  (null only loosely equals undefined)
[] == false       // true   ([] → '' → 0, false → 0)
NaN == NaN        // false
NaN === NaN       // false
Object.is(NaN, NaN)  // true; Object.is(0, -0) is false
```

The one common, accepted use of `==` is `value == null`, which is true for both `null` and `undefined`.

**Traps:**
- Saying `==` "only compares values". It compares after conversion, and conversion is not transitive: `0 == ''` and `0 == '0'` but `'' != '0'`.
- Forgetting that objects compare by reference under both: `{} === {}` is false.

## When is a Symbol a better key than a string? {intermediate}

**In one line:** a symbol is a guaranteed-unique primitive, used as a property key that can never clash with another key and is skipped by normal enumeration.

**Picture it:** a string key is a name tag anyone can copy; a symbol is a key cut for one lock only.

**Why they were added (ES2015):** libraries kept adding properties to shared objects and colliding with each other's names. The language also needed a way to add new protocols (like iteration) to all objects without breaking existing code that already used names such as `iterator`.

```js
const id = Symbol('id');
const user = { name: 'Riya', [id]: 42 };

Object.keys(user)                 // ['name']: symbols are hidden from keys, for...in and JSON
user[id]                          // 42
Object.getOwnPropertySymbols(user)  // [Symbol(id)]

Symbol('a') === Symbol('a')       // false: every call is unique
Symbol.for('app') === Symbol.for('app')  // true: the global registry shares by name
```

Well-known symbols let you hook into language behaviour:

```js
class Range {
  constructor(from, to) { this.from = from; this.to = to; }
  *[Symbol.iterator]() { for (let i = this.from; i <= this.to; i++) yield i; }
}
[...new Range(1, 3)]   // [1, 2, 3]
```

Others include `Symbol.toPrimitive`, `Symbol.hasInstance` and `Symbol.asyncIterator`.

**Traps:**
- Calling them private. They are hidden from casual enumeration, not secret: `Reflect.ownKeys` lists them. Real privacy comes from `#private` class fields or closures.
- `new Symbol()` throws; symbols are created by calling `Symbol()`.

## What can template literals do that normal quotes cannot? {basic}

**In one line:** backtick strings that allow `${expression}` interpolation and real line breaks, replacing string concatenation.

```js
const name = 'Riya', items = 3;
const msg = `Hi ${name}, you have ${items} item${items === 1 ? '' : 's'}.`;

const html = `
  <li class="${items > 0 ? 'full' : 'empty'}">
    ${name}
  </li>`;
```

**Why they exist:** building strings with `+` was noisy and error-prone, and multi-line strings needed `\n` plus concatenation.

**Traps:**
- Interpolating user input into HTML with a template literal does not escape anything. `` el.innerHTML = `<p>${comment}</p>` `` is an XSS hole; use `textContent` or a sanitiser.
- Whitespace and line breaks inside the backticks are kept literally.

## What are tagged templates? {intermediate}

**In one line:** a function placed before a template literal receives the literal's string parts and the interpolated values separately, and decides what to return.

**Picture it:** instead of handing over a finished letter, you hand over the form and the answers separately, so the clerk can check each answer before filling the form in.

```js
function tag(strings, ...values) {
  // strings: ['Hi ', ', you owe ', '']   values: ['Riya', 20]
  return strings.reduce((out, s, i) => out + s + (i < values.length ? `<b>${values[i]}</b>` : ''), '');
}
tag`Hi ${'Riya'}, you owe ${20}`;   // 'Hi <b>Riya</b>, you owe <b>20</b>'
```

**Where they are used:**
- **Safe escaping:** an `html` tag escapes every value but trusts the literal parts. Lit's `html` works this way.
- **SQL:** libraries such as `postgres.js` turn ``sql`select * from users where id = ${id}` `` into a parameterised query, so the value can never become SQL.
- **CSS-in-JS:** styled-components' ``styled.div`color: ${...}` ``.
- **`String.raw`:** a built-in tag that keeps backslashes as typed.

**Traps:**
- The `strings` array always has one more entry than `values` (it can start or end with an empty string).
- `strings.raw` holds the unprocessed text, which is what `String.raw` returns.
