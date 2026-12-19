---
title: Design principles
summary: What good design looks like (reuse and extensibility), encapsulate what varies, program to an interface, composition over inheritance, and SOLID.
---

## What makes a software design good? {basic}

**In one line:** a good design is easy and cheap to change. You can reuse and extend one part without writing the other parts again. For this you need two things: low coupling (the parts depend on each other as little as possible) and high cohesion (each part does one clear job).

**Code reuse:** reusing code saves time and money. But if the code is tightly coupled, it is hard to reuse. When you take one class out, you also have to take everything it depends on. There are three levels of reuse:
- **Classes and libraries** (lowest level).
- **Patterns** (middle level): you reuse the idea, not the code.
- **Frameworks** (highest level): the framework calls your code.

**Extensibility:** software always changes. Users ask for new features, the business changes, or you have to replace a library or a platform. A design is easy to extend when you can add new behaviour mostly by adding new code, and not by editing code that already works.

**Signs of a bad design:**
- One small change needs edits in many files (this is called shotgun surgery).
- Classes know too much about each other.
- One very big class does everything.
- It is hard to test one part alone.

## What does "encapsulate what varies" mean? {intermediate}

**In one line:** find the parts of the app that will probably change, and keep them separate from the parts that stay the same. Then a change stays in one place.

**Picture it:** the bottom of a ship is divided into closed rooms. If water enters one room, the other rooms stay dry and the ship does not sink.

```ts
// before: tax rules mixed into order logic; every tax change edits Order
class Order {
  total() {
    let t = this.subtotal();
    if (this.country === 'IN') t += t * 0.18;
    else if (this.country === 'US') t += t * this.stateTax();
    return t;
  }
}

// method level: extract what varies
class Order2 {
  total() { return this.subtotal() + this.tax(this.subtotal()); }
  private tax(amount: number) { /* all tax rules live here */ return 0; }
}

// class level: delegate to a separate object that can change on its own
interface TaxCalculator { tax(amount: number, country: string): number }
class Order3 {
  constructor(private taxes: TaxCalculator) {}
  total() { return this.subtotal() + this.taxes.tax(this.subtotal(), this.country); }
}
```

Most of the patterns use this principle. Strategy separates an algorithm that changes. State separates behaviour that changes. Factory Method separates the creation of objects.

## What does "program to an interface, not an implementation" mean? {intermediate}

**In one line:** your code should depend on what an object can do (an interface or an abstract type), and not on one specific class. Then you can replace that class, and the code that uses it does not change.

```ts
// tied to one implementation
class ReportService {
  private store = new PostgresStore();      // cannot test without Postgres, cannot switch to S3
}

// depends on a capability
interface Storage { save(name: string, data: Buffer): Promise<void> }
class ReportService2 {
  constructor(private storage: Storage) {}  // Postgres, S3, or an in-memory fake in tests
}
```

**How to do it:**
1. Find which methods one object needs from the other.
2. Write those methods in an interface.
3. Let the other class implement this interface. The class that uses it should accept the interface, usually in its constructor (this is called dependency injection).

**Benefit:** the code is flexible and easy to test. **Cost:** there are more types, and one more step to follow when you read the code. So do it at important places, like storage, payments and notifications, and not for every class.

## Why favour composition over inheritance? {intermediate}

**In one line:** inheritance means "is a". It fixes the child class to the parent's interface and code when you write it, and you may need a separate class for every combination. Composition means "has a". You build the behaviour from small objects, and you can replace them, even while the program is running.

**Problems with inheritance:**
- A child class cannot remove a parent method, even if that method makes no sense for it.
- When you override a method, it must still work in a way that fits with the parent.
- **It breaks encapsulation.** The child depends on the inside details of the parent, so a change in the parent can break the child. This is called the "fragile base class" problem.
- **The number of classes grows fast.** `Car`, `Truck` × `Electric`, `Petrol` × `Manual`, `Autopilot`: soon you need a class for every combination.

```ts
// composition: combine independent pieces
interface Engine { start(): void }
interface Driver { navigate(): void }

class Vehicle {
  constructor(private engine: Engine, private driver: Driver) {}
  go() { this.engine.start(); this.driver.navigate(); }
}

new Vehicle(new ElectricEngine(), new Autopilot());
new Vehicle(new PetrolEngine(), new HumanDriver());   // no new subclass needed
```

**When inheritance is the right choice:** when it is really an "is a" relation that will not change, the behaviour is shared, and there are only a few levels. It is also fine when a framework is made for it, for example a base `Error` class.

## What are the SOLID principles? {intermediate}

**In one line:** SOLID is a group of five principles for object-oriented design, from Robert C. Martin. They help you write code that is easier to understand, change and test. The letters mean Single responsibility, Open/closed, Liskov substitution, Interface segregation and Dependency inversion.

| Principle | Idea |
|---|---|
| **S**ingle responsibility | A class should have only one reason to change |
| **O**pen/closed | You can add new behaviour without editing the existing code |
| **L**iskov substitution | A child class must work in every place where the parent is expected |
| **I**nterface segregation | A class should not depend on methods that it does not use |
| **D**ependency inversion | Business code should depend on abstractions, not on low-level details |

