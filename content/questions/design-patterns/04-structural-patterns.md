---
title: Structural patterns
summary: Adapter, Bridge, Composite, Decorator, Facade, Flyweight and Proxy - ways to assemble objects and classes into larger structures while keeping them flexible.
---

## What is the Adapter pattern? {basic}

**In one line:** an adapter is a wrapper around an object whose interface does not match. It gives the interface that your code expects, and converts the calls between the two.

**Picture it:** a travel plug adapter. Your charger does not change, and the wall socket does not change. The adapter between them makes them fit.

```ts
interface PaymentGateway { charge(amountPaise: number, ref: string): Promise<boolean> }

// a third-party SDK with a different shape
class LegacyPayClient {
  makePayment(opts: { rupees: number; orderId: string }, cb: (err: Error | null, ok?: boolean) => void) {}
}

class LegacyPayAdapter implements PaymentGateway {
  constructor(private client: LegacyPayClient) {}
  charge(amountPaise: number, ref: string) {
    return new Promise<boolean>((resolve, reject) =>
      this.client.makePayment({ rupees: amountPaise / 100, orderId: ref }, (err, ok) => (err ? reject(err) : resolve(!!ok))),
    );
  }
}
```

**Use it for:** connecting third-party code or old code, using different vendors behind one interface, or converting data formats (XML to JSON). `util.promisify` is also an adapter, because it converts callbacks to promises.

**Adapter vs Facade vs Decorator:**
- An **adapter** changes the interface of one object to the interface that is expected.
- A **facade** creates a new and simpler interface for a full subsystem.
- A **decorator** keeps the same interface and adds new behaviour.

## What is the Bridge pattern? {advanced}

**In one line:** sometimes a class can change in two independent ways. Bridge divides it into two separate groups of classes, the abstraction and the implementation, and connects them with composition. Then each side can grow without creating a class for every combination.

**The problem:** with `Shape` × colour, you get `RedCircle`, `BlueCircle`, `RedSquare`, `BlueSquare`. Each new colour or shape adds many more classes.

```ts
interface Renderer { drawCircle(r: number): string }          // implementation side
class SvgRenderer implements Renderer { drawCircle(r: number) { return `<circle r="${r}"/>`; } }
class CanvasRenderer implements Renderer { drawCircle(r: number) { return `ctx.arc(…${r}…)`; } }

abstract class Shape {                                          // abstraction side
  constructor(protected renderer: Renderer) {}
  abstract draw(): string;
}
class Circle extends Shape {
  constructor(renderer: Renderer, private r: number) { super(renderer); }
  draw() { return this.renderer.drawCircle(this.r); }
}

new Circle(new SvgRenderer(), 5).draw();
new Circle(new CanvasRenderer(), 5).draw();     // shapes and renderers vary independently
```

**Where you see it:** UI components that work with different platform renderers, remote controls and devices, loggers that can send logs to different places, and database libraries that work with different drivers.

**Bridge vs Adapter:** you plan a Bridge from the beginning, so that two things can change independently. You use an Adapter later, when two existing things don't match and you want to make them work together.

## What is the Composite pattern? {intermediate}

**In one line:** Composite puts objects in a tree. A single item (leaf) and a group (composite) have the same interface. So your code can use one object and a full group in the same way.

**Picture it:** an order box can have products, or smaller boxes inside it. To get the total price, you ask the top box. Each box asks the things inside it, and adds the prices.

```ts
interface Item { price(): number }

class Product implements Item {
  constructor(private amount: number) {}
  price() { return this.amount; }
}
class Box implements Item {
  private children: Item[] = [];
  add(item: Item) { this.children.push(item); return this; }
  price() { return this.children.reduce((s, c) => s + c.price(), 2); }   // 2 for packaging
}

const order = new Box().add(new Product(100)).add(new Box().add(new Product(50)).add(new Product(30)));
order.price();   // 184
```

**Where you see it:** the DOM (Document Object Model) and the React component tree, files and folders, menus with submenus, organisation charts, and expression trees in compilers.

**Trap:** if everything has the same interface, a leaf can get methods that make no sense for it, like `add` on a `Product`. So if possible, keep the methods for children only on the composite.

## When would you wrap an object with a Decorator? {intermediate}

**In one line:** Decorator adds new behaviour to an object by putting it inside another object that has the same interface. You can put one wrapper over another, in any combination, while the program is running.

**The problem:** a `Notifier` sends email. Some users also want SMS, some want Slack, and some want all three. If you create a child class for each combination (`EmailAndSmsNotifier`, …), there will be too many classes.

