---
title: SOLID Principles
summary: The five object-oriented design principles explained from the problem each one solves, with a kid-level analogy, a real-life software example, before-and-after TypeScript, how to spot a violation, when following it too strictly hurts, and how SOLID scales up to services and architecture.
category: Code Design
order: 110
---

## The problem: code that's scary to change

Most code is easy to write the first time. The trouble starts on the tenth change. You add a payment method and break invoices. You fix a bug in reporting and the email template changes. A small feature needs edits in fifteen files, and the tests need a real database to run.

That pain has a common cause: **pieces of code that know too much about each other** (high coupling) and **classes that do too many unrelated things** (low cohesion). In the early 2000s Robert C. Martin ("Uncle Bob") collected five principles that keep coupling low and cohesion high, and Michael Feathers arranged their initials into **SOLID**.

They aren't laws. They're **ways of arranging code so the next change touches as little as possible.** Every principle answers the same question: *when requirement X changes, how many places must I edit, and how many things might break?*

## The five at a glance

| Letter | Principle | One-line meaning | Kid version |
|---|---|---|---|
| **S** | Single Responsibility | A module should have one reason to change | A toothbrush is for teeth; don't also use it to clean shoes |
| **O** | Open/Closed | Add new behaviour by adding code, not editing working code | Add new Lego bricks to your castle; don't smash the walls you already built |
| **L** | Liskov Substitution | A subtype must work anywhere its parent type is expected | If Mum says "bring me a cup", any cup must hold water, including the fancy one |
| **I** | Interface Segregation | Don't force clients to depend on methods they don't use | A TV remote for grandma has just big buttons, not 80 she never presses |
| **D** | Dependency Inversion | High-level policy depends on abstractions, not on concrete details | A lamp plugs into any wall socket; it isn't wired straight into one power station |

## S: Single Responsibility Principle

**Precise meaning:** a module should be responsible to **one actor**, meaning one group of people whose requests change it. It's often misquoted as "a class should do one thing". The real test is: *who asks for changes to this code?*

**Real-life analogy:** in a restaurant the chef cooks, the waiter serves, the cashier takes money. If the chef also handled the bills, a new tax rule would mean retraining the chef and risking burnt food.

**Violation:**

```ts
class Invoice {
  calculateTotal() { /* pricing rules: finance team asks for changes */ }
  toPdf()          { /* layout: design team asks for changes */ }
  save()           { /* SQL: platform team asks for changes */ }
}
```

Three different teams change this one class for three different reasons. A layout tweak risks breaking the tax maths, and they all collide in code review.

**Fix:** split along the actors.

```ts
class InvoiceCalculator { total(invoice: Invoice): Money { /* … */ } }
class InvoicePdfRenderer { render(invoice: Invoice): Buffer { /* … */ } }
class InvoiceRepository  { save(invoice: Invoice): Promise<void> { /* … */ } }
```

**How to spot a violation:** a class name with "And" or "Manager"; a file that changes in most pull requests; imports from unrelated areas (PDF library *and* database driver *and* email client); tests that need everything mocked.

**When it goes too far:** splitting every function into its own class. If two things always change together for the same people, they belong together.

**Real-world example:** a NestJS app separates the controller (HTTP shape), the service (business rules) and the repository (persistence). Changing a route doesn't touch the rules; changing the database doesn't touch the route.

## O: Open/Closed Principle

