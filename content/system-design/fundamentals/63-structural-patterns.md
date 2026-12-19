---
title: Structural Patterns
summary: How objects are wrapped and combined into bigger structures. Adapter, Facade, Decorator, Proxy, Composite, Bridge and Flyweight, with a kid-level analogy, a real-life example and TypeScript for each, the near-identical-looking wrappers told apart, and the same patterns at system scale (API gateways, sidecars, CDNs).
category: Code Design
order: 113
---

## The problem: things that don't fit, or don't fit *yet*

You rarely write everything from scratch. You glue together a payment SDK with an awkward API, a legacy module, a logger that needs timing added, a remote service that should feel like a local object. Each time, you need to **change how something looks or behaves from the outside without rewriting it**.

Structural patterns are the standard ways to wrap and combine objects. Several of them look the same in code (a class holding another object and forwarding calls), so the key interview skill is knowing **what each wrapper is *for*:**

| Pattern | Wraps to… | Interface it exposes |
|---|---|---|
| **Adapter** | Make something fit an interface it doesn't match | A *different* interface (the one you need) |
| **Facade** | Make a complex subsystem easy to use | A *new, simpler* interface |
| **Decorator** | Add behaviour | The *same* interface |
| **Proxy** | Control access to the object | The *same* interface |

## At a glance

| Pattern | Intent | Kid version |
|---|---|---|
| **Adapter** | Convert one interface into another that clients expect | A travel plug adapter so your charger fits a foreign socket |
| **Facade** | One simple front door to a complicated system | A TV remote's "movie mode" button that sets the lights, sound and screen at once |
| **Decorator** | Add responsibilities by wrapping, without changing the class | Putting a raincoat on: still you, now waterproof |
| **Proxy** | A stand-in that controls access to the real object | A receptionist who decides whether you can see the doctor |
| **Composite** | Treat a single item and a group of items the same way | A box of crayons and one crayon: both can be "put away" |
| **Bridge** | Split an abstraction from its implementation so both can vary | A remote (abstraction) works any TV brand (implementation) |
| **Flyweight** | Share common state among many small objects to save memory | A class shares one set of encyclopedias instead of 30 copies |

## Adapter

**Intent:** let classes with incompatible interfaces work together by translating between them.

```ts
// what our code expects
interface PaymentGateway { charge(amountPence: number, cardToken: string): Promise<string>; }

// what the vendor SDK offers
class LegacyPayClient {
  makePayment(req: { value: string; currency: 'GBP'; card: string }): Promise<{ txn_ref: string }>;
}

// the adapter
class LegacyPayAdapter implements PaymentGateway {
  constructor(private client: LegacyPayClient) {}
  async charge(amountPence: number, cardToken: string) {
    const res = await this.client.makePayment({
      value: (amountPence / 100).toFixed(2), currency: 'GBP', card: cardToken,
    });
    return res.txn_ref;
  }
}
```

The rest of the app keeps using `PaymentGateway`. Switching vendors means writing a new adapter.

**Real-life example:** a travel plug adapter. Your charger and the foreign socket both work fine; the adapter only translates the shape.

**Real software:** database drivers behind an ORM's dialects; logging libraries adapting to a common interface; wrapping a callback API as promises (`util.promisify` is an adapter); the anti-corruption layer is an adapter with a domain-protection purpose ([service architecture patterns](/fundamentals/service-architecture-patterns)).

## Facade

**Intent:** provide one simple interface to a complex subsystem.

```ts
class CheckoutFacade {
  constructor(private cart: CartService, private stock: InventoryService,
              private pay: PaymentService, private mail: EmailService) {}

  async placeOrder(userId: string, cardToken: string): Promise<OrderId> {
    const items = await this.cart.items(userId);
    await this.stock.reserve(items);
    const paymentId = await this.pay.charge(total(items), cardToken);
    const orderId = await this.cart.convertToOrder(userId, paymentId);
    await this.mail.sendConfirmation(userId, orderId);
    return orderId;
  }
}
// controller: await checkout.placeOrder(user.id, body.cardToken)
```

The subsystems are still available to anyone who needs fine control; the facade is a convenience, not a wall.

**Real-life example:** a hotel concierge. You say "I'd like dinner and a taxi at 8"; they deal with the restaurant, the taxi firm and the timing.

**Real software:** jQuery over the raw DOM; the AWS SDK's high-level `Upload` helper over multipart upload calls; an **API gateway or BFF** that turns many service calls into one endpoint is a facade at system scale.

**Pitfall:** a facade that keeps growing becomes a "god object". Keep it to coordinating, not deciding business rules.

## Decorator

**Intent:** attach extra behaviour to an object dynamically by wrapping it in another object with the **same interface**. Wrappers can be stacked.

