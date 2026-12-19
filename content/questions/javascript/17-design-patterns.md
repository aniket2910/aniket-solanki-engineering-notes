---
title: Design patterns in JavaScript
summary: What patterns are for, and the ones asked most in JavaScript rounds - Singleton, Factory, Observer, Module, Prototype, Decorator, Strategy and Command.
---

## Why do developers talk in design patterns? {basic}

**In one line:** design patterns are named, proven solutions to problems that keep coming up in software design; they are templates for structuring code, not code to copy.

**Why they matter:**
- **Shared vocabulary:** "use an observer here" says a lot in three words.
- **Proven trade-offs:** each pattern comes with known costs and benefits.
- **Flexible code:** most patterns reduce coupling so parts can change independently.

The classic catalogue (the 1994 "Gang of Four" book) groups them as **creational** (how objects are made), **structural** (how they are combined) and **behavioural** (how they communicate). JavaScript adds its own idioms, such as the module pattern, because functions and closures make many class-based patterns simpler.

**Traps:**
- Forcing patterns where a plain function would do. Reach for one when you feel the problem it solves.

The Design patterns section of this site covers the principles and the full catalogue in more depth.

## What is the Singleton pattern? {basic}

**In one line:** making sure a class has only one instance, with one global access point to it.

**Picture it:** a country has one central bank; everyone who needs it goes to the same one.

```js
// In ES modules, a module is evaluated once, so an exported object is already a singleton
// db.js
class Database { constructor(url) { this.url = url; } }
export const db = new Database(process.env.DATABASE_URL);

// The class-based version
class Config {
  static #instance;
  static get() { return (Config.#instance ??= new Config()); }
}
Config.get() === Config.get();   // true
```

**Use for:** a database pool, a logger, an app-wide store, a cache.

**Costs:** it is global state in disguise; hidden dependencies make code harder to test (you cannot easily swap in a fake), and shared mutable state causes surprises. Prefer passing the instance in (dependency injection) where testing matters.

## How does a Factory hide the way objects are made? {intermediate}

**In one line:** a function or method that creates objects for you, hiding which concrete type is created and how, so callers depend on what they need, not on constructors.

```js
function createNotifier(channel, config) {
  switch (channel) {
    case 'email': return new EmailNotifier(config.smtp);
    case 'sms':   return new SmsNotifier(config.sms);
    case 'push':  return new PushNotifier(config.fcm);
    default: throw new Error(`Unknown channel: ${channel}`);
  }
}
const notifier = createNotifier(user.preferredChannel, config);
notifier.send('Your order shipped');    // same interface whatever was created
```

Factory functions are also the usual JavaScript alternative to classes:

```js
const createCounter = (start = 0) => {
  let n = start;                      // private through the closure
  return { inc: () => ++n, get: () => n };
};
```

**Use when:** the type to create depends on run-time data or configuration; creation is complex; you want to swap implementations in tests.

## What is the Observer pattern and when is it used? {intermediate}

**In one line:** a subject keeps a list of observers and notifies all of them when something changes, so the subject does not need to know who is listening or what they do.

**Picture it:** a newsletter: subscribers sign up, the publisher sends each issue to the list, and nobody has to keep checking for news.

```js
class Emitter {
  #handlers = new Map();
  on(event, fn) {
    (this.#handlers.get(event) ?? this.#handlers.set(event, new Set()).get(event)).add(fn);
    return () => this.#handlers.get(event).delete(fn);    // unsubscribe
  }
  emit(event, data) {
    this.#handlers.get(event)?.forEach((fn) => fn(data));
  }
}

const cart = new Emitter();
const off = cart.on('change', (items) => renderBadge(items.length));
cart.emit('change', [{ id: 1 }]);
off();
```

**Where it is used:** DOM events, Node's `EventEmitter`, state stores (Redux `subscribe`, Zustand), RxJS observables, websocket messages, reactive frameworks.

**Traps:**
- Forgetting to unsubscribe leaks memory and calls handlers for things that are gone.
- Long chains of events are hard to follow when debugging.

## What is the Module pattern and how does it help encapsulation? {intermediate}