**Precise meaning:** software entities should be **open for extension** (you can add behaviour) but **closed for modification** (you don't edit code that already works and is tested). Bertrand Meyer coined it in 1988; the modern reading is "extend through abstractions and composition".

**Real-life analogy:** a power strip. To power a new gadget you plug it into a free socket. You don't open the strip and rewire it.

**Violation:**

```ts
function shippingCost(order: Order): number {
  if (order.method === 'standard') return 5;
  if (order.method === 'express')  return 15;
  if (order.method === 'drone')    return 25;   // every new method edits this function
  throw new Error('unknown');
}
```

Every new shipping method means editing, retesting and redeploying this function, and the same `if` chain is probably copied into the delivery-time and tracking code too.

**Fix:** each method becomes a plug-in that follows one interface (this is the Strategy pattern, see [behavioral patterns](/fundamentals/behavioral-patterns)).

```ts
interface ShippingMethod { cost(order: Order): number; etaDays(): number; }

const methods: Record<string, ShippingMethod> = {
  standard: new StandardShipping(),
  express:  new ExpressShipping(),
  drone:    new DroneShipping(),     // new file + one registry line; old code untouched
};
```

**How to spot a violation:** long `switch` or `if/else` chains on a type field, repeated in several places; "shotgun surgery", where one new case means edits in many files.

**When it goes too far:** building plug-in systems for things that will never vary. Wait until the second or third case appears ("rule of three"), then extract the abstraction.

**Real-world examples:** Express and Koa middleware (add behaviour by adding middleware, not by editing the framework); ESLint and Webpack plug-ins; payment providers behind one interface.

## L: Liskov Substitution Principle

**Precise meaning:** if code works with a type `T`, it must keep working, **with the same expectations**, when given any subtype `S`. Barbara Liskov stated it in 1987. A subtype must not demand more (stronger preconditions), promise less (weaker postconditions), or throw surprises the parent never did.

**Real-life analogy:** a rental company promises "a car". If you get one with no reverse gear, it *is* a car, but your plan of parking breaks. A valid substitute keeps every promise the original made.

**The classic violation:**

```ts
class Rectangle {
  constructor(protected w: number, protected h: number) {}
  setWidth(w: number)  { this.w = w; }
  setHeight(h: number) { this.h = h; }
  area() { return this.w * this.h; }
}
class Square extends Rectangle {
  setWidth(w: number)  { this.w = w; this.h = w; }   // surprise!
  setHeight(h: number) { this.w = h; this.h = h; }
}

function stretch(r: Rectangle) { r.setWidth(5); r.setHeight(4); return r.area(); } // expects 20
stretch(new Square(1, 1));   // returns 16: the caller's reasonable expectation is broken
```

Mathematically a square is a rectangle; *behaviourally*, a mutable square isn't a substitute for a mutable rectangle.

**A more everyday violation:**

```ts
class FileStorage { save(key: string, data: Buffer) { /* … */ } }
class ReadOnlyStorage extends FileStorage {
  save() { throw new Error('read only'); }   // callers of FileStorage never expected this
}
```

**Fixes:** don't inherit just to reuse code; model the real capabilities (`Readable` and `Writable` interfaces); prefer composition; make shapes immutable.

**How to spot a violation:** subclasses that throw `NotImplemented`; callers doing `if (x instanceof Special)` before using a base type; overridden methods that ignore their input.

**Real-world example:** every storage adapter behind a `BoardStorage` or `Cache` interface (localStorage, API, Redis, in-memory) must behave the same for the caller, including on misses and errors. If the Redis version throws where the memory version returns `null`, swapping them breaks the app.

## I: Interface Segregation Principle

**Precise meaning:** no client should be forced to depend on methods it doesn't use. Prefer several small, role-based interfaces over one large one.

**Real-life analogy:** a restaurant gives children a kids' menu. They can still order food; they just aren't handed the wine list.

**Violation:**

```ts
interface Worker {
  work(): void;
  eat(): void;
  attendMeeting(): void;
}
class Robot implements Worker {
  work() { /* … */ }
  eat() { throw new Error('robots do not eat'); }          // forced to implement it
  attendMeeting() { throw new Error('not invited'); }
}
```

Now `Robot` changes whenever the meeting API changes, even though it never uses it, and the throwing stubs are also Liskov violations.

**Fix:**

```ts
interface Workable { work(): void; }
interface Feedable { eat(): void; }
class Robot implements Workable { work() { /* … */ } }
class Human implements Workable, Feedable { work() {} eat() {} }
```

**Real-world examples:** a reporting service that only reads orders depends on an `OrderReader` interface, not the whole `OrderRepository` with deletes and bulk updates. At the API level, GraphQL and BFFs apply the same idea: each client gets only the shape it needs.

**When it goes too far:** one interface per method everywhere. Group methods that the same clients always use together.

## D: Dependency Inversion Principle

**Precise meaning:** high-level modules (business rules) shouldn't depend on low-level modules (databases, HTTP clients, SDKs). **Both depend on abstractions**, and the abstraction is owned by the high-level side. "Inversion" means the source-code dependency points *against* the flow of control: the business logic calls the database at runtime, but in the code the database adapter depends on an interface the business logic defines.

**Real-life analogy:** your phone charger has a standard plug. The house doesn't care whether you plug in a phone, a lamp or a laptop, and the lamp doesn't care which power station made the electricity. The **socket standard** is the abstraction both sides agree on.

**Violation:**

```ts
import { Pool } from 'pg';
import Stripe from 'stripe';

class CheckoutService {
  private db = new Pool({ /* … */ });        // hard-wired to Postgres
  private stripe = new Stripe('sk_…');        // hard-wired to Stripe
  async checkout(cart: Cart) { /* rules mixed with SQL and SDK calls */ }
}
```

Testing needs a real database and Stripe. Switching payment provider means rewriting checkout.

**Fix:**

```ts
// owned by the business layer
interface OrderRepository { save(order: Order): Promise<void>; }
interface PaymentGateway  { charge(amount: Money, token: string): Promise<ChargeId>; }

class CheckoutService {
  constructor(private orders: OrderRepository, private payments: PaymentGateway) {}
  async checkout(cart: Cart) { /* pure business rules */ }
}

// details depend on the abstraction
class PostgresOrderRepository implements OrderRepository { /* … */ }
class StripePaymentGateway implements PaymentGateway { /* … */ }

// tests: new CheckoutService(new InMemoryOrders(), new FakePayments())
```

**DIP vs dependency injection:** DIP is the principle (depend on abstractions). Dependency injection is a technique for supplying the concrete implementation from outside, usually through the constructor. DI containers (NestJS, Angular, Spring) automate the wiring. See [enterprise application patterns](/fundamentals/enterprise-application-patterns).

**Real-world example:** this playbook's code depends on a `ContentRepository` interface and persists boards through a `BoardStorage` interface, so localStorage could be swapped for an API without touching the UI.

## How the five fit together

```
 SRP  → split code by reason to change            (small, focused modules)
 ISP  → give each client a small interface         (small, focused contracts)
 DIP  → make modules depend on those interfaces    (arrows point at abstractions)
 OCP  → add behaviour as new implementations       (extend without editing)
 LSP  → ensure every implementation is a true substitute (so OCP and DIP are safe)
```

DIP and ISP create the seams; OCP uses the seams to add features; LSP keeps the seams trustworthy; SRP decides where the seams go.

## SOLID at the architecture level

The same ideas apply to services, which makes them useful in system design interviews too:

| Principle | In code | In architecture |
|---|---|---|
| SRP | One class per reason to change | One service per business capability and team ([microservices](/fundamentals/microservices-vs-monolith)) |
| OCP | Plug-ins and strategies | New consumers subscribe to events without changing the publisher ([pub/sub](/fundamentals/messaging-and-scaling-patterns)) |
| LSP | Subtypes honour the contract | API versions stay backward compatible; any replica can serve any request |
| ISP | Role interfaces | BFF per client; GraphQL; small focused APIs ([service architecture](/fundamentals/service-architecture-patterns)) |
| DIP | Depend on interfaces | Hexagonal architecture; services depend on contracts and events, not on each other's databases |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "SRP means a class does one thing." | It means one *reason to change*, one group of people asking for changes. A class can have several methods serving that one purpose. |
| "OCP means never edit existing code." | Bugs get fixed and code gets refactored. OCP means *new variations* shouldn't require editing working code. |
| "A square is a rectangle, so inheritance is fine." | LSP is about behaviour, not taxonomy. If a subtype breaks callers' expectations, it isn't a valid subtype. |
| "DIP is the same as dependency injection." | DIP is the principle; DI is one way to achieve it. |
| "More interfaces always mean better design." | An interface with one implementation and no test double often adds indirection for nothing. |
| "SOLID only applies to OOP languages." | The ideas (cohesion, small contracts, depending on abstractions) apply equally to functional code, modules and services. |

## Interview questions

### Q: Explain SOLID in one sentence each.
S: a module has one reason to change. O: add new behaviour by adding code, not editing working code. L: a subtype must work anywhere its parent is expected. I: don't make clients depend on methods they don't use. D: business logic depends on abstractions it owns, and the details implement them.

### Q: Give an example of an SRP violation you'd fix.
A `UserService` that validates sign-ups, hashes passwords, sends welcome emails and writes audit logs. Marketing changes the email, security changes hashing and compliance changes the audit format, so it changes for three reasons. I'd split it into a registration service that coordinates, plus a password hasher, a notifier and an audit logger behind interfaces.

### Q: Why, from first principles, is the Square–Rectangle example a Liskov violation?
Code written against `Rectangle` reasonably assumes width and height can be set independently. `Square` silently changes both, so a function that sets 5 by 4 and expects area 20 gets 16. The subtype is mathematically valid but behaviourally breaks the parent's contract, and that contract is what substitutability is about.

### Q: How does dependency inversion make code testable?
The business class receives its collaborators through interfaces, usually in the constructor, instead of creating a database pool or SDK client itself. Tests pass in-memory fakes, so they run in milliseconds with no infrastructure, and production wiring passes the real adapters. The business rules never change between the two.

### Q: Walk me through adding a new payment method in a codebase that follows OCP.
Write a new class implementing the `PaymentMethod` interface, register it in the factory or DI container, and add its tests. Checkout, refunds and reporting work through the interface, so none of them change. If adding it requires editing a `switch` in five places, the code isn't open for extension.

### Q: When would you deliberately not apply SOLID?
In a script, a prototype or code with a single implementation that's unlikely to vary, extra interfaces and layers cost more than they save. I apply the principles where change is expected: integration points, business rules that vary, and code shared by several teams.

### Q: How does SOLID relate to microservices?
SRP becomes one service per business capability and team; ISP becomes small, client-focused APIs or BFFs; DIP becomes depending on contracts and events instead of another service's database; OCP becomes adding consumers to an event without changing the publisher; LSP becomes keeping API versions backward compatible.

## Interview soundbites

- "SRP isn't 'one method'; it's one reason to change. I split by who asks for the change."
- "New payment method? New class, one registration line, no edits to checkout. That's open/closed."
- "Liskov is about behaviour, not taxonomy; a square isn't a substitutable rectangle if it's mutable."
- "Business rules own the interfaces; Postgres and Stripe are plug-ins. That's why the tests need no database."
- "I apply SOLID where change is expected, not everywhere; premature abstraction is a cost too."

## Further reading

- Robert C. Martin, *Agile Software Development, Principles, Patterns, and Practices* and *Clean Architecture*.
- Barbara Liskov & Jeannette Wing, *A Behavioral Notion of Subtyping* (1994).
- Bertrand Meyer, *Object-Oriented Software Construction*.
- Related: [Design principles](/fundamentals/design-principles), [Creational patterns](/fundamentals/creational-patterns), [Enterprise application patterns](/fundamentals/enterprise-application-patterns).
