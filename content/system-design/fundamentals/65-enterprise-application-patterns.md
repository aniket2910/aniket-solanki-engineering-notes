---
title: Application Architecture Patterns
summary: The bonus-point patterns real backends are built from. Dependency injection and inversion of control, layered vs clean architecture, MVC and MVVM, service layer, repository and unit of work, DTOs and mappers, DDD building blocks (entity, value object, aggregate, domain event), null object and specification, each with a kid-level analogy and a NestJS/TypeScript example.
category: Code Design
order: 115
---

## The problem: GoF patterns don't tell you how to lay out an application

The Gang of Four patterns ([creational](/fundamentals/creational-patterns), [structural](/fundamentals/structural-patterns), [behavioral](/fundamentals/behavioral-patterns)) describe how a handful of objects work together. They don't answer the questions you face when building a real backend: Where does business logic live? How do controllers, services and database code relate? How do you test without a database? How big should a transaction be?

Martin Fowler's *Patterns of Enterprise Application Architecture* (2002) and Eric Evans's *Domain-Driven Design* (2003) answered those, and modern frameworks such as NestJS, Spring and ASP.NET are built directly on their answers. Naming these patterns in an interview, especially low-level design rounds, shows you know *why* the framework looks the way it does.

## At a glance

| Pattern | Intent | Kid version |
|---|---|---|
| **Inversion of control / DI** | Objects receive their dependencies instead of creating them | Your lunchbox is packed for you; you don't go to the farm |
| **Layered / clean architecture** | Separate code into layers with dependencies pointing one way | A cake: each layer sits on the one below, never the other way round |
| **MVC / MVVM** | Separate data, display and input handling | A puppet show: the story, the puppets, and the puppeteer's hands |
| **Service layer** | One place that defines the application's use cases | A shop counter: every purchase goes through it |
| **Repository** | Make stored data look like an in-memory collection | A librarian: ask for a book by title; how shelves work is their problem |
| **Unit of work** | Track changes and commit them together, once | Filling a shopping basket, then paying once at the till |
| **DTO and mapper** | Separate the shape sent over the wire from the internal model | A postcard: you write a short message, not your whole diary |
| **Entity / value object** | Things with identity vs things defined only by their values | Your dog (unique, has a name) vs a £5 note (any one is as good as another) |
| **Aggregate** | A cluster of objects changed only through one root, as one consistent unit | A car: you drive the car, you don't steer each wheel separately |
| **Domain event** | Record that something meaningful happened in the domain | Ringing the school bell: "lunch has started", and everyone reacts |
| **Null object** | A do-nothing object instead of `null` checks | A "no-op" toy remote that's safe to press |
| **Specification** | A business rule as a reusable, combinable object | A checklist: "over 18 AND has a ticket" |

## Inversion of control and dependency injection

**Inversion of control (IoC)** is the broad idea that a framework calls your code rather than your code calling the framework ("don't call us, we'll call you"). **Dependency injection (DI)** is the most common form: an object declares what it needs, and something else (usually a container) creates and supplies it.

```ts
@Injectable()
export class OrdersService {
  constructor(
    private readonly orders: OrdersRepository,     // NestJS sees the types
    private readonly payments: PaymentGateway,     // and injects the registered implementations
    private readonly events: EventBus,
  ) {}
}

@Module({
  providers: [
    OrdersService,
    OrdersRepository,
    { provide: PaymentGateway, useClass: StripePaymentGateway },  // swap here only
  ],
})
export class OrdersModule {}
```

**Why it matters:** dependencies are explicit in the constructor, implementations are swapped in one place (tests, environments, vendors), and lifetimes are managed for you. This is the practical way to apply [dependency inversion](/fundamentals/solid-principles).

| Injection style | How | Note |
|---|---|---|
| **Constructor** | Dependencies are constructor parameters | Preferred: the object is never half-built |
| **Setter / property** | Assigned after construction | For optional dependencies |
| **Service locator** | The object asks a global registry: `container.get(X)` | Usually an anti-pattern: hidden dependencies again |

**Scopes:** *singleton* (one per app, the NestJS default), *request* (one per HTTP request, e.g. holding the current user), *transient* (new every time).

**Real-life example:** a hospital surgeon. Nurses hand over the right instrument when needed; the surgeon doesn't leave the operating theatre to fetch it.

## Layered architecture and clean architecture

**Layered (n-tier):** the classic arrangement, with each layer depending only on the one below.

```
 Presentation  (controllers, HTTP, GraphQL resolvers)
      ↓
 Application   (services / use cases: "place order")
      ↓
 Domain        (entities, rules: "an order can't be shipped before payment")
      ↓
 Infrastructure (database, queues, external APIs)
```

