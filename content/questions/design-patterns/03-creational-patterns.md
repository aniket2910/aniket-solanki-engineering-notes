---
title: Creational patterns
summary: Factory Method in depth, then Abstract Factory, Builder, Prototype and Singleton - how each controls object creation and when to use it.
---

## What is the Factory Method pattern? {intermediate}

**In one line:** in Factory Method, a base class (the creator) has a method that creates objects, and the child classes decide which class to create. The code that uses the objects depends only on their common interface.

**The problem:** a logistics app starts with only trucks, so `new Truck()` is written in many places. Then sea transport is added. Now each of those places needs `if (ship) new Ship() else new Truck()`. And when the next transport type comes, you have to edit all of them again.

**The solution:** don't call `new` directly. Call a factory method. The child classes override this method and return different products. All the products implement one interface, `Transport`.

```ts
interface Transport { deliver(cargo: string): string }

class Truck implements Transport { deliver(c: string) { return `${c} by road`; } }
class Ship implements Transport { deliver(c: string) { return `${c} by sea`; } }

abstract class Logistics {
  protected abstract createTransport(): Transport;      // the factory method

  planDelivery(cargo: string) {                         // core logic, unaware of concrete classes
    const transport = this.createTransport();
    return transport.deliver(cargo);
  }
}

class RoadLogistics extends Logistics { protected createTransport() { return new Truck(); } }
class SeaLogistics extends Logistics { protected createTransport() { return new Ship(); } }

const logistics: Logistics = config.mode === 'sea' ? new SeaLogistics() : new RoadLogistics();
logistics.planDelivery('500 boxes');
```

**The parts:**
- **Product:** the common interface (`Transport`).
- **Concrete products:** `Truck`, `Ship`.
- **Creator:** it declares the factory method. Usually it also has business logic that uses the products. So creating products is not its main job, even if the name says that.
- **Concrete creators:** they override the factory method.

**When to use it:**
- You don't know in advance which exact types your code will need.
- You are writing a library or framework, and you want users to extend its parts. For example, a UI framework has a `createButton()` method, and a child class can return round buttons.
- You want to reuse existing objects (pools, caches) and not create new ones every time. A factory method can return an object that already exists.

**Pros:** the creator does not depend on the concrete products. The creation code is in one place (single responsibility). You can add new products without changing the existing code (open/closed).

**Cons:** you need extra creator classes for the products. In JavaScript and TypeScript, a simple factory function or a map of constructors usually gives the same benefit with less code.

**Related patterns:** many designs start with Factory Method and later become Abstract Factory, Prototype or Builder. Factory Method is a special type of Template Method.

## What is the Abstract Factory pattern? {intermediate}

**In one line:** Abstract Factory is an interface that creates a family of related objects, like a button, a checkbox and a dialog that match each other. The code that uses it does not need to know their exact classes. You always get a matching set, and you can change the full family at one time.

**The problem:** a UI toolkit has to show matching components for Windows and macOS. A Windows button next to a macOS checkbox looks wrong. And you get `if (os === 'mac')` checks everywhere in the code.

```ts
interface Button { render(): string }
interface Checkbox { render(): string }

interface UIFactory {                       // the abstract factory
  createButton(): Button;
  createCheckbox(): Checkbox;
}

class MacFactory implements UIFactory {
  createButton() { return { render: () => '<mac-button>' }; }
  createCheckbox() { return { render: () => '<mac-checkbox>' }; }
}
class WinFactory implements UIFactory {
  createButton() { return { render: () => '<win-button>' }; }
  createCheckbox() { return { render: () => '<win-checkbox>' }; }
}

function buildSettingsScreen(ui: UIFactory) {
  return [ui.createButton().render(), ui.createCheckbox().render()];   // always a matching set
}
buildSettingsScreen(platform === 'mac' ? new MacFactory() : new WinFactory());
```

**Use it for:** themes, UI for different platforms, database drivers (the connection, command and reader must match), or one family of services for tests and another for production.

**Factory Method vs Abstract Factory:** Factory Method creates one product, and it uses child classes (inheritance). Abstract Factory creates several related products, and it is an object that you pass in (composition).

