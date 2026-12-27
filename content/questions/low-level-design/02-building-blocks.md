---
title: Backend building blocks
summary: Small components that backend rounds ask for, with working code. Rate limiter, cache, event bus, logger, job queue, notifications and feature flags.
---

## Design a rate limiter {intermediate}

Also asked: Limit each user to N requests per minute.

**In one line:** give each user a bucket of tokens that refills at a steady speed. A request takes one token, and an empty bucket means "try later".

**Ask first:** limit for each user, IP address or API key? Are short bursts allowed? One server or many?

```ts
interface RateLimiter {
  allow(key: string): boolean;
}

class TokenBucketLimiter implements RateLimiter {
  private buckets = new Map<string, { tokens: number; at: number }>();

  constructor(private capacity: number, private perSecond: number, private now: () => number = () => Date.now()) {}

  allow(key: string): boolean {
    const time = this.now();
    const last = this.buckets.get(key) ?? { tokens: this.capacity, at: time };
    // Refill only when asked: no timer is needed for idle users.
    const refill = ((time - last.at) / 1000) * this.perSecond;
    const tokens = Math.min(this.capacity, last.tokens + refill);
    const allowed = tokens >= 1;
    this.buckets.set(key, { tokens: allowed ? tokens - 1 : tokens, at: time });
    return allowed;
  }
}
```

**Why this one:** it needs two numbers for each user and allows a short burst, which feels fair to real people.

| Algorithm | Good | Weak |
|---|---|---|
| Fixed window | One counter, very simple | Twice the limit can pass around the edge of a window |
| Sliding log | Exact | Stores a time for every request |
| Token bucket | Small, allows bursts | Two settings to choose |

**What breaks:**
- **Memory grows** with every new key. Remove buckets that have been full for a while.
- **Several servers** each keep their own count. Move the bucket to Redis and do the read and write in one Lua script, so two servers can't both take the last token.

**They will ask:** "Redis is down. What now?" For normal pages, let requests through and raise an alert. For login or payments, keep a small local limit instead.

## Design an LRU cache with expiry {intermediate}

Also asked: Design a cache with a maximum size and a time to live.

**In one line:** LRU means "least recently used". When the cache is full, remove the item nobody has touched for the longest time. Expiry also removes items that are too old to trust.

**Ask first:** what is the maximum size? Must an expired item disappear at once, or only never be returned?

```ts
class LruCache<K, V> {
  // A Map remembers the order of insertion, so the first key is the oldest.
  private items = new Map<K, { value: V; expiresAt: number }>();

  constructor(private capacity: number, private ttlMs = Infinity, private now: () => number = () => Date.now()) {}

  get(key: K): V | undefined {
    const item = this.items.get(key);
    if (!item) return undefined;
    this.items.delete(key);
    if (item.expiresAt <= this.now()) return undefined;
    this.items.set(key, item); // back in at the end: the most recent
    return item.value;
  }

  set(key: K, value: V): void {
    this.items.delete(key);
    if (this.items.size >= this.capacity) this.items.delete(this.items.keys().next().value as K);
    this.items.set(key, { value, expiresAt: this.now() + this.ttlMs });
  }

  get size() { return this.items.size; }
}
```

**Why a Map:** `get` and `set` take O(1) time on average. In a language without an ordered map, you use a hash map plus a doubly linked list. Say this, because some interviewers want to see the list.

**Choices to say aloud:**
- **Lazy expiry:** an old item is removed when someone asks for it. It is simple, but items nobody asks for stay until the size limit pushes them out.
- **Reading doesn't extend the expiry.** If it did, a popular but wrong value could live forever.

**They will ask:** "A popular key expires and 1,000 requests arrive together." All of them miss and hit the database. Keep the running promise in a map by key, so the first request does the work and the others wait for the same promise.

## Design an event bus {intermediate}

Also asked: Implement publish and subscribe inside one application.

**In one line:** publishers say what happened, subscribers react, and neither knows the other. This is the Observer pattern with event names.

**Ask first:** must publishing wait for the subscribers? What happens when one of them fails? Inside one process or between services?