The weakness: the domain sits *on top of* infrastructure, so business rules end up depending on the database.

**Clean / hexagonal / onion architecture** fixes this by inverting the bottom dependency. The domain is at the centre and depends on nothing; infrastructure implements interfaces the domain defines.

```
        ┌──────────────── Infrastructure (Postgres, Stripe, Kafka, HTTP) ────────────────┐
        │   ┌──────────── Application (use cases, ports = interfaces) ────────────┐       │
        │   │   ┌──────── Domain (entities, value objects, rules) ────────┐        │       │
        │   │   └─────────────────────────────────────────────────────────┘        │       │
        │   └──────────────────────────────────────────────────────────────────────┘       │
        └──────────────────────────────────────────────────────────────────────────────────┘
                      Dependencies always point INWARD
```

Robert Martin's *Clean Architecture*, Alistair Cockburn's hexagonal architecture and Jeffrey Palermo's onion architecture are variations of this one idea ([service architecture patterns](/fundamentals/service-architecture-patterns)).

**Real-life example:** a restaurant kitchen's recipes don't change because you switch from a gas oven to an electric one. The recipe (domain) is independent; the oven (infrastructure) just has to meet "heat to 200°C".

**When not to:** small CRUD services where the "domain" is mostly validation; four layers of pass-through code is ceremony, not architecture.

## MVC, MVP and MVVM

All three separate **what the data is** from **how it's shown** and **how input is handled**.

| Pattern | Pieces | Where you see it |
|---|---|---|
| **MVC** (Model–View–Controller) | Controller receives input, updates the model, picks a view | Server-side frameworks: Rails, Spring MVC, NestJS controllers + templates |
| **MVP** (Model–View–Presenter) | Passive view; presenter holds all display logic | Older Android, desktop apps |
| **MVVM** (Model–View–ViewModel) | ViewModel exposes observable state; the view binds to it | SwiftUI, Jetpack Compose, Angular, Vue; React components + hooks work much the same way |

In a modern React app, a custom hook acts as the view model (state and behaviour) and the component is the view (rendering), which is exactly the "hooks own state, components render" rule.

**Real-life example:** a puppet show. The story (model) exists regardless of the puppets; the puppets (view) show it; the puppeteer (controller) turns the audience's shouts into story changes.

## Service layer

**Intent:** define the application's **use cases** in one layer that coordinates domain objects, repositories, transactions and events. Controllers stay thin (parse the request, call one service method, shape the response), and the same use case can be called from HTTP, a queue consumer or a CLI.

```ts
@Controller('orders')
export class OrdersController {
  constructor(private readonly service: OrdersService) {}
  @Post() create(@Body() dto: CreateOrderDto, @User() user: AuthUser) {
    return this.service.placeOrder(user.id, dto);           // thin
  }
}
// OrdersService.placeOrder: load cart, check stock, create Order, save, publish OrderPlaced
```

**Pitfall:** the **anaemic domain model**, where entities are bags of getters and setters and *all* rules live in huge services. Fowler calls it an anti-pattern: rules that belong to an order (can't ship before payment) should live on `Order` ([tell, don't ask](/fundamentals/design-principles)).

## Repository

**Intent:** mediate between the domain and the data store with a **collection-like interface**: `findById`, `save`, `findActiveByCustomer`. The domain doesn't know about SQL, ORMs or DynamoDB.

```ts
export interface OrdersRepository {
  findById(id: OrderId): Promise<Order | null>;
  findOpenForCustomer(customerId: string): Promise<Order[]>;
  save(order: Order): Promise<void>;
}

export class PostgresOrdersRepository implements OrdersRepository { /* SQL / ORM here */ }
export class InMemoryOrdersRepository implements OrdersRepository { /* Map, for tests */ }
```

**Real-life example:** a librarian. You ask for "books by this author"; you don't need to know the shelving system, and the library can reorganise the shelves without changing how you ask.

**Real software:** TypeORM and Spring Data repositories, this playbook's `ContentRepository` and `BoardStorage`.

**Pitfalls:** a "generic repository" exposing `query(anything)` leaks the database through the abstraction; name methods after domain questions instead. One repository per **aggregate**, not per table.

**Repository vs DAO:** a DAO (data access object) is table-oriented (`insertOrderRow`); a repository is domain-oriented and returns whole domain objects.

## Unit of work

**Intent:** keep track of everything changed during one business operation, then write all the changes **in one transaction** at the end.

```ts
await dataSource.transaction(async (tx) => {          // the unit of work
  const order = await tx.getRepository(Order).findOneByOrFail({ id });
  order.markPaid(paymentId);
  await tx.getRepository(Order).save(order);
  await tx.getRepository(Outbox).save(OutboxRow.from(new OrderPaid(order.id)));
});                                                   // commit both, or neither
```