**Cons:** if you want to add a new type of product, like a `Slider`, you have to change the interface and every factory.

## What is the Builder pattern? {intermediate}

**In one line:** Builder creates a complex object step by step, with calls in a chain. So you don't need a constructor with a dozen parameters. You can also use the same steps to create different results.

**The problem:** `new House(4, 2, true, false, true, null, 'tiles', …)` is hard to read, and it is easy to make a mistake. Also, most of the parameters are not needed in most calls. This is called a "telescoping constructor".

```ts
class QueryBuilder {
  private parts = { table: '', where: [] as string[], order: '', limit: 0 };
  from(table: string) { this.parts.table = table; return this; }
  where(cond: string) { this.parts.where.push(cond); return this; }
  orderBy(col: string) { this.parts.order = col; return this; }
  limit(n: number) { this.parts.limit = n; return this; }
  build() {
    const { table, where, order, limit } = this.parts;
    if (!table) throw new Error('from() is required');           // validate before creating
    return [
      `SELECT * FROM ${table}`,
      where.length && `WHERE ${where.join(' AND ')}`,
      order && `ORDER BY ${order}`,
      limit && `LIMIT ${limit}`,
    ].filter(Boolean).join(' ');
  }
}

new QueryBuilder().from('orders').where('paid = true').orderBy('created_at').limit(20).build();
```

You can also have a **director** class. It keeps the steps that are used often, for example "make a sports car", and it can work with any builder.

**Where you see it:** query builders (Knex, Kysely), builders for test data, HTTP request builders, and `StringBuilder` in Java.

**In TypeScript:** many times an options object with default values is enough (`createHouse({ rooms: 4, pool: true })`). Builder is still useful when the steps must be in order, when you need validation, or when there are several output formats.

## What is the Prototype pattern? {basic}

**In one line:** Prototype creates a new object by copying an existing object that is already set up. The object has its own `clone` method. So you don't depend on its class, and you don't have to do the expensive setup again.

**The problem:** to copy an object from outside, you have to know its class, and you cannot read its private fields. Also, some objects take a lot of work to create, for example when they are loaded from a database or need many setup steps.

```ts
interface Cloneable<T> { clone(): T }

class Shape implements Cloneable<Shape> {
  constructor(public x = 0, public y = 0, public color = 'black', public tags: string[] = []) {}
  clone() { return new Shape(this.x, this.y, this.color, [...this.tags]); }   // the object knows how to copy itself
}

const template = new Shape(10, 10, 'red', ['button']);
const copy = template.clone();
copy.x = 50;                                   // template is unchanged
```

A **prototype registry** keeps ready objects by name, like "large red button", and gives you a copy when you ask.

**In JavaScript:** the language itself is based on prototypes (`Object.create(proto)`). For plain objects, you can use `structuredClone` or the spread syntax. So this pattern is mostly built in.

**Trap:** decide clearly if you need a deep copy or a shallow copy. In a shallow copy, the nested arrays and objects are shared, and this creates bugs that are hard to understand. Also be careful with objects that refer to each other in a circle.

## What is the Singleton pattern? {basic}

**In one line:** Singleton makes sure that a class has only one instance, and gives one global way to get it. Usually there is a static method. It creates the instance the first time, and returns the same instance after that.

```ts
class Database {
  private static instance?: Database;
  private constructor(private url: string) {}          // nobody else can call new
  static get(): Database {
    return (Database.instance ??= new Database(process.env.DATABASE_URL!));
  }
}

Database.get() === Database.get();   // true
```

**Use it for:** one shared thing, like a connection pool, a configuration object, a logger or an in-memory cache.

**Why many people don't like it:**
- It is **global state**. Any code can use it, so you cannot easily see who depends on it.
- It is **hard to test**. You cannot easily replace it with a fake one, and the data of one test can affect another test.
- It does two jobs: its real work, and controlling its own instance. This is against single responsibility.
- In languages with many threads, you have to be careful, or two instances can be created.

**Better options:** in JavaScript, a module runs only once. So if an ES module (the standard JavaScript module) exports an instance, it is already a singleton. The best way is to create one instance when the app starts, and pass it to the code that needs it (dependency injection). You still have only one instance, but it is not a hidden global.
