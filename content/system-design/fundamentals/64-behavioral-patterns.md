---
title: Behavioral Patterns
summary: How objects communicate and share responsibility. Observer, Strategy, Command, State, Template Method, Chain of Responsibility, Iterator, Mediator, Memento and Visitor, each with a kid-level analogy, a real-life example and TypeScript, plus how Observer becomes pub/sub, Command becomes a message queue and State becomes a workflow at system scale.
category: Code Design
order: 114
---

## The problem: who does what, and who tells whom?

Once objects exist and are wired together, the hard part is **behaviour**: which object decides, which one reacts, how an algorithm can vary without `if` chains everywhere, how a request finds the code that should handle it. Without patterns, behaviour ends up as giant conditionals, objects calling each other in tangled webs, and logic copied between classes.

Behavioral patterns are the GoF's answers ([creational](/fundamentals/creational-patterns) and [structural](/fundamentals/structural-patterns) cover the other two groups). They matter in system design too, because several of them **are** the distributed-systems patterns at a smaller scale: Observer becomes pub/sub, Command becomes a queued message, State becomes a saga or workflow.

## At a glance

| Pattern | Intent | Kid version |
|---|---|---|
| **Observer** | When one object changes, everyone subscribed is notified automatically | YouTube subscribe button: new video, every subscriber gets told |
| **Strategy** | Swap one algorithm for another behind the same interface | Getting to school by bus, bike or walking: same goal, pick the way |
| **Command** | Wrap a request as an object you can queue, log or undo | Writing your wish on a note for the waiter instead of shouting at the chef |
| **State** | An object changes its behaviour when its internal state changes | A traffic light: what happens next depends on its current colour |
| **Template Method** | A fixed recipe with some steps filled in by subclasses | Every pizza: dough, sauce, *your toppings*, bake |
| **Chain of Responsibility** | Pass a request along a chain until someone handles it | Ask your sister, then Mum, then Dad, until someone says yes |
| **Iterator** | Walk through a collection without knowing how it's stored | Turning the pages of a book one by one |
| **Mediator** | Objects talk through one coordinator instead of to each other | Planes talk to the control tower, not to each other |
| **Memento** | Save and restore an object's state without exposing its insides | A save point in a video game |
| **Visitor** | Add new operations to a set of classes without changing them | A tax inspector visiting different shops, applying the right rule to each |

## Observer

**Intent:** define a one-to-many dependency, so when one object (the **subject**) changes, all its **observers** are notified, without the subject knowing who they are.

```ts
type Listener<T> = (event: T) => void;

class EventEmitter<T> {
  private listeners = new Set<Listener<T>>();
  subscribe(fn: Listener<T>) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(event: T) { this.listeners.forEach(fn => fn(event)); }
}

const orderPlaced = new EventEmitter<Order>();
orderPlaced.subscribe(o => emailService.sendConfirmation(o));
orderPlaced.subscribe(o => analytics.track('order', o));
orderPlaced.subscribe(o => loyalty.addPoints(o.userId, o.total));   // added later, no change to checkout

orderPlaced.emit(order);
```

**Real-life example:** a newspaper subscription. The publisher doesn't visit each reader; anyone who subscribes gets each edition, and readers can cancel any time.

**Real software:** DOM `addEventListener`; Node's `EventEmitter`; RxJS observables; React state and store subscriptions (Redux `subscribe`, Zustand); Vue and MobX reactivity; webhooks.

**Pitfalls:**

- **Memory leaks:** forgetting to unsubscribe keeps observers (and everything they reference) alive. Always return and call an unsubscribe function, as React's `useEffect` cleanup does.
- **Hidden flow:** "who reacts to this event?" isn't visible in the code that emits it.
- **Synchronous by default:** one slow or throwing observer delays or breaks the others.

**At system scale:** in-process Observer becomes **publish/subscribe** across services through Kafka, SNS or RabbitMQ, adding durability, replay and independent scaling ([messaging & scaling patterns](/fundamentals/messaging-and-scaling-patterns), [event-driven architecture](/fundamentals/event-driven-architecture)). The difference to name in an interview: Observer is in-memory and the subject holds direct references; pub/sub puts a broker in between, so publisher and subscribers don't know each other and needn't be running at the same time.

## Strategy

**Intent:** define a family of algorithms, put each behind the same interface, and make them interchangeable at runtime.

```ts
interface PricingStrategy { price(base: number, user: User): number; }

const regular:  PricingStrategy = { price: b => b };
const student:  PricingStrategy = { price: b => b * 0.8 };
const blackFriday: PricingStrategy = { price: b => b * 0.5 };

class Checkout {
  constructor(private pricing: PricingStrategy) {}
  total(items: Item[], user: User) {
    return items.reduce((sum, i) => sum + this.pricing.price(i.price, user), 0);
  }
}
new Checkout(isBlackFriday ? blackFriday : user.isStudent ? student : regular);
```

