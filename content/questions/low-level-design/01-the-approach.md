---
title: How to run the round
summary: What low-level design is, how to spend the hour, how to find the classes, and how to talk about change, errors, tests and two requests at once.
---

## What is low-level design, and how is it different from high-level design? {basic}

Also asked: What is the difference between HLD and LLD?

**In one line:** high-level design (HLD) decides which services and databases exist and how they talk. Low-level design (LLD) opens one of those boxes and decides its classes, methods, tables and rules.

**Picture it:** HLD is the map of a city. LLD is the floor plan of one building.

| | High-level design | Low-level design |
|---|---|---|
| Question | Where does the data live and how does it scale? | Which object owns this rule? |
| Output | Boxes, arrows, numbers | Interfaces, classes, tables, working code |
| Typical failure | One database takes all the traffic | One class does everything |
| Trade-offs | Consistency, latency, cost | Simplicity, change, testing |

**What the interviewer checks:** can you turn an unclear request into a small set of parts with clear jobs, and then change one part without breaking the others?

**In a mixed round:** ask which level they want. "Shall I start with the services and the data flow, or go straight into the classes for one part?"

## How do you spend 45 minutes in a low-level design round? {basic}

**In one line:** agree on a small scope, name the parts, write the main flow in code, then test it against a change.

1. **Requirements (5 minutes).** Say the three or four actions the system must support. Ask about limits, and say what you leave out.
2. **Parts (5 minutes).** List the things and their jobs. One line for each.
3. **Interfaces (5 minutes).** Write the public methods before any body. This is the contract, and it is cheap to change now.
4. **Main flow (15 minutes).** Code the most important action from start to end. Leave small helpers as names.
5. **Hard part (10 minutes).** Two requests at once, a failure in the middle, or a limit.
6. **Change (5 minutes).** They ask for something new. Show where it goes.

**Say this at the start:** "I will support booking, cancelling and listing. I will leave payments behind an interface. Is that the right scope?"

**Trap:** starting with a design pattern. Start with the actions. A pattern is an answer, and you don't know the question yet.

## How do you find the classes in a problem? {basic}

**In one line:** write the actions as short sentences. The nouns are possible classes, the verbs are possible methods, and most of the nouns should be thrown away.

**Example:** "A driver parks a car in a spot and gets a ticket. At the exit the driver pays the fee."

- **Keep a noun** when it has its own data and rules, or its own life: `Spot`, `Ticket`.
- **Make it a plain value** when it only describes something: vehicle size, amount, licence number.
- **Drop it** when the system never makes a decision about it: the driver.
- **Look for the hidden noun.** "Pays the fee" hides a `Pricing` rule that will change more often than anything else.

**A quick test for each class:** finish the sentence "This class knows … and decides …". If you need the word "and" three times, split it. If it decides nothing, it is probably just a type.

**Trap:** a class called `Manager` or `Helper`. The name says nothing about the job, so every new rule ends up there.

## How do you decide which class owns a behaviour? {intermediate}

**In one line:** put the behaviour next to the data it needs, so that the rule can't be skipped.

```ts
// Anyone can break the rule, because the rule lives outside the data.
class LooseAccount { balance = 0; }

// The only way to change the balance goes through the rule.
class Account {
  private balance = 0;

  deposit(amount: number) {
    if (amount <= 0) throw new Error('Amount must be positive');
    this.balance += amount;
  }

  withdraw(amount: number) {
    if (amount <= 0) throw new Error('Amount must be positive');
    if (amount > this.balance) throw new Error('Not enough money');
    this.balance -= amount;
  }

  get current() { return this.balance; }
}
```

**When the rule needs two objects,** such as a transfer between accounts, give it to a third one that coordinates: a `TransferService`. Neither account should know about the other.

**A simple split that works for most problems:**
- **Entities** hold data and protect their own rules.
- **Services** run one action across several entities.
- **Interfaces** stand in front of anything outside: storage, payments, email, the clock.

