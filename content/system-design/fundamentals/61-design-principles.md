---
title: Design Principles Beyond SOLID
summary: The principles interviewers expect you to name and apply. Coupling and cohesion, separation of concerns, DRY (and when duplication is better), KISS, YAGNI, composition over inheritance, program to an interface, Law of Demeter, tell-don't-ask, encapsulate what varies, fail fast, least astonishment, and command–query separation, each with a kid-level analogy and a real example.
category: Code Design
order: 111
---

## The problem: "clean code" is too vague to use

"Write clean code" doesn't tell you what to do on a Tuesday afternoon with a messy pull request. Design principles are the specific, nameable rules of thumb that experienced engineers apply without thinking. Knowing them by name lets you **explain a design decision** in one sentence: "I'm keeping this duplication because the two rules will diverge" sounds very different from "I didn't bother".

Almost all of them serve the two ideas underneath SOLID:

| Idea | Meaning | Kid version |
|---|---|---|
| **Low coupling** | Changing one module rarely forces changes in another | Your toys are in separate boxes, so spilling the paint doesn't ruin the Lego |
| **High cohesion** | Things inside a module belong together and change together | All the Lego pieces are in the Lego box, not scattered through every drawer |

Larry Constantine described coupling and cohesion in the late 1960s, and they're still the most useful lens: every principle below either reduces coupling, increases cohesion, or keeps you from building things you don't need.

## The principles at a glance

| Principle | One-line rule | Kid version |
|---|---|---|
| **Separation of concerns** | Different concerns live in different places | Kitchen for cooking, bedroom for sleeping |
| **DRY** | Every piece of *knowledge* has one authoritative home | Write the family's address in one notebook, not on 20 scraps |
| **KISS** | Choose the simplest design that works | Use a spoon for soup, not a soup-drinking robot |
| **YAGNI** | Don't build it until you need it | Don't pack snow boots for a beach trip "just in case" |
| **Composition over inheritance** | Build behaviour by combining parts, not by deep family trees | Build a robot from Lego parts, instead of being born a robot |
| **Program to an interface** | Depend on what something *does*, not what it *is* | You need "something to write with"; pen or pencil both work |
| **Law of Demeter** | Talk only to your immediate friends | Ask the shopkeeper for milk; don't walk into their storeroom |
| **Tell, don't ask** | Tell objects what to do; don't pull their data out and decide for them | Tell the dog "sit"; don't move its legs yourself |
| **Encapsulate what varies** | Isolate the part most likely to change | Batteries are replaceable; the rest of the toy stays the same |
| **Fail fast** | Detect and report errors as early as possible | Check the bag for your homework before leaving, not at school |
| **Least astonishment** | Things should behave the way their name suggests | A button marked "Stop" shouldn't play music |
| **Command–query separation** | A method either changes state or returns data, not both | Asking "what time is it?" shouldn't change the clock |

## Separation of concerns

Coined by Edsger Dijkstra in 1974: deal with one aspect of a problem at a time, and keep different aspects in different parts of the code.

**Real example:** in a web app, routing, validation, business rules, persistence and presentation each live in their own layer. In the frontend, components render, hooks hold state, and API clients talk to the server. The same idea shapes systems: the CDN handles delivery, the gateway handles authentication, services handle business logic.

**Violation:** a React component that fetches data, applies discount rules, formats currency and posts analytics. A change to any of those four risks breaking the others.

## DRY: Don't Repeat Yourself

From Andy Hunt and Dave Thomas's *The Pragmatic Programmer* (1999): **"Every piece of knowledge must have a single, unambiguous, authoritative representation within a system."** It's about **knowledge**, not identical-looking lines of code.

**Good DRY:** the VAT rate, the password policy or the "is this order refundable?" rule is defined once, so a change happens in one place and can't be forgotten in another.

**False DRY (the more common mistake):** two functions look the same today, so you merge them, but they represent *different* knowledge:

```ts
// both "max 50 characters" today… but for different reasons
const isValidUsername = (s: string) => s.length <= 50;     // product decision
const isValidSkuCode  = (s: string) => s.length <= 50;     // warehouse system limit
```

Merging them into `isShortString` couples two unrelated decisions; when the warehouse limit changes, usernames change too. Sandi Metz's line applies: **"duplication is far cheaper than the wrong abstraction."** The practical rule is the **rule of three**: tolerate duplication twice, and extract on the third time once you can see what's really shared.

**At system level:** DRY across services is often wrong. Sharing a "common domain model" library between services couples their deploys; duplicating a small DTO in each is usually better.

## KISS: Keep It Simple

Prefer the simplest design that meets the requirements. Simple code has fewer bugs, is faster to read and is easier to change.