```ts
type Handler<T> = (data: T) => void | Promise<void>;

class EventBus<Events extends Record<string, unknown>> {
  private handlers = new Map<keyof Events, Set<Handler<any>>>();

  constructor(private onError: (error: unknown, event: keyof Events) => void) {}

  /** Returns the function that unsubscribes, so nobody has to keep the handler. */
  on<E extends keyof Events>(event: E, handler: Handler<Events[E]>): () => void {
    const set = this.handlers.get(event) ?? new Set<Handler<any>>();
    this.handlers.set(event, set.add(handler));
    return () => { set.delete(handler); };
  }

  async publish<E extends keyof Events>(event: E, data: Events[E]): Promise<void> {
    // A copy, because a handler may unsubscribe while the event is being sent.
    const handlers = [...(this.handlers.get(event) ?? [])];
    await Promise.all(handlers.map(async (handler) => {
      try {
        await handler(data);
      } catch (error) {
        this.onError(error, event); // one bad subscriber must not stop the others
      }
    }));
  }
}
```

**Why the types:** `Events` connects each name to its data. A wrong name or a missing field is an error while you write the code.

**The cost:** the flow is harder to follow, because no line says "this calls that". Use events for side effects, such as sending an email after an order. Use a direct call when the next step must succeed.

**They will ask:** "The process stops after saving the order and before the email." The event is lost, because it was only in memory. Save the event in the same database transaction as the order, and let a worker send it. This is the outbox pattern.

## Design a logger {basic}

**In one line:** the logger decides whether a message is important enough and adds context. Separate outputs decide where it goes.

**Ask first:** which levels? Where do logs go? Is plain text enough, or do machines read them?

```ts
const LEVELS = ['debug', 'info', 'warn', 'error'] as const;
type LogLevel = (typeof LEVELS)[number];
type Fields = Record<string, unknown>;
interface Entry { level: LogLevel; message: string; at: string; fields: Fields }
interface Output { write(entry: Entry): void }

class Logger {
  constructor(private min: LogLevel, private outputs: Output[], private fields: Fields = {}, private now: () => Date = () => new Date()) {}

  /** Same settings, more context: one child for each request. */
  child(fields: Fields) {
    return new Logger(this.min, this.outputs, { ...this.fields, ...fields }, this.now);
  }

  log(level: LogLevel, message: string, fields: Fields = {}) {
    if (LEVELS.indexOf(level) < LEVELS.indexOf(this.min)) return;
    const entry = { level, message, at: this.now().toISOString(), fields: { ...this.fields, ...fields } };
    for (const output of this.outputs) output.write(entry);
  }
}

class JsonOutput implements Output {
  constructor(private print: (line: string) => void) {}
  write(entry: Entry) { this.print(JSON.stringify({ ...entry.fields, level: entry.level, at: entry.at, message: entry.message })); }
}
```

**Why this shape:** a new destination is a new `Output`, and `Logger` doesn't change (the open/closed principle). `child` puts the request id on every line without passing it to every call.

**Why not a Singleton:** a test can't replace it, and every module depends on it in secret. Create one logger at start-up and pass it in.

**They will ask:**
- **"Logging makes requests slow."** Put entries in a small buffer and write them in groups. The cost is that a crash can lose the last ones, so write errors at once.
- **"Someone logs a password."** Hide known field names in one place, before any output sees them.

## Design a job queue with retries {advanced}

Also asked: Run background tasks, at most K at a time, and retry the ones that fail.

**In one line:** a queue holds the work, a fixed number of workers take from it, a failed job waits longer before each new try, and a job that keeps failing goes to a separate list.

**Ask first:** does the order matter? How many tries? Can a job run twice without harm?

```ts
interface QueueOptions {
  limit: number;
  tries: number;
  waitMs: number;
  sleep?: (ms: number) => Promise<void>;
}

class JobQueue<T> {
  readonly dead: { job: T; error: unknown }[] = [];
  private waiting: T[] = [];
  private running = 0;
  private onIdle: (() => void)[] = [];

  constructor(private handle: (job: T) => Promise<void>, private options: QueueOptions) {}

  add(job: T) {
    this.waiting.push(job);
    this.fill();
  }

  /** Resolves when nothing is waiting or running: useful for tests and for a clean shutdown. */
  idle(): Promise<void> {
    return this.running || this.waiting.length ? new Promise((resolve) => this.onIdle.push(resolve)) : Promise.resolve();
  }

  private fill() {
    while (this.running < this.options.limit && this.waiting.length) {
      const job = this.waiting.shift()!;
      this.running++;
      void this.run(job).then(() => {
        this.running--;
        this.fill();
      });
    }
    if (!this.running) this.onIdle.splice(0).forEach((resolve) => resolve());
  }

  private async run(job: T) {
    const { tries, waitMs, sleep = (ms) => new Promise<void>((r) => setTimeout(r, ms)) } = this.options;
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.handle(job);
      } catch (error) {
        if (attempt >= tries) return void this.dead.push({ job, error });
        await sleep(waitMs * 2 ** (attempt - 1));
      }
    }
  }
}
```

