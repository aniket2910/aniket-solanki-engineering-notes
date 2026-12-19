---
title: Functions
summary: Declarations vs expressions, parameters and arguments, call and apply, arrow functions, constructors, higher-order functions, callbacks, recursion, default parameters and IIFEs.
---

## What is the difference between function foo() {} and var foo = function () {}? {basic}

**In one line:** the first is a function declaration, hoisted with its body so it can be called anywhere in its scope; the second assigns a function expression to a `var`, so before that line `foo` is `undefined`.

```js
foo();                      // works
function foo() {}

bar();                      // TypeError: bar is not a function
var bar = function () {};
```

Other differences:
- A declaration must have a name; an expression can be anonymous or named (`function inner() {}`, where `inner` is visible only inside it, which helps recursion and stack traces).
- An expression can be used anywhere a value is allowed: as an argument, a return value, inside a condition.

**Traps:**
- Declarations inside `if` blocks behave differently in sloppy and strict mode. Use an expression when the function depends on a condition.

## What is the difference between a parameter and an argument? {basic}

**In one line:** parameters are the names in the function definition; arguments are the actual values passed in a call.

```js
function greet(name, greeting = 'Hi') {}   // name, greeting: parameters
greet('Riya');                             // 'Riya': the argument
```

JavaScript does not enforce the count: missing arguments become `undefined` (or the default), and extra ones are available through rest parameters or `arguments`.

**Traps:**
- `fn.length` is the number of parameters before the first default or rest parameter, not the number of arguments passed.

## What is the difference between .call and .apply? {basic}

**In one line:** both call a function right away with a chosen `this`; `call` takes the arguments one by one, `apply` takes them as an array. (Memory aid: **a**pply, **a**rray; **c**all, **c**omma.)

```js
function intro(greeting, mark) { return `${greeting}, ${this.name}${mark}`; }
const user = { name: 'Riya' };

intro.call(user, 'Hi', '!');      // 'Hi, Riya!'
intro.apply(user, ['Hi', '!']);   // 'Hi, Riya!'
intro.bind(user, 'Hi')('?');      // 'Hi, Riya?': bind returns a new function for later
```

**Why `apply` was common:** before spread, it was the only way to pass an array as arguments (`Math.max.apply(null, nums)`). Today `Math.max(...nums)` and `fn.call(obj, ...args)` cover that.

**Traps:**
- Neither changes `this` for arrow functions; an arrow function always uses the `this` of where it was written.

## What is a use case for arrow functions? {basic}

**In one line:** short callbacks, and any callback that needs the surrounding `this`, because arrow functions do not have their own `this`, `arguments` or `super`.

**Why they were added:** before ES2015, callbacks inside methods lost `this`, so code was full of `var self = this` and `.bind(this)`.

```js
class Timer {
  seconds = 0;
  start() {
    setInterval(() => { this.seconds++; }, 1000);   // this is the Timer
  }
}

const doubled = [1, 2, 3].map((n) => n * 2);
const toObject = () => ({ ok: true });              // wrap an object literal in parentheses
```

**When not to use them:**
- Object methods that need `this` to be the object: `const o = { n: 1, get: () => this.n }` reads the outer `this`.
- Constructors: arrow functions cannot be called with `new` and have no `prototype`.
- DOM handlers that rely on `this` being the element.
- Functions that need `arguments` (use rest parameters instead).

## What is the difference between function Person(){}, const person = Person() and const person = new Person()? {basic}

**In one line:** the first defines a function; the second calls it as a plain function, so `person` is whatever it returns (`undefined` here); the third calls it as a constructor, creating a new object linked to `Person.prototype` and returning it.

```js
function Person(name) { this.name = name; }

const a = Person('Riya');      // sloppy mode: sets window.name, a is undefined
                               // strict mode: TypeError, this is undefined
const b = new Person('Riya');  // { name: 'Riya' }, b instanceof Person is true
```

What `new` does, in order:
1. Creates an empty object.
2. Sets its prototype to `Person.prototype`.
3. Runs `Person` with `this` bound to the new object.
4. Returns the new object, unless the function returns some other object.

**Traps:**
- Forgetting `new` with an old-style constructor silently writes to the global object in sloppy mode. ES2015 classes throw if called without `new`.

## What is a higher-order function? {basic}

**In one line:** a function that takes a function as an argument, returns a function, or both.

**Why it is possible:** functions in JavaScript are first-class values: they can be stored, passed and returned like numbers.

