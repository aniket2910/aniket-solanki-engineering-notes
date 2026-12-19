---
title: Behavioural patterns
summary: Chain of Responsibility, Command, Iterator, Mediator, Memento, Observer, State, Strategy, Template Method and Visitor - how objects share work and communicate.
---

## What is the Chain of Responsibility pattern? {intermediate}

**In one line:** a request goes through a chain of handlers. Each handler can process it, pass it to the next one, or do both. So the sender does not need to know which handler will process it.

**Picture it:** a call to customer support. The first person answers what they can. If they cannot, they send you to a specialist, and the specialist can send you to an engineer.

```ts
type Handler = (req: Request, next: () => Promise<Response>) => Promise<Response>;

const authenticate: Handler = async (req, next) => (req.headers.get('authorization') ? next() : new Response('Unauthorised', { status: 401 }));
const rateLimit: Handler = async (req, next) => ((await allowed(req)) ? next() : new Response('Slow down', { status: 429 }));
const handleOrder: Handler = async () => Response.json(await listOrders());

function chain(handlers: Handler[]) {
  return (req: Request) => {
    const run = (i: number): Promise<Response> => handlers[i](req, () => run(i + 1));
    return run(0);
  };
}
const app = chain([authenticate, rateLimit, handleOrder]);
```

**Where you see it:** middleware in Express and Koa, event bubbling in the DOM (Document Object Model), approval flows, logging levels, and validation steps.

**Trap:** a request can reach the end of the chain, and nobody has handled it. So add a default handler at the end.

## Why turn a request into a Command object? {intermediate}

**In one line:** Command changes a request into an object. This object has everything that is needed to run it. So you can pass the request around, put it in a queue, log it, schedule it, retry it and undo it.

```ts
interface Command { execute(): void; undo(): void }

class MoveShape implements Command {
  private from?: { x: number; y: number };
  constructor(private shape: Shape, private to: { x: number; y: number }) {}
  execute() { this.from = { ...this.shape.pos }; this.shape.pos = this.to; }
  undo() { if (this.from) this.shape.pos = this.from; }
}

class History {
  private done: Command[] = [];
  run(c: Command) { c.execute(); this.done.push(c); }
  undo() { this.done.pop()?.undo(); }
}
```

**Use it for:** undo and redo, one action that is used by both a toolbar button and a keyboard shortcut, job queues and scheduled tasks, transaction logs that you can run again, and recording macros.

**Related:** Redux actions are similar to commands, but they are plain objects. Memento can store the state that a command needs for undo.

## What is the Iterator pattern? {basic}

**In one line:** Iterator gives one standard way to go through the items of a collection, one by one. You don't need to know how the collection is stored. It can be an array, a tree, a graph or an API with pages.

```ts
class TreeNode<T> {
  constructor(public value: T, public children: TreeNode<T>[] = []) {}
  *[Symbol.iterator](): Generator<T> {          // depth-first traversal
    yield this.value;
    for (const child of this.children) yield* child;
  }
}

for (const name of orgChart) console.log(name);   // the client never sees the tree structure

async function* allPages(url: string) {           // iterating a paginated API
  for (let next: string | null = url; next; ) {
    const page = await fetch(next).then((r) => r.json());
    yield* page.items;
    next = page.next;
  }
}
```

**In JavaScript:** it is built into the language. You have the iterator protocol (`Symbol.iterator`, `next()`), generators, `for...of` and `for await...of`.

**Benefits:** you can go through the same collection in different orders. The items are calculated only when you need them (lazy evaluation). And you use the same loop syntax for every type of collection.

## What is the Mediator pattern? {advanced}

**In one line:** with Mediator, the components do not talk to each other directly. They talk only to one object, the mediator, and it manages the communication. So each component depends only on the mediator, and not on many other components.

**Picture it:** the control tower at an airport. The planes don't talk to each other to decide who lands first. They all talk to the tower.

```ts
class CheckoutForm {                           // the mediator
  constructor(private shipping: AddressFields, private sameAsBilling: Checkbox, private submit: Button) {
    sameAsBilling.onChange((checked) => this.notify('sameAsBilling', checked));
    shipping.onChange(() => this.notify('shipping'));
  }
  notify(event: string, value?: unknown) {
    if (event === 'sameAsBilling') this.shipping.setHidden(Boolean(value));
    this.submit.setEnabled(this.sameAsBilling.checked || this.shipping.isValid());
  }
}
```