**Choices to say aloud:**
- **The wait doubles each time** (exponential backoff), so a service that is down gets time to recover. Add a small random part, so that all jobs don't return together.
- **The dead list** (a dead-letter queue) keeps failed jobs for a person to look at. Without it, one bad job retries forever.
- **A waiting retry keeps its worker busy here.** That is simple. If many jobs fail together, put the job back with a "not before" time instead.

**What breaks:** a restart loses everything in memory. For real work, use a table or a broker such as SQS. Those deliver "at least once", so the handler must be idempotent: running a job twice has the same result as once. Save the job id with the result, and skip an id you have seen.

## Design a notification service {intermediate}

Also asked: Send email, SMS and push notifications with user preferences.

**In one line:** the caller says what happened, preferences decide which channels, and each channel hides one provider behind the same interface.

**Ask first:** which channels? Can users turn some off? Must a message never go out twice?

```ts
interface Channel {
  name: string;
  send(userId: string, text: string): Promise<void>;
}
interface Notice { id: string; userId: string; text: string; urgent?: boolean }
type Preferences = (userId: string) => Promise<string[]>;

class NotificationService {
  private sent = new Set<string>();

  constructor(private channels: Channel[], private preferences: Preferences) {}

  /** Returns the channels that failed, so the caller can try the same notice again. */
  async notify(notice: Notice): Promise<string[]> {
    const chosen = await this.preferences(notice.userId);
    const targets = this.channels.filter((c) => notice.urgent || chosen.includes(c.name));
    const results = await Promise.all(targets.map((c) => this.sendOnce(c, notice)));
    return targets.filter((_, i) => !results[i]).map((c) => c.name);
  }

  private async sendOnce(channel: Channel, notice: Notice): Promise<boolean> {
    const key = `${notice.id}:${channel.name}`;
    if (this.sent.has(key)) return true;
    this.sent.add(key); // before the await, so a second call can't send it too
    try {
      await channel.send(notice.userId, notice.text);
      return true;
    } catch {
      this.sent.delete(key);
      return false;
    }
  }
}
```

**Why this shape:** each channel is an Adapter around one provider. A new channel is one new class. A slow SMS provider doesn't stop the email.

**The honest limit:** you can't promise "exactly once". If the provider sends the message and the reply is lost, a retry sends it again. Give the provider the same key when it supports one, and accept a rare double message.

**What changes in production:** the web request only puts the notice on a queue. Workers do the sending, and `sent` becomes a table with a unique key on (notice, channel).

**They will ask:** "Marketing sends a million messages, and a password reset waits behind them." Use separate queues for urgent and bulk messages.

## Design a feature flag service {intermediate}

Also asked: Release a feature to 10% of users.

**In one line:** a flag is a set of rules checked in order. A percentage uses a hash of the user, so the same person always gets the same answer.

**Ask first:** only on and off, or percentages and chosen users too? How quickly must a change reach every server?

```ts
interface Flag { on: boolean; users?: string[]; percent?: number }

/** The same text always gives the same number from 0 to 99 (FNV-1a hash). */
function bucketOf(text: string): number {
  let hash = 0x811c9dc5;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return hash % 100;
}

class FeatureFlags {
  constructor(private flags: Record<string, Flag>) {}

  isOn(name: string, userId: string): boolean {
    const flag = this.flags[name];
    if (!flag?.on) return false;                    // unknown or switched off: the safe answer
    if (flag.users?.includes(userId)) return true;  // testers first
    if (flag.percent === undefined) return !flag.users;
    // The flag's name is part of the hash, so the same users are not always the first to get everything.
    return bucketOf(`${name}:${userId}`) < flag.percent;
  }
}
```

**Why a hash and not `Math.random()`:** with random, a user sees the feature on one page and loses it on the next. The hash also means that going from 10% to 20% keeps the first 10%.

**Production details:**
- Keep the flags in memory on each server and refresh them every few seconds. A flag check must never wait for the network.
- If the refresh fails, keep the last known flags.
- `on: false` is the emergency switch, so it wins over every other rule.

**The cost:** every flag is one more `if`, and old flags make code hard to read. Give each one an owner and a removal date.