```ts
interface HttpClient { get(url: string): Promise<Response>; }

class FetchClient implements HttpClient { get(url: string) { return fetch(url); } }

class LoggingClient implements HttpClient {
  constructor(private inner: HttpClient) {}
  async get(url: string) {
    const start = Date.now();
    const res = await this.inner.get(url);
    console.info(`GET ${url} ${res.status} ${Date.now() - start}ms`);
    return res;
  }
}

class RetryingClient implements HttpClient {
  constructor(private inner: HttpClient, private attempts = 3) {}
  async get(url: string) { /* try inner.get up to N times with backoff */ }
}

const client: HttpClient = new LoggingClient(new RetryingClient(new FetchClient()));
```

Each concern lives in its own class, and you choose the combination at wiring time instead of creating `LoggingRetryingCachingFetchClient`.

**Real-life example:** dressing for weather. A jumper, then a coat, then a raincoat. You're still you, each layer adds something, and you can take any one off.

**Real software:** Express/Koa **middleware** and Axios interceptors (decorators around a request handler); Java's `BufferedInputStream(new FileInputStream(…))`; TypeScript/NestJS decorators like `@UseGuards` and `@Cacheable` (the language feature named after this pattern); React higher-order components such as `withRouter(Component)`.

**Pitfall:** deep stacks are hard to debug, and wrapper order matters (does logging see each retry, or only the final result?).

## Proxy

**Intent:** provide a stand-in for another object to **control access** to it, with the same interface.

| Kind | Controls | Example |
|---|---|---|
| **Virtual proxy** | *When* the real object is created | Load a high-resolution image only when it scrolls into view |
| **Protection proxy** | *Who* may call it | Check permissions before forwarding `deleteUser()` |
| **Remote proxy** | *Where* it lives | A gRPC client stub that makes a remote service look like a local object |
| **Caching proxy** | *Whether* to call it at all | Return a cached result for the same input |

```ts
class CachedProductRepo implements ProductRepo {
  private cache = new Map<string, Product>();
  constructor(private real: ProductRepo) {}
  async byId(id: string) {
    if (!this.cache.has(id)) this.cache.set(id, await this.real.byId(id));
    return this.cache.get(id)!;
  }
}
```

**Real-life example:** a celebrity's agent. You talk to the agent as if you were talking to the celebrity, and the agent decides what gets through.

**Real software:** JavaScript's built-in `Proxy` object (Vue 3 and MobX use it for reactivity); ORM lazy-loading proxies; gRPC stubs. At system scale: **reverse proxies, CDNs** (caching proxies) and **sidecars** (an Envoy sidecar is a proxy that adds mTLS, retries and metrics) ([proxies, gateways & Ingress](/fundamentals/proxies-gateways-and-ingress)).

**Decorator vs proxy:** the code looks identical. A decorator *adds behaviour* chosen by the client, often stacked; a proxy *controls access* to the subject, usually transparently. A caching wrapper is called either, depending on emphasis.

## Composite

**Intent:** compose objects into **tree structures** and let clients treat single items and groups the same way.

```ts
interface FileNode { name: string; size(): number; }

class File implements FileNode {
  constructor(public name: string, private bytes: number) {}
  size() { return this.bytes; }
}
class Folder implements FileNode {
  constructor(public name: string, private children: FileNode[] = []) {}
  add(n: FileNode) { this.children.push(n); }
  size() { return this.children.reduce((sum, c) => sum + c.size(), 0); }  // recursion
}

root.size();   // works the same whether root is a file or a folder with 10,000 descendants
```

**Real-life example:** an army. The general gives an order to a division; the division passes it to brigades, brigades to squads, squads to soldiers. Giving an order works the same at every level.

**Real software:** the DOM and React's component tree; file systems; UI layouts (a panel containing panels and buttons); organisation charts; menu and sub-menu structures; pricing where a bundle contains products and other bundles; grouped nodes on a diagramming canvas.

## Bridge

**Intent:** split one large class into two separate hierarchies, an **abstraction** and an **implementation**, so each can vary independently. It avoids the combinatorial explosion of subclasses.

```
 Without bridge:  EmailAlert, SmsAlert, SlackAlert × Urgent, Normal, Digest  = 9 classes
 With bridge:     Alert (Urgent | Normal | Digest)  ──has a──▶  Channel (Email | Sms | Slack)
                  3 + 3 = 6 classes, and any combination works
```

```ts
interface Channel { deliver(to: string, text: string): Promise<void>; }
abstract class Alert {
  constructor(protected channel: Channel) {}
  abstract send(to: string, event: AppEvent): Promise<void>;
}
class UrgentAlert extends Alert {
  send(to: string, e: AppEvent) { return this.channel.deliver(to, `[URGENT] ${e.title}`); }
}
new UrgentAlert(new SlackChannel());
```

**Real-life example:** a universal remote and TV brands. Remote designs (simple, advanced) and TV brands vary independently; any remote works any TV through a common signal.

**Real software:** JDBC (one API, many drivers); cross-platform UI toolkits (widgets vs platform renderers); a logging API separated from its output transports (console, file, Datadog).

**Bridge vs Adapter:** a bridge is designed *up front* so two dimensions can vary; an adapter is applied *after the fact* to make existing, incompatible things fit.

## Flyweight

**Intent:** support huge numbers of small objects efficiently by **sharing the state they have in common** (intrinsic state) and passing in what differs (extrinsic state).

