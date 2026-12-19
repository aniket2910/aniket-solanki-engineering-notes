---
title: Variables, scope and hoisting
summary: var, let and const, the three kinds of scope, lexical scoping, hoisting and the temporal dead zone, strict mode, and why the global scope is off limits.
---

## What are the differences between var, let and const? {basic}

**In one line:** `var` is function-scoped, hoisted as `undefined` and can be redeclared; `let` and `const` are block-scoped, sit in the temporal dead zone until their line runs, and cannot be redeclared; `const` also cannot be reassigned.

**Picture it:** `var` is a notice pinned to the building's front door, visible on every floor; `let` and `const` are notes left in one room.

**Why let and const were added (ES2015):** `var` leaked out of `if` blocks and loops, which caused the classic bug where every callback created in a loop saw the final value.

| | var | let | const |
|---|---|---|---|
| Scope | Function | Block | Block |
| Hoisted | Yes, as `undefined` | Yes, but in the TDZ | Yes, but in the TDZ |
| Redeclare in same scope | Allowed | Error | Error |
| Reassign | Allowed | Allowed | Error |
| Top level creates `window.x` | Yes | No | No |

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i));  // 3 3 3: one shared i
for (let j = 0; j < 3; j++) setTimeout(() => console.log(j));  // 0 1 2: a new j per iteration

const user = { name: 'A' };
user.name = 'B';   // fine: the object is mutable
user = {};         // TypeError: the binding is constant
```

**Traps:**
- Saying `const` makes a value immutable. It freezes the binding, not the object. Use `Object.freeze` for a shallow read-only object.
- Default to `const`, use `let` only when the value really changes, and do not use `var` in new code.

## What is scope, and what is the difference between global, function and block scope? {basic}

**In one line:** scope is the region of code where a name can be used; global scope is everywhere, function scope is one function body, and block scope is one pair of braces (for `let`, `const` and `class`).

**Picture it:** nested rooms with one-way windows. From an inner room you can see out into every outer room, but nobody outside can see in.

```js
const app = 'notes';            // global scope

function load() {
  var count = 0;                // function scope: visible anywhere in load
  if (true) {
    let item = 'x';             // block scope: only inside these braces
    var leaked = 'y';           // var ignores the block: function-scoped
  }
  console.log(leaked);          // 'y'
  console.log(item);            // ReferenceError
}
```

When a name is used, the engine looks in the current scope, then each enclosing scope outward, up to the global one. This chain of lookups is the **scope chain**. If the name is not found anywhere, reading it throws a `ReferenceError`.

**Traps:**
- Forgetting that `var` and function declarations inside a block are function-scoped (function declarations in blocks have odd, mode-dependent rules; avoid them).
- Modules have their own top-level scope: a top-level `const` in an ES module is not global.

## What is lexical scoping? {basic}

**In one line:** a function's scope is fixed by where it is written in the source code, not by where it is called from.

**Picture it:** a function carries the address it was born at. Whatever room it is later carried into, it still looks things up from its home address.

```js
const label = 'global';
function show() { console.log(label); }
function run() {
  const label = 'inside run';
  show();          // 'global': show looks where it was defined, not where it was called
}
run();
```

**Why it matters:** lexical scoping is what makes closures work. Because the scope is decided at write time, the engine can remember the surrounding variables for each function it creates.

**Traps:**
- Confusing scope with `this`. Scope is lexical; `this` (outside arrow functions) is decided by how the function is called.

## What is hoisting? {basic}

Also asked: Explain the difference in hoisting between var, let and const

**In one line:** before code in a scope runs, the engine registers every declaration in that scope, so names exist from the top; `var` starts as `undefined`, functions start fully defined, and `let`/`const`/`class` exist but cannot be touched until their line runs.

**Picture it:** before a meeting starts, the organiser writes every attendee's name on the board. Some arrive early (functions), some have a placeholder chair (`var`), and some are named but the door stays locked until their time (`let`, `const`).

**Why it happens:** the engine parses and sets up each scope before executing it, in two phases: creation (allocate every declared name) then execution. Nothing physically moves to the top; that is just the visible effect.

```js
console.log(a);   // undefined: var is created and set to undefined
var a = 1;

console.log(b);   // ReferenceError: cannot access 'b' before initialization
let b = 2;