**Real example:** a cron job plus a database table instead of Kafka for 100 background jobs a day; a monolith instead of twelve services for a team of four; a `Map` instead of a custom cache class.

**In interviews:** start with the simplest architecture that meets the stated scale, and add complexity only when a requirement forces it. Interviewers reward this more than a diagram with every technology in it ([interview framework](/fundamentals/interview-framework)).

## YAGNI: You Aren't Gonna Need It

From Extreme Programming: don't build features or flexibility for imagined future needs. Code you write "just in case" has to be designed, tested, maintained and understood by everyone, and the future usually needs something slightly different anyway.

**Real example:** a plug-in system for "future payment providers" when you have one provider and no plans for a second. When the second arrives, refactor; you'll know exactly what varies.

**Not YAGNI:** things that are expensive to add later, like security, observability, data model choices and API contracts. YAGNI is about speculative *features*, not about skipping foundations.

## Composition over inheritance

From the *Design Patterns* book (Gamma et al., 1994): "favour object composition over class inheritance."

**Why inheritance hurts at scale:** a subclass depends on its parent's internals (the "fragile base class" problem), hierarchies explode combinatorially, and you can only inherit along one axis.

```ts
// inheritance explosion
class Bird {}  class FlyingBird extends Bird {}  class SwimmingBird extends Bird {}
class FlyingSwimmingBird …?   // duck? and what about a penguin that swims but can't fly?

// composition: assemble capabilities
class Duck    { constructor(public move = [new Fly(), new Swim(), new Walk()]) {} }
class Penguin { constructor(public move = [new Swim(), new Walk()]) {} }
```

**Real example:** React moved from class components and mixins to function components and **hooks**, which compose behaviour (`useAuth`, `useTheme`, `useAutosave`) instead of inheriting it. Game engines use entity–component systems for the same reason.

**Inheritance is still fine** for true "is-a" relationships with a stable, shallow hierarchy, especially framework base classes designed for extension.

## Program to an interface, not an implementation

Depend on the **contract** (what a thing can do) rather than the concrete class. The caller of `storage.save(board)` shouldn't know or care whether it's localStorage, IndexedDB or an HTTP API. This is the everyday form of dependency inversion ([SOLID](/fundamentals/solid-principles)).

**Kid version:** a shop accepts "any payment card", not "only cards from one bank".

## Law of Demeter (principle of least knowledge)

From a 1987 project at Northeastern University: a method should only call methods on itself, its parameters, objects it creates, and its direct fields. It shouldn't reach *through* objects.

```ts
// train wreck: knows the structure of three other objects
const city = order.getCustomer().getAddress().getCity();

// better: ask your direct collaborator
const city = order.shippingCity();
```

If the address moves from customer to a separate shipping profile, only `Order` changes, not every caller.

**Kid version:** a paperboy asks for payment; he doesn't take your wallet out of your pocket and look inside.

**Careful:** fluent builders and query chains (`query.where(…).orderBy(…)`) are fine. Demeter is about navigating other objects' internals, not counting dots.

## Tell, don't ask

Instead of pulling data out of an object, making a decision and writing data back, **tell the object to do the work**. Behaviour lives with the data it uses.

```ts
// ask: the rule leaks into every caller
if (account.balance >= amount) { account.balance -= amount; } else { throw … }

// tell: the rule lives in one place, and the invariant can't be bypassed
account.withdraw(amount);
```

**Real example:** a domain entity like `Order` exposes `cancel()`, `ship()` and `addItem()`, which check their own rules ("can't ship a cancelled order"), instead of exposing a settable `status` that any caller can corrupt.

## Encapsulate what varies

Find the part of the system that's most likely to change and put it behind a stable boundary. Most behavioural design patterns are this principle applied: Strategy isolates a varying algorithm, Observer isolates a varying set of listeners, Factory isolates which class gets created.

**Real example:** tax rules vary by country, so they sit behind a `TaxPolicy` interface, while order totals, invoices and reports stay unchanged when a new country launches.

## Fail fast

Detect invalid states as early as possible and stop loudly, rather than carrying on and failing somewhere far away with a confusing error.

- Validate configuration at **startup**: a missing `DATABASE_URL` should crash the deploy, not the first request at 3 a.m.
- Validate input at the **boundary** (request schema validation with zod or class-validator), so the core can trust its data.
- Use assertions for "impossible" states.

**Balance:** fail fast inside the system, but present failures *gracefully* to users, with fallbacks for non-critical features ([resilience patterns](/fundamentals/resilience-patterns)). Fail fast also appears in distributed systems: a circuit breaker is fail fast applied to a dependency.

## Principle of least astonishment

Code, APIs and UIs should behave the way a reasonable user expects from their name and context. `getUser()` shouldn't create a user; `DELETE` shouldn't return 200 and do nothing; a `sort()` that also removes duplicates surprises everyone.