**Where you see it:** the controller of a form or a dialog, chat rooms (users send the message to the room, not to each other), event buses, and orchestrators in microservices.

**Trap:** the mediator can become a god object that knows everything. So keep one mediator for one interaction only.

## What is the Memento pattern? {advanced}

**In one line:** Memento saves the internal state of an object as a snapshot, so the object can go back to it later. The other objects cannot see what is inside the snapshot.

```ts
class Editor {
  private text = '';
  private cursor = 0;
  type(s: string) { this.text += s; this.cursor = this.text.length; }
  save() { return Object.freeze({ text: this.text, cursor: this.cursor }); }   // the memento
  restore(m: { text: string; cursor: number }) { this.text = m.text; this.cursor = m.cursor; }
}

const editor = new Editor();
const history: ReturnType<Editor['save']>[] = [];
history.push(editor.save());
editor.type('hello');
editor.restore(history.pop()!);    // undo
```

**The three roles:**
- **Originator:** creates the snapshots and restores them.
- **Memento:** the snapshot. Other objects should not read it.
- **Caretaker:** keeps the history, and decides when to restore.

**Where you see it:** undo history, transaction rollback, save points in games, and time-travel debugging with immutable state.

**Trap:** if you save full snapshots very often, they use a lot of memory. So store only the differences, or limit the size of the history.

## What is the Observer pattern? {intermediate}

**In one line:** with Observer, some objects (subscribers) register with another object (the subject). When the state of the subject changes, all of them are informed automatically. The subject does not need to know what the subscribers are.

**Picture it:** a magazine subscription. You don't go to the shop every day to check if the new issue has come. It comes to you.

```ts
type Listener<T> = (value: T) => void;

class Observable<T> {
  private listeners = new Set<Listener<T>>();
  constructor(private value: T) {}
  subscribe(fn: Listener<T>) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  set(next: T) { this.value = next; this.listeners.forEach((fn) => fn(next)); }
  get() { return this.value; }
}

const cartCount = new Observable(0);
const unsubscribe = cartCount.subscribe((n) => (badge.textContent = String(n)));
cartCount.set(3);
```

**Where you see it:** DOM (Document Object Model) events, `EventEmitter` in Node, state stores (Redux, Zustand, `useSyncExternalStore`), RxJS, signals, websockets, and model-view-controller.

**Traps:**
- If you forget to unsubscribe, there is a memory leak.
- The order of the notifications is not guaranteed.
- One update can start many other updates, and this is hard to follow.

**Observer vs pub/sub:** in pub/sub (publish and subscribe), there is a broker in the middle. So the publishers and the subscribers don't know each other at all.

## What is the State pattern? {intermediate}

**In one line:** with State, an object behaves differently when its internal state changes. Each state has its own object, and the main object gives the work to the current one. So you don't need big conditions on a status field.

**The problem:** the `publish()` method of a document does different things in Draft, Moderation and Published. Every method has the same `switch (status)`, and it keeps growing.

```ts
interface DocState { publish(doc: Doc): void; edit(doc: Doc): void }

class Draft implements DocState {
  publish(doc: Doc) { doc.state = doc.user.isAdmin ? new Published() : new Moderation(); }
  edit() { /* allowed */ }
}
class Moderation implements DocState {
  publish(doc: Doc) { if (doc.user.isAdmin) doc.state = new Published(); }
  edit() { throw new Error('In review'); }
}
class Published implements DocState {
  publish() { /* nothing to do */ }
  edit(doc: Doc) { doc.state = new Draft(); }
}

class Doc {
  state: DocState = new Draft();
  constructor(public user: { isAdmin: boolean }) {}
  publish() { this.state.publish(this); }
  edit() { this.state.edit(this); }
}
```

**Use it for:** the life cycle of orders and payments, connection states, media players, game characters, and UI flows. For complex flows, use a state machine library like XState. It makes the states and the changes between them easy to see and test.

**State vs Strategy:** the structure is the same. In Strategy, the client chooses the strategy, and the strategies don't know about each other. In State, the states change by themselves, and each state knows which one comes next.