**Worked example:** a text editor showing a 1-million-character document. If every character object stored its own font, size and colour (~100 bytes), that's ~100 MB. With flyweights, each character stores just a reference to a shared style object plus its position; with 20 distinct styles, the shared data is a few kilobytes.

```ts
class GlyphStyle { constructor(readonly font: string, readonly size: number, readonly colour: string) {} }
const styles = new Map<string, GlyphStyle>();
function style(font: string, size: number, colour: string) {
  const key = `${font}|${size}|${colour}`;
  if (!styles.has(key)) styles.set(key, new GlyphStyle(font, size, colour));
  return styles.get(key)!;                 // shared, immutable
}
```

**Real-life example:** a classroom shares one wall map instead of giving every pupil their own.

**Real software:** string interning; sprites and textures shared across thousands of game objects; map tiles; icon caches. Shared flyweights **must be immutable**, or one change affects everything that shares them.

## Structural patterns at system scale

| Code pattern | System-design equivalent |
|---|---|
| Adapter | Anti-corruption layer; protocol translation at a gateway (REST → gRPC) |
| Facade | API gateway aggregation; Backend for Frontend |
| Decorator | Middleware pipelines; service-mesh filters adding auth, retries, metrics |
| Proxy | Reverse proxy, CDN (caching proxy), sidecar, ambassador |
| Composite | Hierarchical data: org charts, folder trees, nested comments |
| Flyweight | Deduplicated blobs in object storage; shared CDN assets |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Adapter, decorator and proxy are the same thing." | Same shape, different purpose: adapt an interface, add behaviour, or control access. |
| "A facade hides the subsystem completely." | It simplifies the common path; advanced users can still reach the subsystem directly. |
| "TypeScript `@decorators` are the Decorator pattern." | They're a language feature named after it; many are used for metadata rather than wrapping. |
| "Composite is only for UI." | Any part–whole hierarchy fits: file systems, bundles, org charts, permission groups. |
| "Flyweight is a cache." | A cache avoids repeated *work*; a flyweight avoids repeated *memory* by sharing immutable state. |

## Interview questions

### Q: What's the difference between Adapter, Decorator, Proxy and Facade?
All four wrap something. An adapter changes the interface to one the client expects; a decorator keeps the interface and adds behaviour; a proxy keeps the interface and controls access (lazy, remote, protected, cached); a facade offers a new, simpler interface over many objects. Name the purpose and the pattern follows.

### Q: How would you add logging, retries and caching to an HTTP client without one giant class?
Define an `HttpClient` interface and write a decorator for each concern (`LoggingClient`, `RetryingClient`, `CachingClient`) that wraps another `HttpClient`. Compose them at startup in the order you want. Each concern is tested alone, and combinations need no new classes.

### Q: Where do you see the Proxy pattern in system design?
Reverse proxies and load balancers stand in for backend servers; CDNs are caching proxies; Envoy sidecars are proxies adding mTLS, retries and telemetry; gRPC client stubs are remote proxies. In each case the client talks to the stand-in as if it were the real thing.

### Q: Walk me through how Composite makes a file-size calculation simple.
Files and folders share a `size()` interface. A file returns its bytes; a folder returns the sum of its children's `size()`, recursing naturally. The caller asks the root for its size and never checks whether it's holding a file or a folder.

### Q: Why, from first principles, does Bridge reduce the number of classes?
With two independent dimensions (alert type × delivery channel) expressed by inheritance alone, you need one subclass per combination, so M × N classes. Splitting them into two hierarchies connected by composition needs M + N classes, and new combinations come for free.

### Q: When would you use an Adapter in a real project?
Whenever a third-party SDK or legacy module doesn't match the interface the domain wants, such as payment providers, email vendors or an old internal API. The adapter translates field names, units, errors and async style, so the rest of the code depends only on our interface, and switching vendors means writing one new adapter.

### Q: What must be true of flyweight objects?
They must be immutable, because many places share the same instance and any mutation would change all of them. Only intrinsic, shared state goes in the flyweight; the varying extrinsic state (position, owner) is stored by the caller or passed in.

## Interview soundbites

- "Same wrapper shape, different intent: adapter translates, decorator adds, proxy guards, facade simplifies."
- "Middleware is the decorator pattern: logging, auth and retries each wrap the handler."
- "A CDN is a caching proxy and a sidecar is a proxy; the pattern scales from objects to infrastructure."
- "Vendors sit behind adapters, so switching provider is one new class."
- "Bridge turns M × N subclasses into M + N."

## Further reading

- Gamma, Helm, Johnson & Vlissides, *Design Patterns* (the structural patterns chapter).
- Eric Freeman & Elisabeth Robson, *Head First Design Patterns*.
- Refactoring.Guru's design-patterns catalogue: illustrated explanations.
- Related: [Creational patterns](/fundamentals/creational-patterns), [Behavioral patterns](/fundamentals/behavioral-patterns), [Service architecture patterns](/fundamentals/service-architecture-patterns).