**Say this:** "The spot decides if a vehicle fits, because only the spot knows its size. The lot only asks."

## When should you use a design pattern in the round, and when not? {intermediate}

**In one line:** use a pattern when you can name the change it protects you from. If you can't name the change, write the simple code.

| What will change | Pattern | Example |
|---|---|---|
| The rule or formula | Strategy | Pricing, discounts, splitting a bill |
| What is allowed now | State | Order, vending machine |
| Who wants to know | Observer | Live results, notifications |
| Which outside service | Adapter | Payment or email providers |
| Extra steps around a call | Decorator | Caching, logging, retries |
| How an object is made | Factory | A channel chosen from settings |

**In TypeScript a pattern is often small.** A strategy can be one function type. You don't need a class for each formula.

```ts
type Pricing = (minutes: number) => number;

const hourly = (rate: number): Pricing => (minutes) => Math.ceil(minutes / 60) * rate;
const flat = (price: number): Pricing => () => price;
```

**Say this:** "Pricing will change, so I pass it in. The number of floors will not change shape, so I keep that simple."

**Trap:** a Singleton for shared state. It hides a dependency and makes tests affect each other. Create one object at start-up and pass it in instead.

## How do you talk about trade-offs in low-level design? {intermediate}

**In one line:** for each important choice, say what you picked, what you rejected, why, and what would change your mind.

**A sentence to reuse:** "I chose A over B, because here X matters more than Y. If Z happens, I would move to B."

**Choices worth saying aloud:**
- **Compute or store.** Computing a total from its lines is always correct. Storing it is faster to read but can become wrong. Start with computing.
- **Throw or return a result.** Throw when the caller made a mistake. Return a result when "no" is a normal answer, such as a full car park.
- **One class or many.** One class with a `type` field is easier when the types differ only in data. Separate classes are better when they behave differently.
- **In memory or in a database.** In memory is fine for the round. Say what breaks with two servers.

**Example:** "I keep the seats of a show in one map instead of a class for each seat. A seat has no behaviour of its own yet. If seats get their own prices and rules, I would make it a class."

**Trap:** a list of advantages with no decision. The interviewer wants to see you choose.

## What happens when two requests come at the same time? {advanced}

Also asked: How do you handle concurrency in a Node.js design?

**In one line:** the danger is "check, then act". If something else can run between the check and the act, both requests can pass the check.

**In one Node.js process,** JavaScript runs one piece at a time, so code without `await` can't be interrupted. The gap opens at every `await`.

```ts
class Seats {
  private owner = new Map<string, string>();

  // Wrong: two callers can both pass the check while the payment is waiting.
  async bookUnsafe(seat: string, user: string, pay: () => Promise<void>) {
    if (this.owner.has(seat)) return false;
    await pay();
    this.owner.set(seat, user);
    return true;
  }

  // Right: take the seat first, with no await in between, and give it back on failure.
  async book(seat: string, user: string, pay: () => Promise<void>) {
    if (this.owner.has(seat)) return false;
    this.owner.set(seat, user);
    try {
      await pay();
      return true;
    } catch (error) {
      this.owner.delete(seat);
      throw error;
    }
  }

  ownerOf(seat: string) { return this.owner.get(seat); }
}
```

**With two servers,** memory is no longer shared, so the database must decide:
- **A unique constraint** on (show, seat). The second insert fails. This is the simplest and strongest choice.
- **A conditional update:** `UPDATE … SET status = 'held' WHERE id = $1 AND status = 'free'`, then check that one row changed.
- **A version number (optimistic lock)** when people edit the same record and clashes are rare.
- **`SELECT … FOR UPDATE` (pessimistic lock)** when clashes are common and the work is short.

**Trap:** answering "I will use a lock" and stopping. Say where the lock lives, how long it is held, and what happens if its owner crashes.

## How should your design handle errors? {intermediate}