**Real-life example:** a sat-nav asking "fastest, shortest or avoid tolls?". Same journey, different route-finding strategy, chosen by you.

**Real software:** sorting with a comparator (`array.sort(compareFn)`); Passport.js authentication strategies (local, Google, GitHub); compression algorithms; load-balancing algorithms (round robin, least connections) ([load balancing](/fundamentals/scaling-and-load-balancing)); cache eviction policies (LRU, LFU); retry policies.

**Why it matters:** it's the most direct way to satisfy the open/closed principle: new behaviour means a new strategy, not a new branch in an `if` chain ([SOLID](/fundamentals/solid-principles)). In JavaScript a strategy is often just a function.

**Strategy vs State:** both swap behaviour objects. In Strategy the **client** chooses the algorithm; in State the **object itself** switches as it moves through its life cycle.

## Command

**Intent:** turn a request into an object with everything needed to perform it. Then you can queue it, log it, retry it, send it elsewhere, or undo it.

```ts
interface Command { execute(): void; undo(): void; }

class MoveNode implements Command {
  constructor(private node: Node, private dx: number, private dy: number) {}
  execute() { this.node.x += this.dx; this.node.y += this.dy; }
  undo()    { this.node.x -= this.dx; this.node.y -= this.dy; }
}

class History {
  private done: Command[] = []; private undone: Command[] = [];
  run(c: Command) { c.execute(); this.done.push(c); this.undone = []; }
  undo() { const c = this.done.pop(); if (c) { c.undo(); this.undone.push(c); } }
  redo() { const c = this.undone.pop(); if (c) { c.execute(); this.done.push(c); } }
}
```

**Real-life example:** a restaurant order slip. The waiter writes your order down; the slip can wait in a queue, go to whichever chef is free, be checked later, or be cancelled before it's cooked.

**Real software:** undo/redo in editors and diagramming tools; Redux actions (plain objects describing a change, which a reducer applies); job queues (a BullMQ or SQS job is a serialised command); database migrations (each has `up` and `down`); CLI command parsers.

**At system scale:** a Command sent through a queue is the "command" message type in event-driven systems ("ChargeCard"), as opposed to an event ("CardCharged") ([event-driven architecture](/fundamentals/event-driven-architecture)). Event sourcing and write-ahead logs are built on the same idea: record what to do, then do it ([data & consistency patterns](/fundamentals/data-consistency-patterns)).

## State

**Intent:** let an object change its behaviour when its internal state changes, by delegating to a state object, instead of scattering `if (status === …)` checks through every method.

```ts
interface OrderState {
  pay(o: Order): void; ship(o: Order): void; cancel(o: Order): void;
}
class Pending implements OrderState {
  pay(o: Order)    { o.setState(new Paid()); }
  ship()           { throw new Error('cannot ship an unpaid order'); }
  cancel(o: Order) { o.setState(new Cancelled()); }
}
class Paid implements OrderState {
  pay()            { throw new Error('already paid'); }
  ship(o: Order)   { o.setState(new Shipped()); }
  cancel(o: Order) { refund(o); o.setState(new Cancelled()); }
}
// Shipped and Cancelled reject everything except what's valid for them
```

Each state knows which transitions are legal. Adding a state ("Refunded") means a new class, not edits to every method.

**Real-life example:** a vending machine. Pressing the button does nothing with no coin, gives a snack after a coin, and says "sold out" when empty. The same button behaves differently depending on the machine's state.

**Real software:** order and payment life cycles; TCP connection states (LISTEN, ESTABLISHED, TIME_WAIT); UI flows (idle, loading, success, error); circuit breakers (closed, open, half-open, see [resilience patterns](/fundamentals/resilience-patterns)); libraries like XState for front-end state machines.

**At system scale:** a saga orchestrator or workflow engine (Temporal, Step Functions) is a persistent state machine; the status column with allowed transitions is the database version of this pattern.

## Template Method

**Intent:** define the skeleton of an algorithm in a base class and let subclasses fill in specific steps, without changing the overall order.

```ts
abstract class DataImport {
  run(file: string) {                 // the template: fixed order
    const raw = this.read(file);
    const rows = this.parse(raw);
    this.validate(rows);
    this.save(rows);
  }
  protected read(file: string) { return fs.readFileSync(file, 'utf8'); }
  protected abstract parse(raw: string): Row[];      // varies
  protected validate(rows: Row[]) { /* shared default */ }
  protected abstract save(rows: Row[]): void;        // varies
}
class CsvCustomerImport extends DataImport { parse(r) { /* … */ } save(rows) { /* … */ } }
```