```js
[1, 2, 3].map((n) => n * 2);                 // map takes a function

const multiplier = (k) => (n) => n * k;      // returns a function
const triple = multiplier(3);
triple(4);                                   // 12

function withLogging(fn) {                   // takes and returns a function
  return (...args) => {
    console.log('calling', fn.name, args);
    return fn(...args);
  };
}
```

**Where they show up:** array methods, `setTimeout`, event listeners, middleware (`app.use`), debounce and throttle, React's `memo` and higher-order components.

## What is a callback, and who decides when it runs? {basic}

**In one line:** a callback is a function you pass to other code so it can call you back later, either right away (synchronous, like `map`) or when something finishes (asynchronous, like a timer or a file read).

**Picture it:** leaving your number with a shop so they call you when the order is ready, instead of standing at the counter.

```js
// synchronous callback
[3, 1, 2].sort((a, b) => a - b);

// asynchronous callback
button.addEventListener('click', () => console.log('clicked'));
setTimeout(() => console.log('later'), 1000);
fs.readFile('a.txt', 'utf8', (err, text) => {      // Node's error-first style
  if (err) return console.error(err);
  console.log(text);
});
```

**Why promises replaced most async callbacks:** callbacks nest ("callback hell"), each one must handle its own errors, and you hand control to the other code (it might call you twice, never, or synchronously). Promises give one value, once, with chaining and a single error path.

**Traps:**
- Throwing inside an async callback cannot be caught by a `try/catch` around the call that scheduled it.

## What is a typical use case for anonymous functions? {intermediate}

**In one line:** one-off functions that are only used in one place: callbacks, IIFEs, and functions returned from other functions.

```js
setTimeout(function () { console.log('done'); }, 100);
items.filter((x) => x.active);
(function () { /* private setup */ })();
```

**Trade-off:** anonymous functions are short, but they show up as `(anonymous)` in stack traces and cannot call themselves. Naming a function expression (`function retry() {}`) fixes both. Engines now also infer names from assignments: `const save = () => {}` has `save.name === 'save'`.

## How does a recursive function work, and what stops it? {basic}

**In one line:** a function that calls itself on a smaller part of the problem until it reaches a base case that stops it.

**Picture it:** Russian dolls: open one, find a smaller one, until the last doll does not open.

```js
function flatten(arr) {
  return arr.reduce((out, x) => out.concat(Array.isArray(x) ? flatten(x) : x), []);
}
flatten([1, [2, [3, [4]]]]);   // [1, 2, 3, 4]

function countNodes(node) {
  if (!node) return 0;                                       // base case
  return 1 + node.children.reduce((s, c) => s + countNodes(c), 0);
}
```

**Good fits:** trees and nested data (the DOM, JSON, file systems, menus), divide and conquer (merge sort), and backtracking.

**Traps:**
- No base case, or one that is never reached, gives `RangeError: Maximum call stack size exceeded`.
- Deep inputs (tens of thousands of levels) can overflow the stack. JavaScript engines (except Safari) do not do tail-call optimisation, so convert to a loop with an explicit stack.
- Naive recursion can repeat work exponentially (Fibonacci); add memoisation.

## When does a default parameter value apply? {basic}

**In one line:** `function f(a = 1)` uses the default when the argument is missing or `undefined`.

```js
function connect(host = 'localhost', port = 5432, opts = {}) {}
connect(undefined, 6543);           // host falls back, port is 6543
connect(null);                      // host is null: null is a real value

function range(start, end = start + 10) {}   // defaults can use earlier parameters
function need(name = required('name')) {}    // or call a function, evaluated at call time
```

**Why they exist:** the old pattern `port = port || 5432` broke for valid falsy values like `0` or `''`.

**Traps:**
- Defaults are evaluated on each call, so `opts = {}` is a fresh object every time (unlike Python).
- Defaults can refer only to parameters to their left.

## Why does function foo(){}(); not work as an IIFE, and how do you fix it? {advanced}

**In one line:** when a line starts with `function`, the parser reads a function declaration, and the following `()` is then a syntax error; wrapping the function in parentheses turns it into an expression that can be called immediately.

```js
function foo() {}();          // SyntaxError: the () after a declaration is not a call

(function foo() {})();        // works
(function foo() {}());        // works too
(() => {})();                 // arrow IIFE
void function () {}();        // any operator forces expression context
```

**Why IIFEs were used:** before modules, they were the way to get a private scope so variables did not leak into the global scope (the module pattern), and to capture a loop variable per iteration.

**Today:** ES modules and block-scoped `let`/`const` cover most of this. An async IIFE is still handy where top-level `await` is not available: `(async () => { await main(); })();`.

**Traps:**
- A missing semicolon on the previous line can make `(function(){})()` be read as a call of that line's value. A leading `;` avoids it.