```ts
interface Notifier { send(msg: string): Promise<void> }

class EmailNotifier implements Notifier { async send(msg: string) { /* email */ } }

abstract class NotifierDecorator implements Notifier {
  constructor(protected inner: Notifier) {}
  send(msg: string) { return this.inner.send(msg); }
}
class SmsDecorator extends NotifierDecorator {
  async send(msg: string) { await super.send(msg); /* also SMS */ }
}
class SlackDecorator extends NotifierDecorator {
  async send(msg: string) { await super.send(msg); /* also Slack */ }
}

const notifier = new SlackDecorator(new SmsDecorator(new EmailNotifier()));
```

**Where you see it:** Java I/O (input/output) streams (`BufferedInputStream(new FileInputStream(…))`), Express middleware, function wrappers (`withRetry(withLogging(fetch))`), higher-order components in React, and decorators in TypeScript and in the TC39 proposal (TC39 is the group that maintains the JavaScript standard).

**Decorator vs inheritance:** inheritance adds behaviour to the full class when you write the code. A decorator adds it to one object while the program is running, and you can combine decorators freely.

**Trap:** the order of the wrappers is important. Also, if there are too many wrappers, debugging becomes difficult.

## What is the Facade pattern? {basic}

**In one line:** a facade gives one simple interface for a complex subsystem that has many classes, libraries or steps. So the client calls one method, and does not have to manage all the steps.

**Picture it:** you order something by phone. You talk to only one person, and that person talks to the warehouse, billing and delivery for you.

```ts
class VideoConverter {                                  // the facade
  convert(file: string, format: 'mp4' | 'webm') {
    const source = new VideoFile(file);
    const codec = CodecFactory.extract(source);
    const target = format === 'mp4' ? new H264Codec() : new Vp9Codec();
    const buffer = BitrateReader.convert(BitrateReader.read(source, codec), target);
    return new AudioMixer().fix(buffer);
  }
}

new VideoConverter().convert('talk.ogg', 'mp4');      // the client knows one class
```

**Where you see it:** SDKs (Software Development Kits) that hide the raw HTTP API calls, a `checkout()` method that manages the cart, payment, inventory and email, and jQuery over the DOM.

**Traps:** a facade can become a "god object", which means one class that is connected to everything. If this happens, divide it into several facades, one for each use case. Also, a facade does not block the subsystem. Advanced users can still use it directly when they need to.

## What is the Flyweight pattern? {advanced}

**In one line:** Flyweight saves memory when you have a very large number of similar objects. The common part that never changes (intrinsic state) is shared between them. Each object stores only the part that is different (extrinsic state).

**The problem:** a game has a million bullets or particles. If each one keeps its own copy of the same image and colour, the memory runs out.

```ts
class TreeType {                                     // flyweight: shared, immutable
  constructor(readonly name: string, readonly texture: ImageBitmap) {}
}

class TreeTypeFactory {
  private static cache = new Map<string, TreeType>();
  static get(name: string, texture: ImageBitmap) {
    if (!this.cache.has(name)) this.cache.set(name, new TreeType(name, texture));
    return this.cache.get(name)!;
  }
}

class Tree {                                         // cheap: only position plus a reference
  constructor(public x: number, public y: number, public type: TreeType) {}
}

const forest = coordinates.map(([x, y]) => new Tree(x, y, TreeTypeFactory.get('oak', oakTexture)));
```

**Where you see it:** characters in text editors, map tiles, images in games, string interning (keeping only one copy of the same string), and React, when it reuses the same element types.

**Trap:** use it only when the number of objects is really large, because it makes the code more complex. Also, the shared part must never change.

## What is the Proxy pattern? {intermediate}

**In one line:** a proxy is an object that stands in front of another object and has the same interface. It controls the access to the real object. For example, it can create it later, cache its results, check permissions, log the calls, or send them over the network.

**Picture it:** a credit card is a proxy for your bank account. You use it like cash, but it checks and records everything.

```ts
interface VideoService { getVideo(id: string): Promise<Video> }

class CachedVideoService implements VideoService {
  private cache = new Map<string, Promise<Video>>();
  constructor(private real: VideoService) {}
  getVideo(id: string) {
    if (!this.cache.has(id)) this.cache.set(id, this.real.getVideo(id));   // caching proxy
    return this.cache.get(id)!;
  }
}
```

**Types:**
- **Virtual proxy:** creates the heavy object only when it is used for the first time (lazy loading).
- **Protection proxy:** checks the permissions before it passes the call.
- **Remote proxy:** a local object that sends the calls over the network, like RPC (Remote Procedure Call) stubs and gRPC clients.
- **Caching, logging and smart-reference proxies.**

**In JavaScript:** there is a built-in `Proxy` object for this. Vue 3 (for reactivity), Immer and MobX use it.

**Proxy vs Decorator:** the structure is the same, but the purpose is different. A proxy controls the access to the real object, and many times it also creates that object. With a decorator, the client puts the wrappers together to add features.