ORMs implement it internally (Hibernate's session, Entity Framework's `DbContext`, TypeORM's transactional entity manager): they track loaded objects and flush only the changes.

**Real-life example:** a supermarket trip. You put things in the basket (and take some out) as you go, and pay **once** at the till. If your card is declined, you take nothing home.

**System link:** the unit of work is exactly how the **transactional outbox** commits the business change and the event together ([data & consistency patterns](/fundamentals/data-consistency-patterns)).

## DTOs and mappers

**Intent:** a **data transfer object** is a plain shape for crossing a boundary (HTTP request/response, message, cache entry). A **mapper** converts between DTOs and domain objects.

```ts
export class CreateOrderDto {                 // what the API accepts
  @IsArray() items!: { sku: string; qty: number }[];
  @IsOptional() @IsString() couponCode?: string;
}
export const toOrderResponse = (o: Order): OrderResponseDto =>
  ({ id: o.id, status: o.status, total: o.total.format() });   // never leak internals
```

**Why:** the API contract can stay stable while the domain changes; you never leak internal fields (password hashes, cost prices); validation happens at the boundary (fail fast).

**Real-life example:** a postcard. You send a short, fixed-format message, not your whole diary, and the reader doesn't need to know how your diary is organised.

## Domain-driven design building blocks

| Block | Definition | Example |
|---|---|---|
| **Entity** | Has an identity that persists while its attributes change | A `Customer` with ID 42 is the same customer after changing address |
| **Value object** | Defined only by its values; immutable; compared by value | `Money(50, 'GBP')`, `Address`, `DateRange`: two equal ones are interchangeable |
| **Aggregate** | A cluster of entities and value objects with one **root**; outside code changes it only through the root; it's the unit of consistency and of one transaction | `Order` (root) with its `OrderLine`s: you call `order.addItem()`, never edit a line directly |
| **Domain event** | Something meaningful that happened, named in the past tense | `OrderPlaced`, `PaymentFailed` |
| **Bounded context** | A boundary within which a model and its words have one meaning | "Product" means different things to Catalog and to Shipping |

**Value objects remove whole classes of bugs:**

```ts
class Money {
  private constructor(readonly pence: number, readonly currency: 'GBP' | 'EUR') {}
  static of(pence: number, currency: 'GBP' | 'EUR') {
    if (!Number.isInteger(pence) || pence < 0) throw new Error('invalid amount');  // always valid
    return new Money(pence, currency);
  }
  add(other: Money) {
    if (other.currency !== this.currency) throw new Error('currency mismatch');
    return Money.of(this.pence + other.pence, this.currency);                       // immutable
  }
}
```

No more adding pounds to euros, negative prices or floating-point pennies.

**Why aggregates matter for system design:** the aggregate is the natural boundary for a **transaction**, a **lock or version check**, a **partition key** and often a **microservice's data**. Keep aggregates small; reference other aggregates by ID; change one aggregate per transaction and use domain events (and eventual consistency) to update others. That's the bridge from low-level design to [sagas and outboxes](/fundamentals/data-consistency-patterns), and bounded contexts are the usual way to draw [microservice](/fundamentals/microservices-vs-monolith) boundaries.

**Real-life example:** a £5 note is a value object (you don't care which one you get); your passport is an entity (it's specifically yours, even after the photo changes).

## Null object

**Intent:** instead of returning `null` and forcing every caller to check, return an object with the same interface whose methods safely do nothing or return neutral values.

```ts
const NoDiscount: Discount = { apply: (price) => price, label: '' };
const discount = coupon ? discountFor(coupon) : NoDiscount;
total = discount.apply(total);              // no `if (discount)` anywhere
```

**Real-life example:** a "guest" library card that lets you browse but borrows nothing. The librarian treats everyone the same way, without checking "do they have a card?" each time.

**Real software:** no-op loggers and metrics clients in tests; a guest `User` object; `AbortSignal` that never aborts. Don't use it where absence is meaningful and must be handled (a missing payment method).

## Specification

**Intent:** turn a business rule into an object that can be tested, reused and **combined** with AND, OR and NOT.

```ts
type Spec<T> = (x: T) => boolean;
const and = <T>(...s: Spec<T>[]): Spec<T> => x => s.every(f => f(x));

const isAdult: Spec<User>        = u => u.age >= 18;
const isVerified: Spec<User>     = u => u.kycVerified;
const notBlocked: Spec<User>     = u => !u.blocked;
const canWithdraw = and(isAdult, isVerified, notBlocked);

if (!canWithdraw(user)) throw new ForbiddenException();
```

**Real-life example:** a theme-park ride sign: "taller than 1.2 m AND not pregnant AND no heart condition". Each rule is separate, and rides combine them differently.

**Real software:** eligibility and pricing rules, search filters that are also translated into SQL `WHERE` clauses, feature-flag targeting rules, authorisation policies.

## Putting it together: one request through a clean NestJS backend

```
 POST /orders
  → Middleware chain (request ID, auth, rate limit)        chain of responsibility
  → Controller: validate CreateOrderDto                     DTO, fail fast
  → OrdersService.placeOrder (use case)                     service layer
      → cartRepo.findByUser, productRepo.findMany            repository
      → Order.create(lines, Money…) enforces invariants      aggregate, value objects
      → pricing strategy for the user's tier                 strategy
      → unit of work: save Order + outbox OrderPlaced        unit of work, outbox
  → toOrderResponse(order)                                  mapper
  → OrderPlaced consumed by email, loyalty, analytics       observer → pub/sub
 All collaborators supplied by the DI container             dependency injection
```

Being able to narrate a request like this is often what distinguishes a strong low-level design answer.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "DI needs a framework." | Passing dependencies to a constructor *is* DI. Containers only automate the wiring. |
| "A repository is just a wrapper over the ORM." | It's a domain-shaped collection; it hides the ORM and speaks in domain terms. |
| "Services should contain all business logic." | That's the anaemic domain model. Rules about an entity belong on the entity. |
| "Clean architecture means many layers." | It means dependencies point inward. Small services can have two thin layers and still follow it. |
| "An aggregate is any group of related tables." | It's a consistency boundary: what must be valid together in one transaction. Keep it small. |

## Interview questions

### Q: What's dependency injection and why use it?
An object receives its dependencies (usually through its constructor) instead of creating them. That makes dependencies explicit, lets you swap implementations in one place (Stripe for a fake in tests, S3 for local disk in development) and lets a container manage lifetimes. It's the practical way to apply dependency inversion.

### Q: Walk me through the layers of a well-structured backend request.
Middleware handles cross-cutting concerns (auth, rate limits); the controller validates a DTO and calls one use case on the service layer; the service loads aggregates through repositories, calls domain methods that enforce the rules, and commits through a unit of work along with any outbox events; a mapper turns the result into a response DTO. Each layer can be tested in isolation.

### Q: What's the difference between an entity and a value object?
An entity has an identity that persists while its attributes change, like a customer or an order. A value object is defined only by its values, is immutable and is compared by value, like money, an address or a date range. Modelling amounts as a `Money` value object prevents currency mix-ups and invalid amounts at construction time.

### Q: Why, from first principles, should a transaction change only one aggregate?
An aggregate is the boundary inside which invariants must hold immediately, so it's the natural unit for a lock or version check. Transactions spanning many aggregates hold more locks for longer, conflict more, and become impossible once aggregates live in different services or shards. Changing one aggregate per transaction and propagating with domain events scales from one database to many.

### Q: What is the repository pattern and how does it help testing?
A repository is a collection-like interface for one aggregate, such as `findById` and `save`, expressed in domain terms, with the database details in an implementation. Business logic depends on the interface, so tests use an in-memory repository and run without a database, while production uses the Postgres one.

### Q: What is an anaemic domain model and why is it a problem?
Entities that are only data with getters and setters, with every rule in large service classes. Rules then get duplicated across services and can be bypassed by anyone who sets a field. Putting behaviour on the entity (`order.ship()` checks it's paid) keeps invariants in one place.

### Q: How does the unit of work relate to the transactional outbox?
The unit of work collects all changes from one business operation and commits them in one database transaction. The outbox adds the event row to that same unit of work, so the business change and the event to publish are committed atomically, which is what removes the dual-write problem.

## Interview soundbites

- "Constructor injection everywhere: dependencies are explicit and tests swap in fakes."
- "Dependencies point inward; Postgres and Stripe are adapters around the domain."
- "Thin controllers, use cases in the service layer, rules on the entities."
- "Money is a value object, so currency mix-ups can't compile past construction."
- "One aggregate per transaction; domain events carry the change to the others."

## Further reading

- Martin Fowler, *Patterns of Enterprise Application Architecture*.
- Eric Evans, *Domain-Driven Design*, and Vaughn Vernon, *Implementing Domain-Driven Design*.
- Robert C. Martin, *Clean Architecture*.
- NestJS documentation: providers, modules and dependency injection.
- Related: [SOLID principles](/fundamentals/solid-principles), [Service architecture patterns](/fundamentals/service-architecture-patterns), [Data & consistency patterns](/fundamentals/data-consistency-patterns).