**In one line:** separate "the answer is no" from "something broke". The caller can do something about the first. The second goes to logs and a retry.

```ts
type BookingResult =
  | { ok: true; bookingId: string }
  | { ok: false; reason: 'taken' | 'closed' };

function messageFor(result: BookingResult): string {
  if (result.ok) return `Booked: ${result.bookingId}`;
  const messages = { taken: 'Someone took this seat first.', closed: 'Booking has closed.' };
  return messages[result.reason];
}
```

**Why a result type:** the normal "no" answers are visible in the signature, and TypeScript makes the caller deal with them. An exception is invisible until it happens.

**Three rules:**
1. **Check input at the edge,** and trust it inside.
2. **Leave nothing half done.** Change the state after the risky step, or undo it when the step fails.
3. **Don't hide errors.** An empty `catch` turns a small bug into a strange one.

**Ask yourself for each step:** "If the process stops exactly here, what is left behind?" If the answer is a held seat, the hold needs an expiry time.

## How do you make a design easy to test? {intermediate}

**In one line:** pass in everything you can't control: the clock, random values, storage and the network.

```ts
class Coupon {
  constructor(private endsAt: number, private now: () => number = () => Date.now()) {}
  get isValid() { return this.now() < this.endsAt; }
}

// The test moves the clock itself, so there is no waiting.
let time = 0;
const coupon = new Coupon(1000, () => time);
const before = coupon.isValid;  // true
time = 1000;
const after = coupon.isValid;   // false
```

**Why it matters in the round:** when the clock is an input, you can prove an expiry rule in three lines. It also shows dependency injection (giving an object what it needs from outside) without naming a framework.

**Which tests to mention:**
- The main action works.
- The limit itself: the last free spot, exactly at the expiry time.
- The "no" answers.
- The failure in the middle: payment fails, so the seat is free again.

**Trap:** an interface for every class "for testing". You need one only where the real thing is slow, random or outside your code.

## The interviewer changes a requirement. How do you answer? {advanced}

**In one line:** say what stays the same, show the one place that changes, and be honest if the design doesn't fit.

1. **Repeat the change** in your own words, with one example.
2. **Name what doesn't change.** "The ticket and the spots stay the same."
3. **Point to the place.** "Weekend prices are a new pricing function."
4. **Say the cost.** "This needs the entry time, which the function doesn't get today. So I would widen its input."

**Common changes to prepare for:**

| They say | They want to see |
|---|---|
| "Add another type" | A new implementation, not a longer `if` |
| "Two people do it at once" | An atomic step or a constraint |
| "Let them undo it" | History or commands, not deleted data |
| "Now there are ten servers" | State moves out of memory |
| "Show who changed it" | An event for each change |

**When it doesn't fit:** say so. "My design assumed one owner for each document. Sharing breaks that, so I would move permissions into their own table." This is a strong answer, not a failure.

**Trap:** preparing for every change at the start. Build for the change that is likely, and keep the rest simple.

## How do you turn the classes into database tables? {intermediate}

**In one line:** things with their own identity become tables, lists become rows that point back, and every rule that must never break becomes a constraint.

- **Entity → table** with a primary key.
- **One-to-many → foreign key** on the "many" side.
- **Many-to-many → a table in the middle,** which often has its own data, such as a role and a joining date.
- **Value object → columns,** such as an amount and its currency.
- **Strategy or type → a `type` column** plus its settings. The code picks the behaviour from it.

```sql
CREATE TABLE bookings (
  id         uuid PRIMARY KEY,
  show_id    uuid NOT NULL REFERENCES shows(id),
  seat       text NOT NULL,
  user_id    uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (show_id, seat)
);
CREATE INDEX bookings_by_user ON bookings (user_id, created_at DESC);
```

**Say the reason for each index:** "The unique constraint already gives me an index for the seat map. I add one for the user's booking history."

**Trap:** checking a rule only in code. Two servers can both pass the check. The constraint is the last guard, and the code turns its error into a clear message.