**In one line:** using a function scope (originally an IIFE) to keep variables private and return only a public API, so internal state cannot be touched from outside.

```js
const counterModule = (function () {
  let count = 0;                          // private
  function log() { console.log(count); }  // private
  return {
    increment() { count++; log(); },      // public
    reset() { count = 0; },
  };
})();

counterModule.increment();
counterModule.count;                      // undefined
```

**History:** before ES modules, every script shared the global scope; this pattern (and its "revealing module" variant) was the main way to avoid collisions and hide internals. ES modules give the same encapsulation per file natively: anything not exported is private.

## What is the Prototype pattern? {basic}

**In one line:** creating new objects by cloning an existing object (the prototype) instead of building them from a class, useful when setting up an object from scratch is costly or when you want variations of a configured object.

In JavaScript this is built into the language: objects inherit directly from other objects.

```js
const baseEnemy = {
  health: 100,
  attack() { return `${this.name} attacks`; },
};

const goblin = Object.create(baseEnemy, { name: { value: 'Goblin' } });   // shares behaviour
const clone = { ...configuredWidget, id: newId() };                       // copy and vary
```

**Use for:** many similar objects with shared behaviour, objects with expensive setup (clone a pre-configured one), and run-time composition without class hierarchies.

## How does a Decorator add behaviour without changing the original? {intermediate}

**In one line:** wrapping an object or function to add behaviour while keeping the same interface, so features can be stacked without changing the original or creating a subclass for every combination.

**Picture it:** a coffee order: start with coffee, wrap it in "milk", then "extra shot"; each wrapper adds to the price and the description, and the result is still a coffee.

```js
function withRetry(fn, attempts = 3) {
  return async (...args) => {
    for (let i = 1; ; i++) {
      try { return await fn(...args); }
      catch (err) { if (i >= attempts) throw err; }
    }
  };
}
function withTiming(fn) {
  return async (...args) => {
    const t = performance.now();
    try { return await fn(...args); } finally { console.log(fn.name, performance.now() - t, 'ms'); }
  };
}

const fetchUser = withTiming(withRetry(rawFetchUser));   // stacked decorators
```

**Where you see it:** Express middleware, React higher-order components (`withRouter`, `memo`), TypeScript and the TC39 `@decorator` syntax in frameworks like Angular and NestJS, and logging or caching wrappers.

## What is the Strategy pattern? {intermediate}

**In one line:** defining a family of interchangeable algorithms behind one interface and choosing one at run time, instead of a growing `if/else` or `switch` inside one function.

**Picture it:** a navigation app: the same "route me home" request, with driving, walking or transit swapped in.

```js
const shipping = {
  standard: (order) => 40,
  express: (order) => 120,
  free: (order) => (order.total >= 999 ? 0 : 40),
};

function shippingCost(order, strategy = 'standard') {
  return shipping[strategy](order);
}

// adding "same-day" means adding a key, not editing a switch
shipping.sameDay = (order) => 250;
```

**Use for:** pricing and discount rules, payment providers, sorting or validation rules, authentication methods (Passport's strategies are exactly this).

**Why it helps:** each algorithm is isolated and testable, and new ones are added without touching existing code (the open/closed principle).

## How does the Command pattern turn an action into an object? {intermediate}

**In one line:** turning a request into an object that holds everything needed to perform it (and often to undo it), so requests can be queued, logged, retried or reversed.

**Picture it:** a waiter writes your order on a ticket; the ticket can wait in a queue, be handed to any cook, or be cancelled.

```js
class AddTextCommand {
  constructor(doc, text) { this.doc = doc; this.text = text; }
  execute() { this.doc.content += this.text; }
  undo() { this.doc.content = this.doc.content.slice(0, -this.text.length); }
}

class Editor {
  history = [];
  run(cmd) { cmd.execute(); this.history.push(cmd); }
  undo() { this.history.pop()?.undo(); }
}

const editor = new Editor();
editor.run(new AddTextCommand(doc, 'Hello'));
editor.undo();
```

**Use for:** undo and redo, macro recording, job queues, keyboard shortcut maps, and transactional operations. Redux actions are a close cousin: plain objects that describe what should happen.