These are guidelines, not strict rules. If you follow them without thinking, you get many small classes and interfaces that nobody needs. Use them to check a design and to explain what is wrong with it.

## What is the single responsibility principle? {basic}

**In one line:** a class (or module) should have only one reason to change. This means it does the work of only one area.

```ts
// three reasons to change: business rules, persistence, formatting
class Employee {
  calculatePay() {}
  saveToDatabase() {}
  renderPayslipHtml() {}
}

// split by concern
class PayCalculator { calculate(e: Employee) {} }
class EmployeeRepository { save(e: Employee) {} }
class PayslipRenderer { render(e: Employee) {} }
```

**Why:** if a class does many jobs, it becomes big and its parts get mixed. Then a change for one job can break another job. Also, a test for one part has to set up everything.

**Trap:** don't divide the code so much that a simple feature needs ten files. "One reason to change" means that related things stay together. It does not mean that a class should have only one method.

## What is the open/closed principle? {intermediate}

**In one line:** a class should be open for extension but closed for modification. This means you add new behaviour by writing new code, like a new class that implements an interface. You don't edit code that is already tested and working.

```ts
// modification needed for every new shipping method
function cost(order: Order) {
  switch (order.shipping) {
    case 'ground': return 50;
    case 'air': return 200;
    // add 'drone' here, and in every other switch on shipping
  }
}

// extension: each method is its own class
interface Shipping { cost(order: Order): number }
class Ground implements Shipping { cost() { return 50; } }
class Air implements Shipping { cost() { return 200; } }
class Drone implements Shipping { cost() { return 120; } }   // new behaviour, nothing edited
```

**Patterns that help with this:** Strategy, Decorator, Observer, Template Method, and plugins.

**Trap:** you cannot prepare for every possible change. Use this principle where changes have really happened, or where you clearly expect them.

## What is the Liskov substitution principle? {advanced}

**In one line:** you should be able to use an object of the child class in every place where the parent class is expected, and the program should still work correctly. A child class can add behaviour, but it must not break what the parent promises.

**A checklist for a method in the child class:**
- It should accept every parameter that the parent accepts, not fewer.
- It should return the same type as the parent, or a subtype of it.
- It should not throw new types of errors that the caller does not expect.
- It should not ask for more than the parent asks (preconditions), and should not promise less than the parent promises (postconditions).
- It should follow the rules that are always true for the parent (these are called invariants).

```ts
class Rectangle {
  constructor(public w: number, public h: number) {}
  setWidth(w: number) { this.w = w; }
  setHeight(h: number) { this.h = h; }
  area() { return this.w * this.h; }
}

class Square extends Rectangle {          // the classic violation
  setWidth(w: number) { this.w = this.h = w; }
  setHeight(h: number) { this.w = this.h = h; }
}

function stretch(r: Rectangle) {
  r.setWidth(5); r.setHeight(4);
  return r.area();                         // 20 for a Rectangle, 16 for a Square: callers break
}
```

**How to fix it:** don't make `Square` a child of a `Rectangle` that can change its size. Make both of them separate classes that implement `Shape`, or make them immutable, so their size cannot change.

Another common example: a read-only document class extends the normal document class, and its `save()` throws an error. Then any code that saves all documents will break.

## What is the interface segregation principle? {intermediate}

**In one line:** many small and specific interfaces are better than one big general interface. Then a class implements only the methods that make sense for it, and other code depends only on what it uses.

```ts
// one fat interface forces empty or throwing methods
interface CloudProvider {
  storeFile(): void; getFile(): void;
  createServer(): void; listServers(): void;
  getCdnAddress(): void;
}
// a storage-only provider has to fake the server and CDN methods

// segregated
interface CloudStorage { storeFile(): void; getFile(): void }
interface CloudCompute { createServer(): void; listServers(): void }
interface Cdn { getCdnAddress(): void }

class Aws implements CloudStorage, CloudCompute, Cdn { /* … */ }
class Dropbox implements CloudStorage { /* … */ }
```

**Trap:** don't divide interfaces into dozens of pieces with one method each, because that also makes the code complex. Keep the methods that are used together in one interface.

## What is the dependency inversion principle? {advanced}

**In one line:** business logic (high-level code) should not depend directly on databases, APIs or files (low-level code). Both should depend on an abstraction, like an interface. And this interface should be based on what the business logic needs.

```ts
// high-level policy tied to a low-level detail
class BudgetReport {
  private db = new MySqlDatabase();
  open(date: string) { return this.db.query(`…${date}`); }
}

// both depend on an abstraction owned by the business layer
interface BudgetSource { expensesFor(date: string): Promise<Expense[]> }

class BudgetReport2 {
  constructor(private source: BudgetSource) {}
  async open(date: string) { return summarise(await this.source.expensesFor(date)); }
}

class MySqlBudgetSource implements BudgetSource { /* SQL lives here */ }
class CsvBudgetSource implements BudgetSource { /* or here */ }
```

**Why it is called "inversion":** normally, the high-level code depends on the low-level code. Here, the high-level code defines an interface, and the low-level code has to implement it. So the direction of the dependency is reversed.

**A related idea, but not the same:** dependency injection is a technique. It means you give the implementation from outside, through a constructor or a container. Dependency inversion is the design principle, and it is the reason why this technique is useful.