## What is the Strategy pattern? {intermediate}

**In one line:** Strategy puts each version of an algorithm in its own object, and all of them have the same interface. The main class uses the one that you give it, so you can replace it easily.

```ts
interface RouteStrategy { route(a: Point, b: Point): Route }

class DrivingRoute implements RouteStrategy { route(a: Point, b: Point) { /* roads */ return [] as Route; } }
class WalkingRoute implements RouteStrategy { route(a: Point, b: Point) { /* footpaths */ return [] as Route; } }

class Navigator {
  constructor(private strategy: RouteStrategy) {}
  setStrategy(s: RouteStrategy) { this.strategy = s; }
  directions(a: Point, b: Point) { return this.strategy.route(a, b); }
}

// in JavaScript, a strategy is often just a function
const sorters = { price: (a: P, b: P) => a.price - b.price, rating: (a: P, b: P) => b.rating - a.rating };
products.sort(sorters[selectedSort]);
```

**Use it for:** payment methods, pricing and discount rules, compression formats, validation rules, login methods (Passport strategies), and sort orders.

**Benefits:** you can change the algorithm while the program is running. You can test each one alone. And you can add a new one without editing the main class (open/closed).

## What is the Template Method pattern? {intermediate}

**In one line:** a base class defines the steps of an algorithm and their order. The child classes can change some of the steps, but they cannot change the order.

```ts
abstract class DataImporter {
  async run(path: string) {                       // the template method: fixed order
    const raw = await this.read(path);
    const rows = this.parse(raw);
    const valid = rows.filter((r) => this.validate(r));
    await this.save(valid);
    this.afterImport?.(valid.length);             // optional hook
  }
  protected async read(path: string) { return fs.promises.readFile(path, 'utf8'); }
  protected abstract parse(raw: string): Row[];
  protected validate(row: Row) { return true; }   // default step, may be overridden
  protected abstract save(rows: Row[]): Promise<void>;
  protected afterImport?(count: number): void;
}

class CsvImporter extends DataImporter {
  protected parse(raw: string) { return parseCsv(raw); }
  protected async save(rows: Row[]) { await db.insert(rows); }
}
```

**Where you see it:** life cycles in frameworks (life-cycle methods in React class components, `beforeEach` and `afterEach` in test runners), build pipelines, and game loops.

**Template Method vs Strategy:** Template Method uses inheritance, and changes some parts of one algorithm. Strategy uses composition, and replaces the full algorithm. Factory Method is a special type of Template Method.

**Trap:** if there are many levels of inheritance and many hooks, the flow is hard to follow. In JavaScript, it is usually simpler to pass the steps as functions (composition).

## What is the Visitor pattern? {advanced}

**In one line:** with Visitor, you can add new operations to a group of classes without changing those classes. Each operation is a separate visitor object, and it has one method for each type of element. Each element "accepts" the visitor and calls the correct method for its own type. This is called double dispatch.

**The problem:** a graph has different types of nodes (City, Industry, Sightseeing). First you need an export to XML, then to JSON, and then a cost report. If you add each operation to every node class, those classes fill up with code that is not related to them.

```ts
interface Visitor<R> {
  visitCity(c: City): R;
  visitIndustry(i: Industry): R;
}
interface Place { accept<R>(v: Visitor<R>): R }

class City implements Place { constructor(public name: string) {} accept<R>(v: Visitor<R>) { return v.visitCity(this); } }
class Industry implements Place { constructor(public output: number) {} accept<R>(v: Visitor<R>) { return v.visitIndustry(this); } }

class XmlExport implements Visitor<string> {
  visitCity(c: City) { return `<city name="${c.name}"/>`; }
  visitIndustry(i: Industry) { return `<industry output="${i.output}"/>`; }
}

places.map((p) => p.accept(new XmlExport()));    // a new operation = a new visitor
```

**Where you see it:** compilers and linters that go through a syntax tree (Babel and ESLint plugins are visitors, with one method for each node type), document exporters, and reports over a group of objects.

**Trade-off:** adding a new operation is easy. But if you add a new type of element, you have to update every visitor. In TypeScript, you can often do the same with less code. Use a discriminated union (types that have a common field, like `type`), and a `switch` that covers every case.