**Real-life example:** a recipe card for any cake: mix, pour, bake, decorate. The steps are fixed; the flavour and decoration are yours.

**Real software:** framework life cycles (React class component `componentDidMount`, test frameworks' `beforeEach` → test → `afterEach`, NestJS life-cycle hooks); CI pipeline templates where stages are fixed and jobs are filled in.

**Modern alternative:** pass the varying steps as functions or strategies instead of subclassing (composition over inheritance).

## Chain of Responsibility

**Intent:** pass a request along a chain of handlers. Each handler either processes it, passes it on, or both, so the sender doesn't know which one will handle it.

```ts
app.use(requestId());        // each middleware can act, then call next()
app.use(authenticate());     // or stop the chain: 401
app.use(rateLimit());        // or stop the chain: 429
app.use(validateBody(schema));
app.post('/orders', createOrder);
```

**Real-life example:** customer support escalation. The chatbot tries first, then a support agent, then a specialist, then a manager. Each level handles what it can and passes the rest up.

**Real software:** Express/Koa/NestJS middleware and guards; DOM event bubbling (child → parent → document); logging levels passed through handlers; approval workflows (manager, then director for larger amounts); exception handlers in a framework.

**At system scale:** a request passing through CDN → WAF → load balancer → gateway → service mesh is a chain of responsibility in infrastructure.

## Iterator

**Intent:** access elements of a collection one by one without exposing how it's stored (array, tree, paginated API).

```ts
async function* allOrders(api: OrdersApi) {
  let cursor: string | undefined;
  do {
    const page = await api.list({ cursor, limit: 100 });
    yield* page.items;
    cursor = page.nextCursor;
  } while (cursor);
}
for await (const order of allOrders(api)) process(order);   // caller never sees pages
```

**Real-life example:** a TV remote's "next channel" button. You don't need to know how channels are stored; you just get the next one.

**Real software:** JavaScript's `for…of` and the iterator protocol; generators; database cursors; Node streams; Kafka consumers reading a log offset by offset; cursor-based API pagination ([API design](/fundamentals/api-design)).

## Mediator

**Intent:** stop objects referring to each other directly by making them communicate through a central mediator. Many-to-many connections become many-to-one.

```
 Without mediator: every component knows every other   (n × (n−1) links)
 With mediator:    each component knows only the mediator (n links)
```

**Real-life example:** an air traffic control tower. Planes don't negotiate runways with each other; they all talk to the tower, which coordinates.

**Real software:** a form controller that enables "Submit" when fields are valid and shows the shipping section when a checkbox is ticked, instead of each field toggling the others; chat rooms (users send to the room, not to each other); Redux stores as a central coordinator; the MediatR library in .NET.

**At system scale:** a saga **orchestrator** is a mediator: services don't call each other, the orchestrator coordinates them ([data & consistency patterns](/fundamentals/data-consistency-patterns)). The risk is the same at both scales: the mediator can become a god object.

## Memento

**Intent:** capture an object's internal state so it can be restored later, without breaking its encapsulation.

**Real-life example:** a save point in a video game. You can always go back to exactly how things were, without knowing how the game stores its data.

**Real software:** undo via snapshots (an alternative to Command's `undo()`: store the before-state); editor autosave and draft restore; database savepoints; Kubernetes etcd snapshots; immutable state in Redux, where every previous state is a memento, which is what makes time-travel debugging possible.

**Command vs Memento for undo:** Command stores *how to reverse* each change (small, but you must write correct inverses); Memento stores *snapshots* (simple and always correct, but uses more memory). Editors often combine them.

## Visitor

**Intent:** add new operations to a set of classes without modifying those classes, by moving each operation into a "visitor" with one method per class.

```ts
interface ShapeVisitor<R> { circle(c: Circle): R; rect(r: Rect): R; }
const area: ShapeVisitor<number>      = { circle: c => Math.PI * c.r ** 2, rect: r => r.w * r.h };
const toSvg: ShapeVisitor<string>     = { circle: c => `<circle r="${c.r}"/>`, rect: r => `<rect …/>` };
shapes.map(s => s.accept(area));       // new operation = new visitor, shapes unchanged
```

**Real-life example:** a health inspector visiting a bakery, a butcher and a café. Each shop stays the same; the inspector brings the checks and applies the right one to each kind of shop.

**Real software:** compilers and linters walking an abstract syntax tree (Babel plug-ins and ESLint rules are visitors over AST node types); Markdown renderers; document exporters.

**Trade-off:** adding a new *operation* is easy (a new visitor); adding a new *element type* is hard (every visitor must change). In TypeScript, discriminated unions with an exhaustive `switch` often achieve the same thing more simply.

## Behavioral patterns at system scale

| Code pattern | System-design equivalent |
|---|---|
| Observer | Pub/sub with Kafka, SNS, webhooks |
| Command | Queued jobs and command messages; write-ahead logs |
| State | Order status machines, saga orchestrators, workflow engines |
| Chain of Responsibility | Middleware, CDN → WAF → gateway → service pipelines |
| Mediator | Saga orchestrator, API gateway aggregation |
| Iterator | Cursor pagination, Kafka offsets, database cursors |
| Strategy | Pluggable load-balancing, eviction, retry and pricing policies |
| Memento | Snapshots and backups; event-sourcing snapshots |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Observer and pub/sub are the same." | Observer is in-process with direct references; pub/sub adds a broker, so parties are decoupled in time and location. |
| "Strategy and State are different patterns, so they look different." | They have the same structure. The difference is who switches the behaviour: the client (Strategy) or the object itself (State). |
| "Patterns need classes." | In JavaScript a strategy is a function, an observer is a callback and an iterator is a generator. The idea matters, not the class diagram. |
| "Mediator always simplifies things." | It reduces links between objects, but the mediator itself can grow into an unmaintainable god object. |
| "Undo needs the Command pattern." | Snapshots (Memento) or immutable state also give undo, trading memory for simplicity. |

## Interview questions

### Q: Explain the Observer pattern with a real example.
A subject keeps a list of subscribers and notifies each when something changes, without knowing what they do. When an order is placed, the checkout code emits one event and the email, analytics and loyalty listeners each react; adding a new reaction doesn't touch checkout. DOM events and Node's EventEmitter are everyday examples.

### Q: What's the difference between Observer and publish/subscribe?
In Observer, the subject holds references to observers and calls them directly, in the same process and usually synchronously. In pub/sub, a broker sits between them: publishers and subscribers don't know each other, needn't be running at the same time, and messages can be durable and replayed. Pub/sub is Observer scaled across services.

### Q: When would you use Strategy, and how does it relate to the open/closed principle?
When one task has several interchangeable algorithms chosen at runtime: pricing rules, authentication methods, load-balancing policies. Each algorithm implements one interface, so adding a new one is a new class or function rather than a new branch in existing code. That's open for extension, closed for modification.

### Q: Walk me through implementing undo/redo in a diagram editor.
Each user action becomes a command object with `execute()` and `undo()`. A history manager runs commands and pushes them on an undo stack; undo pops one and calls `undo()`, pushing it to a redo stack; a new action clears the redo stack. For complex actions, a snapshot (memento) of the affected state is simpler than writing exact inverses.

### Q: Why, from first principles, is the State pattern better than status `if` statements?
With status checks, every method has to know every status and its rules, so adding a state means editing every method and it's easy to miss one, allowing an illegal transition. With State, each state class owns its own legal transitions, so a new state is one new class and illegal moves are rejected in one obvious place.

### Q: Where does Chain of Responsibility appear in a Node.js backend?
In the middleware pipeline: request ID, authentication, rate limiting and validation each receive the request, and either handle it (reject with 401, 429 or 400) or pass it on with `next()`. Each concern is independent and reorderable, and the route handler only runs if every link passes it on.

### Q: Strategy vs Template Method?
Both let part of an algorithm vary. Template Method uses inheritance: a base class fixes the steps and subclasses override some of them. Strategy uses composition: the whole varying algorithm is passed in as an object or function. Strategy is more flexible and can switch at runtime; Template Method suits frameworks that own the overall flow.

## Interview soundbites

- "Observer in-process, pub/sub across services: same idea, plus a broker for durability and decoupling."
- "Pricing rules are strategies, so a new promotion is a new strategy, not a new `if`."
- "Every edit is a command with execute and undo; that's the undo stack."
- "The order is a state machine; illegal transitions are impossible by construction."
- "Middleware is a chain of responsibility: each link handles the request or passes it on."

## Further reading

- Gamma, Helm, Johnson & Vlissides, *Design Patterns* (the behavioral patterns chapter).
- Eric Freeman & Elisabeth Robson, *Head First Design Patterns*.
- Robert Nystrom, *Game Programming Patterns*: Command, Observer, State with excellent examples (free online).
- Related: [Creational patterns](/fundamentals/creational-patterns), [Structural patterns](/fundamentals/structural-patterns), [Event-driven architecture](/fundamentals/event-driven-architecture).