greet();          // works: the whole function was created up front
function greet() { console.log('hi'); }
```

The gap between the start of the scope and the `let`/`const` line is the **temporal dead zone (TDZ)**.

```js
let x = 'outer';
{
  console.log(x);   // ReferenceError, not 'outer': the inner x is hoisted and shadows it
  let x = 'inner';
}
```

**Traps:**
- Saying `let` and `const` are "not hoisted". They are; the TDZ is the proof, because the inner `x` above blocks the outer one.
- `typeof` on a TDZ variable throws, unlike `typeof` on an undeclared one.

## How does hoisting affect function declarations and function expressions? {advanced}

**In one line:** a function declaration is hoisted with its body, so it can be called before its line; a function expression is only a value assigned to a variable, so it follows that variable's hoisting rule.

```js
sayHi();                          // works
function sayHi() {}

sayBye();                         // TypeError: sayBye is not a function (it is undefined)
var sayBye = function () {};

sayLater();                       // ReferenceError: TDZ
const sayLater = () => {};
```

**Picture it:** a declaration is a printed name card on the table before the meeting; an expression is a card someone writes out partway through.

When a `var` and a function declaration share a name, the function wins at creation time, and a later assignment then overwrites it:

```js
console.log(typeof f);   // 'function'
var f = 1;
function f() {}
console.log(typeof f);   // 'number'
```

**Why it matters:** declaration hoisting lets you put the main logic at the top of a file and the helpers below it. Expressions are useful when you want the function to exist only after a certain point, or to choose between functions.

**Traps:**
- A named function expression's name is only visible inside itself: `const f = function inner() {}`; `inner` is not defined outside.
- Classes are not like function declarations: `new A()` before `class A {}` throws (TDZ).

## What problems can hoisting cause, and how do you avoid them? {intermediate}

**In one line:** with `var`, hoisting hides bugs, because using a variable before assigning it gives `undefined` instead of an error; using `let`/`const`, declaring before use, and turning on strict mode and a linter removes the problem.

**The problems:**
- **Silent `undefined`:** `if (total > 100)` reads `undefined > 100`, which is false, with no error.
- **Accidental shadowing:** a `var` declared later in a function hides an outer variable of the same name from the top of the function.

```js
var message = 'global';
function show() {
  console.log(message);   // undefined, not 'global'
  if (false) { var message = 'local'; }
}
```

- **Loop closures:** a single `var` shared by every iteration.
- **Name clashes:** a function declaration and a variable with the same name overwrite each other.

**How to avoid them:**
1. Use `const` by default and `let` when you must reassign; never `var`.
2. Declare variables at the top of the block that uses them.
3. Define functions before calling them, or keep declarations deliberate.
4. Use ES modules or strict mode, and ESLint rules such as `no-use-before-define` and `no-var`.

## Why should you avoid touching the global scope? {intermediate}

**In one line:** every script on the page shares one global scope, so your globals can collide with other scripts, browser APIs and future language features, and anything can change them.

**Picture it:** the global scope is the office fridge. Label a container "lunch" and someone else's "lunch" will replace it.

**What goes wrong:**
- **Collisions:** two scripts both define `init` or `$`, and the last one loaded wins.
- **Overwriting the platform:** a global named `name`, `status` or `event` clashes with `window` properties.
- **Hidden coupling:** any code can read or change a global, so bugs are hard to trace and code is hard to test.
- **Memory:** globals live for the life of the page and are never collected.

**What to do instead:**
- Use ES modules (`type="module"`), where each file has its own scope.
- In old code, wrap scripts in an IIFE.
- If something must be global, expose one namespace object, for example `window.MyApp`.
- Use strict mode so a forgotten declaration throws instead of creating a global.

**Traps:**
- Forgetting that a top-level `var` or function declaration in a classic script becomes a `window` property, while top-level `let`/`const` do not (they are global but not on `window`).

## What is 'use strict' for? {advanced}

**In one line:** it opts a script or function into strict mode, which turns silent mistakes into errors, removes some confusing features and lets engines optimise better.

**Why it exists (ES5, 2009):** the language could not change its old behaviour without breaking existing sites, so the fixes were made opt-in through a string that older engines simply ignore.

What changes:
- Assigning to an undeclared variable throws instead of creating a global.
- `this` inside a plain function call is `undefined`, not the global object.
- Writing to a read-only or non-writable property throws, instead of failing silently.
- Duplicate parameter names are a syntax error.
- `with` is not allowed, and `eval` cannot create variables in the surrounding scope.
- Octal literals like `010` are a syntax error.
- `delete` on a plain variable is a syntax error.

```js
'use strict';
function f() { return this; }
f();             // undefined (sloppy mode: window)
mistyped = 5;    // ReferenceError
```

**Traps:**
- ES modules and class bodies are strict automatically; the directive is mainly needed in classic scripts.
- It must be the first statement in the file or function, or it is just an unused string.
- Concatenating a strict file with a sloppy one can flip the whole bundle's mode.
