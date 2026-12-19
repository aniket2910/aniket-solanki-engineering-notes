---
title: Creational Patterns
summary: How objects get created without the rest of the code depending on concrete classes. Simple factory, Factory Method, Abstract Factory, Builder, Singleton (and why it's often an anti-pattern), Prototype and Object Pool, each with a kid-level analogy, a real-life example, TypeScript code, and when not to use it.
category: Code Design
order: 112
---

## The problem: `new` is a hard-coded decision

Every `new StripeClient()` or `new PostgresRepository()` in your business logic is a decision baked into that line: *which* class, configured *how*. Change the decision (a new payment provider, a test fake, a different environment) and you edit every place that says `new`.

In 1994 Erich Gamma, Richard Helm, Ralph Johnson and John Vlissides (the "Gang of Four", or GoF) published *Design Patterns*, a catalogue of 23 object-oriented patterns in three groups:

| Group | Question | Page |
|---|---|---|
| **Creational** | How are objects created? | This page |
| **Structural** | How are objects composed into bigger structures? | [Structural patterns](/fundamentals/structural-patterns) |
| **Behavioral** | How do objects communicate and share responsibility? | [Behavioral patterns](/fundamentals/behavioral-patterns) |

Creational patterns **move the decision about what to create into one place**, so the rest of the code asks for "a payment gateway" and gets the right one.

## At a glance

| Pattern | Intent | Kid version |
|---|---|---|
| **Simple factory** | One function decides which class to create | You ask the ice-cream shop for "chocolate"; you don't make it yourself |
| **Factory Method** | Subclasses decide which class to create | Each bakery branch makes "today's bread" its own way |
| **Abstract Factory** | Create *families* of related objects that match | A furniture set: chair, table and sofa all in the same style |
| **Builder** | Build a complex object step by step | Ordering a sandwich: bread, then filling, then sauce, then "done" |
| **Singleton** | Exactly one instance, globally reachable | The school has one principal's office |
| **Prototype** | Create by copying an existing object | Photocopy a filled-in form and change only the name |
| **Object Pool** | Reuse expensive objects instead of creating new ones | Library books: borrow, return, someone else borrows |

## Simple factory

Not one of the original 23, but the most common in real code: a function or static method that picks and builds the right implementation.

```ts
interface Notifier { send(to: string, msg: string): Promise<void>; }

function createNotifier(channel: 'email' | 'sms' | 'push'): Notifier {
  switch (channel) {
    case 'email': return new EmailNotifier(sesClient);
    case 'sms':   return new SmsNotifier(twilioClient);
    case 'push':  return new PushNotifier(fcmClient);
  }
}

await createNotifier(user.preferredChannel).send(user.id, 'Your order shipped');
```

The `switch` lives in **one** place; every caller just depends on `Notifier`. When you add WhatsApp, you change the factory, not every caller.

**Real-life example:** a car rental desk. You say "SUV for 3 days"; they decide which car comes out of the garage.

**Real software:** `createContentRepository()` in this playbook, `React.createElement`, `document.createElement('div')`, database driver factories that return a Postgres or MySQL dialect from a connection string.

## Factory Method

**Intent:** define an interface for creating an object, but let **subclasses** decide which class to instantiate. The base class contains the workflow; one step of it ("create the thing") is overridden.

```ts
abstract class ReportExporter {
  export(data: Row[]): Buffer {
    const writer = this.createWriter();      // the factory method
    writer.writeHeader(data[0]);
    data.forEach(row => writer.writeRow(row));
    return writer.finish();
  }
  protected abstract createWriter(): Writer;
}
class CsvExporter  extends ReportExporter { createWriter() { return new CsvWriter(); } }
class XlsxExporter extends ReportExporter { createWriter() { return new XlsxWriter(); } }
```

**Real-life example:** a franchise. Head office defines the process (take order, cook, serve), but each branch decides which local supplier makes the bread.

**Real software:** UI frameworks where a base dialog calls `createButton()` and each platform returns its own button; test frameworks where `createApp()` is overridden in test subclasses.

In modern TypeScript you'll often see the same idea without inheritance: pass a factory *function* in (`new ReportExporter(() => new CsvWriter())`). That's composition over inheritance ([design principles](/fundamentals/design-principles)).

## Abstract Factory

**Intent:** create **families of related objects** that must be used together, without naming their concrete classes.

```ts
interface CloudFactory {
  storage(): BlobStore;
  queue(): MessageQueue;
  secrets(): SecretStore;
}
class AwsFactory implements CloudFactory {
  storage() { return new S3Store(); }
  queue()   { return new SqsQueue(); }
  secrets() { return new AwsSecretsManager(); }
}
class LocalFactory implements CloudFactory {        // for dev and tests
  storage() { return new DiskStore('./tmp'); }
  queue()   { return new InMemoryQueue(); }
  secrets() { return new EnvSecrets(); }
}

const cloud: CloudFactory = process.env.NODE_ENV === 'test' ? new LocalFactory() : new AwsFactory();
```

The guarantee is **consistency**: you can't accidentally pair an S3 store with an in-memory queue meant for tests.

**Real-life example:** IKEA furniture collections. Pick a collection and the chair, table and shelf all match; you never end up with one modern chair at a Victorian table.

**Real software:** UI themes (a dark-theme factory returns matching buttons, inputs and dialogs), cross-platform widget toolkits, and cloud-agnostic SDK layers.

**Cost:** adding a new *kind* of product (say `cache()`) means changing every factory. It's great for many families of a fixed set of products, and awkward when the set of products keeps growing.

## Builder

**Intent:** separate building a complex object from its final representation, so you can build it step by step and with optional parts, and so it's valid when you get it.

**The problem it solves:** the "telescoping constructor":

```ts
new HttpRequest('POST', url, headers, body, 3000, 3, true, undefined, 'json');  // what is `true`?
```

**With a builder:**

```ts
const request = new HttpRequestBuilder('POST', url)
  .header('Authorization', `Bearer ${token}`)
  .json({ amount: 50 })
  .timeout(3000)
  .retries(3)
  .build();                       // validates: e.g. a POST with a body needs a content type
```

Each step reads clearly, optional parts are optional, and `build()` is the single place that enforces rules and returns an immutable object.

**Real-life example:** ordering at a sandwich shop. You go step by step (bread, filling, extras, sauce), you can skip steps, and the sandwich is only handed over when it's complete.

**Real software:** query builders (Knex, TypeORM's `createQueryBuilder`), `new URL()` with `searchParams`, test-data builders (`aUser().withRole('admin').build()`), HTTP clients, and Protobuf message builders.

In TypeScript, an **options object** (`new HttpRequest({ method, url, timeout: 3000 })`) solves much of the same problem more simply. Reach for a full builder when construction has steps, rules or many valid combinations.

## Singleton

**Intent:** ensure a class has exactly **one instance** and give global access to it.

```ts
class Config {
  private static instance?: Config;
  private constructor(readonly values: Record<string, string>) {}
  static get(): Config {
    return (Config.instance ??= new Config(loadFromEnv()));
  }
}
```

In Node.js, **a module is effectively a singleton**: `export const db = new Pool(…)` is created once and cached by the module system, so most JavaScript code never needs the class version.

**Real-life example:** a country has one president at a time, and everyone refers to "the president" without passing them around.

**Why it's often called an anti-pattern:**

| Problem | Why |
|---|---|
| Hidden dependencies | Any function can call `Config.get()`, so its signature lies about what it needs |
| Hard to test | Tests share global state and can't easily substitute a fake |
| Concurrency hazards | Lazy creation can race in multi-threaded runtimes (Java's double-checked locking saga) |
| "One per process" isn't "one per system" | With 50 pods there are 50 "singletons"; they're not a coordination mechanism |

**Better:** create the single instance once at startup and **inject it** where needed. A DI container's "singleton scope" (the NestJS default) gives you one instance without global access ([enterprise application patterns](/fundamentals/enterprise-application-patterns)).

**Legitimate uses:** a connection pool, a logger, a metrics registry, configuration, created once and injected.

**System design link:** "exactly one in the whole cluster" (one scheduler, one leader) needs [leader election](/fundamentals/consensus-and-leader-election), not a singleton class.

## Prototype

**Intent:** create new objects by **copying** an existing one, instead of building from scratch.

```ts
const defaultDashboard = { theme: 'light', widgets: ['sales', 'traffic'], refreshSec: 60 };
const myDashboard = structuredClone(defaultDashboard);   // deep copy
myDashboard.widgets.push('errors');                       // the template is untouched
```

Useful when construction is expensive (parsed templates, configured game objects) or when users start from a template.

**Real-life example:** a photocopied form already filled with the company details; you just add your name.

**Real software:** JavaScript itself is prototype-based (`Object.create(proto)`); "duplicate slide" and "use as template" features; cloning a configured canvas node; game engines spawning enemies from a prefab.

**Pitfall:** shallow copies share nested objects, so the "copy" mutates the original. Use `structuredClone` or explicit deep copies.

## Object Pool

**Intent:** keep a set of expensive-to-create objects ready, hand them out, and take them back, instead of creating and destroying them each time.

**Real-life example:** shopping trolleys at a supermarket. You take one, use it, return it; the shop doesn't build a new trolley per customer.

**Real software:** **database connection pools** are the canonical case: opening a Postgres connection means a TCP handshake, TLS, authentication and a server process, so `pg.Pool` keeps, say, 10 open and lends them out. Also thread pools, HTTP keep-alive agents and worker pools. Pool size is a capacity decision: too small and requests queue; too big and the database runs out of connections ([serverless](/fundamentals/serverless) shows what happens with 1,000 un-pooled functions).

## Choosing a creational pattern

| Situation | Pattern |
|---|---|
| Pick one implementation from a config value or input | Simple factory |
| A base workflow with one creation step that varies | Factory Method (or pass a factory function) |
| Several related objects that must match | Abstract Factory |
| Many optional parameters, validation, step-by-step construction | Builder (or an options object) |
| One shared instance per process | Create once at startup and inject (DI singleton scope) |
| Start from a template or copy an expensive object | Prototype |
| Expensive resources reused under load | Object pool |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Every `new` should go through a factory." | Value objects and simple classes are fine to construct directly. Factories pay off where the *choice* of class varies. |
| "Singleton is the right way to share one instance." | Create once and inject. Global access hides dependencies and hurts testing. |
| "A singleton guarantees one instance in my system." | One per process. Across pods, it's one per pod. |
| "Factory Method and simple factory are the same." | A simple factory is one function choosing a class; Factory Method is an overridable creation step inside a base workflow. |
| "Builders are needed for any object with many fields." | In TypeScript, a typed options object often suffices; use a builder when construction has steps or rules. |

## Interview questions

### Q: What problem do creational patterns solve?
They take the decision about which concrete class to create, and how to configure it, out of the code that uses the object. Callers depend on an interface, and one place (a factory, builder or DI container) owns the choice. That makes swapping implementations, environments and test fakes a one-place change.

### Q: Factory Method vs Abstract Factory?
Factory Method is a single overridable creation step inside a larger workflow, varying one product. Abstract Factory is an object that creates a whole family of related products that must match, like all AWS adapters or all dark-theme widgets. One varies a product; the other varies a consistent set of products.

### Q: Why is Singleton considered an anti-pattern, and what do you do instead?
It's global state in disguise: dependencies become hidden, tests share state and can't substitute fakes, and lazy initialisation can race. It also only means one per process, not one per system. Instead, create the instance once at application startup and inject it; DI containers do this with a singleton scope.

### Q: When would you use a Builder?
When an object has many optional parts, has to be built in steps, or must satisfy rules before it's valid: HTTP requests, SQL queries, complex test data. The builder gives readable construction and one `build()` method that validates and returns an immutable result. For a few optional fields, a typed options object is simpler.

### Q: Walk me through how a database connection pool works and why it's needed.
Opening a connection costs a TCP and TLS handshake, authentication and, in Postgres, a whole server process. The pool opens N connections up front; a request borrows one, runs its queries and returns it, and if none are free it waits up to a timeout. That makes queries fast and caps the load on the database at N connections per instance.

### Q: How would you design notification sending so a new channel needs minimal changes?
Define a `Notifier` interface and implement Email, SMS and Push behind it, then use a factory (or DI registry) that maps a channel name to an implementation. Adding WhatsApp means one new class and one registration line, and callers never change. That's a factory supporting the open/closed principle.

### Q: Why, from first principles, does a factory make code easier to test?
Code that calls `new StripeClient()` can only ever use Stripe, so tests hit the real API or need module-mocking tricks. Code that receives its object from a factory or constructor can be handed a fake, because the creation decision is outside it. Tests then control behaviour directly and run without any network.

## Interview soundbites

- "Callers ask for a `Notifier`; the factory decides which one. Adding a channel touches one place."
- "I'd use an Abstract Factory so the AWS and local adapters can never be mixed."
- "Builders for complex construction with validation; an options object when it's just optional fields."
- "No global singletons: create once at startup, inject everywhere."
- "A singleton is one per process; one per cluster needs leader election."

## Further reading

- Erich Gamma, Richard Helm, Ralph Johnson & John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software*.
- Eric Freeman & Elisabeth Robson, *Head First Design Patterns*: an approachable introduction.
- Joshua Bloch, *Effective Java*: static factory methods and builders.
- Related: [Structural patterns](/fundamentals/structural-patterns), [Behavioral patterns](/fundamentals/behavioral-patterns), [SOLID principles](/fundamentals/solid-principles).
