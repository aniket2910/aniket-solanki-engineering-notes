---
title: Closures and this
summary: What a closure is and what it is good for, private state, the pitfalls, how this is decided, bind, and this in event handlers and class methods.
---

## What is a closure, and how and why would you use one? {intermediate}

**In one line:** a closure is a function together with the variables of the scope it was created in; the function keeps access to those variables even after that outer scope has finished running.

**Picture it:** a backpack. When a function is created, it packs references to the variables around it and carries the backpack wherever it goes.

**Why it exists:** functions are values that can outlive the call that created them (returned, stored, passed to a timer). For lexical scope to still hold when they run later, the engine must keep their surrounding variables alive. That kept environment is the closure.

```js
function makeCounter() {
  let count = 0;                       // no code outside can touch this
  return {
    increment: () => ++count,
    value: () => count,
  };
}
const c = makeCounter();
c.increment(); c.increment();
c.value();      // 2
c.count;        // undefined: truly private
```

**What closures are used for:**
- **Private state:** counters, caches, the module pattern.
- **Function factories:** `const add5 = add(5)`, currying, partial application.
- **Callbacks that remember context:** event handlers, timers, `fetch(...).then(...)`.
- **Memoisation:** a cache object kept between calls.
- **Once, debounce, throttle:** they store a flag or a timer id between calls.
- **React hooks:** every render's handlers close over that render's props and state.

```js
function once(fn) {
  let done = false, result;
  return (...args) => (done ? result : ((done = true), (result = fn(...args))));
}
```

**Traps:**
- Closures capture **variables, not values**: if the variable changes later, the closure sees the new value.
- The loop bug: with `var`, every closure in the loop shares one variable. `let` gives each iteration its own.

## What are the potential pitfalls of closures? {intermediate}

**In one line:** they can keep large objects alive longer than intended, they can see stale or shared values, and creating many of them in hot code costs memory.

- **Memory retention:** a handler that closes over a large array keeps it alive while the handler is registered. Remove listeners and clear timers when done.

```js
function attach() {
  const big = new Array(1e6).fill('x');
  window.addEventListener('resize', () => console.log(big.length));   // big lives as long as the listener
}
```

- **Stale values (React):** an effect or interval that captured `count` from an old render keeps reading that old value. Use the functional setter `setCount((c) => c + 1)`, a ref, or the right dependency list.
- **Shared values in loops:** `var` in a `for` loop gives every callback the final value.
- **Per-instance methods:** creating methods inside a constructor makes a new function per object, while prototype methods are shared.
- **Debugging:** private state cannot be inspected from outside, except through DevTools' scope view.

## How does this work in JavaScript? {basic}

Also asked: Explain the different ways the this keyword can be bound

**In one line:** for normal functions, `this` is decided at call time by how the function is called; arrow functions have no `this` of their own and use the one from where they were written.

**Picture it:** `this` is the word "me" in a sentence: who "me" is depends on who is speaking right now, not on who wrote the sentence.

The rules, from highest priority to lowest:

| How it is called | `this` is |
|---|---|
| `new Fn()` | the new object |
| `fn.call(obj)`, `fn.apply(obj)`, `fn.bind(obj)()` | `obj` (explicit binding) |
| `obj.fn()` | `obj` (implicit binding: the thing left of the dot) |
| `fn()` | `undefined` in strict mode, the global object in sloppy mode |
| arrow function | `this` of the enclosing scope, always |

```js
const user = {
  name: 'Riya',
  hi() { return this.name; },
};
user.hi();                 // 'Riya'
const hi = user.hi;
hi();                      // undefined (strict) or window.name: the object was lost
hi.call({ name: 'Ann' });  // 'Ann'
```

Also: in a class body and in ES modules, code is strict; at the top level of a module `this` is `undefined`; in DOM event handlers registered with `addEventListener` (normal function), `this` is the element.

**Traps:**
- Saying `this` refers to the function itself, or to where the function was defined (true only for arrow functions).

## What are common pitfalls with this? {basic}

**In one line:** most bugs come from a method being separated from its object, so the call no longer has anything to the left of the dot.

```js
class Player {
  name = 'P1';
  play() { console.log(this.name); }
}
const p = new Player();

setTimeout(p.play, 100);           // undefined: passed as a plain function
button.onclick = p.play;           // this is the button
[1].forEach(function () { this; }); // undefined unless you pass thisArg
```

Fixes:
- Wrap it: `setTimeout(() => p.play(), 100)`.
- Bind it once: `this.play = this.play.bind(this)` in the constructor.
- Use an arrow class field: `play = () => { ... }`.
- Pass `thisArg` to array methods: `arr.forEach(fn, obj)`.

Also: arrow functions as object methods read the outer `this`, not the object; nested normal functions inside a method get their own `this`.

## What does Function.prototype.bind do? {basic}

**In one line:** `fn.bind(thisValue, ...args)` returns a new function whose `this` is permanently set, optionally with some arguments filled in ahead of time.

```js
const module = { x: 42, getX() { return this.x; } };
const unbound = module.getX;
const bound = unbound.bind(module);
bound();                          // 42

function multiply(a, b) { return a * b; }
const triple = multiply.bind(null, 3);
triple(5);                        // 15: bind fills arguments from the left
```

A simple polyfill shows the idea:

```js
Function.prototype.myBind = function (ctx, ...pre) {
  const fn = this;
  return function (...later) { return fn.apply(ctx, [...pre, ...later]); };
};
```

**Traps:**
- Binding is permanent: `bound.call(other)` still uses the bound `this`. Only `new` overrides it.
- Arrow functions ignore `bind`'s `this` (but still take the preset arguments).
- `bind` in a React render creates a new function every render, which breaks `memo` comparisons.

## How does this work in event handlers? {basic}

**In one line:** with `addEventListener` and a normal function, `this` is the element the listener is attached to (same as `event.currentTarget`); with an arrow function, it is whatever `this` was outside.

```js
button.addEventListener('click', function () {
  this.classList.toggle('on');     // this === button === event.currentTarget
});

button.addEventListener('click', (e) => {
  e.currentTarget.classList.toggle('on');   // arrow: use the event object instead
});
```

Inside a class component or class-based widget, pass a bound method or an arrow field so `this` stays the instance:

```js
class Menu {
  constructor(el) { el.addEventListener('click', this.onClick); }
  onClick = (e) => { this.open = !this.open; };
}
```

**Traps:**
- `event.target` is the element that was actually clicked (maybe a child); `this` and `currentTarget` are the element with the listener.
- `removeEventListener` needs the same function reference, so a bound function must be stored to be removed.

## What is the advantage of using an arrow function for a method in a constructor? {basic}

**In one line:** the arrow function captures the instance's `this` when it is created, so the method keeps working when passed around as a callback.

```js
function Counter() {
  this.count = 0;
  this.inc = () => { this.count++; };        // this is always this instance
}
const c = new Counter();
setTimeout(c.inc, 10);                       // works

class Counter2 {
  count = 0;
  inc = () => { this.count++; };             // same idea as a class field
}
```

**The cost:** each instance gets its own copy of the function instead of sharing one on the prototype, it does not appear on the prototype (so it cannot be overridden by subclasses with `super.inc()`), and it is harder to mock in tests. Worth it for callbacks such as event handlers; not for every method.