**Real example:** HTTP semantics are a least-astonishment contract: `GET` is safe, `PUT` and `DELETE` are idempotent. Breaking them breaks caches, retries and proxies ([REST & HTTP](/fundamentals/rest-and-http)).

## Command–query separation (CQS)

From Bertrand Meyer: a method is either a **command** (changes state, returns nothing) or a **query** (returns data, changes nothing). Queries can then be called freely, cached, retried and reordered without side effects.

```ts
stack.pop();    // violates CQS: removes AND returns (a pragmatic, accepted exception)
cart.add(item); // command
cart.total();   // query
```

Scaled up to architecture, CQS becomes **CQRS**: separate models for writes and reads ([data & consistency patterns](/fundamentals/data-consistency-patterns)).

## Principles in tension

Principles conflict, and the skill is choosing deliberately:

| Tension | How to decide |
|---|---|
| DRY vs low coupling | Share knowledge that must change together; duplicate things that only *look* alike |
| Open/closed vs YAGNI | Add the extension point when the second variation appears, not before |
| KISS vs "proper" layering | Layers pay off in long-lived, multi-team code; a small tool can be one file |
| Fail fast vs graceful degradation | Fail fast on bugs and invalid config; degrade gracefully on dependency failures |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "DRY means never write similar code twice." | DRY is about knowledge. Merging code that only looks similar creates the wrong abstraction. |
| "YAGNI means skip tests, security or monitoring." | YAGNI is about speculative features. Foundations that are costly to retrofit aren't speculative. |
| "Inheritance is bad." | Deep or wide hierarchies are bad. Shallow, true "is-a" relationships are fine. |
| "Law of Demeter means count the dots." | Fluent APIs are fine. It's about not navigating other objects' internal structure. |
| "KISS means fewest lines of code." | Simple means easy to understand and change, which sometimes takes more lines, not fewer. |

## Interview questions

### Q: What do coupling and cohesion mean, and why do they matter?
Coupling is how much one module depends on another's details; cohesion is how closely the contents of one module belong together. Low coupling and high cohesion mean a change stays local: you edit one module and nothing else breaks. Almost every other principle is a way of getting there.

### Q: When is duplication better than DRY?
When the two pieces of code represent different knowledge that happens to look the same today, such as two 50-character limits with different reasons behind them. Merging them couples decisions that will diverge, and unpicking a wrong abstraction later is expensive. I wait for the rule of three and check that the code really encodes the same rule.

### Q: Why prefer composition over inheritance? Give an example.
Inheritance couples a subclass to its parent's internals and forces one fixed hierarchy, which explodes when behaviours combine (flying, swimming, walking birds). Composition assembles behaviours from small parts that can be mixed and swapped at runtime. React hooks replacing class components and mixins are a good real-world example.

### Q: Walk me through applying "tell, don't ask" to a bank account.
Instead of callers reading the balance, checking it and writing a new balance, the account exposes `withdraw(amount)`, which checks the rule and updates itself. The invariant (no overdraft) lives in one place and can't be bypassed, and callers don't need to know how the balance is stored.

### Q: How do YAGNI and the open/closed principle fit together?
OCP says to make code extensible where variation is expected; YAGNI says not to build for imagined variation. Together: write the simple version first, and when a second variation actually appears, refactor in an extension point (a strategy or interface). Then the third variation is cheap.

### Q: Why, from first principles, should configuration be validated at startup?
An invalid config found at startup fails the deploy, and the old version keeps serving, so the impact is zero. Found later, it fails real requests, often hours afterwards and far from the cause. Failing fast moves the error to the cheapest, most obvious point.

### Q: What is command–query separation and how does it relate to CQRS?
CQS says a method either changes state or returns data, never both, so queries are safe to call, cache and retry. CQRS applies the same split at the architecture level, with separate models (often separate stores) for writes and reads.

## Interview soundbites

- "Low coupling and high cohesion are the goal; the named principles are just ways to get there."
- "Duplication is cheaper than the wrong abstraction. I extract on the third occurrence."
- "Composition over inheritance: hooks compose behaviour that class hierarchies couldn't."
- "Tell the order to cancel itself; don't let every caller set its status."
- "Fail fast on bugs and bad config, degrade gracefully on dependency failures."

## Further reading

- Andrew Hunt & David Thomas, *The Pragmatic Programmer*.
- Erich Gamma et al., *Design Patterns: Elements of Reusable Object-Oriented Software*: composition over inheritance.
- Sandi Metz, *Practical Object-Oriented Design* and "The Wrong Abstraction".
- John Ousterhout, *A Philosophy of Software Design*: deep modules and complexity.
- Related: [SOLID principles](/fundamentals/solid-principles), [Behavioral patterns](/fundamentals/behavioral-patterns).
