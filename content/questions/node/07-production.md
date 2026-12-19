---
title: Testing, debugging and production
summary: Stubs in tests, debugging Node, logging at high traffic, configuration across environments, and designing a real-time chat application.
---

## What is a stub in Node.js testing? {basic}

**In one line:** a stub replaces a real function (a database call, an HTTP request, the clock) with a fake that returns a fixed answer, so a test runs fast, offline and the same way every time.

```js
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import * as users from './users.js';
import { greet } from './greet.js';

test('greets the user by name', async (t) => {
  t.mock.method(users, 'findById', async () => ({ id: 1, name: 'Riya' }));   // stub
  assert.equal(await greet(1), 'Hello, Riya');
});
```

| Double | Purpose |
|---|---|
| Stub | Return canned data so the code under test can run |
| Spy | Record calls (arguments, count) while maybe keeping the real behaviour |
| Mock | A stub with expectations about how it must be called |
| Fake | A light working version (in-memory database) |

**Tools:** `node:test`'s `mock`, Vitest or Jest (`vi.fn`, `vi.spyOn`), Sinon (`sinon.stub`), nock or MSW for HTTP, fake timers for time.

**Traps:**
- Stubbing your own internal modules couples tests to the implementation; stub the edges (network, database, time) and keep the rest real.
- Restore stubs after each test so they do not leak into others.
- Dependency injection (passing `db` or `clock` into a function) makes stubbing trivial without module patching.

## A Node.js service misbehaves: how do you find the cause? {intermediate}

- **Inspector:** `node --inspect src/server.js` (or `--inspect-brk` to pause on the first line), then attach Chrome DevTools via `chrome://inspect` or VS Code's debugger: breakpoints, stepping, watch expressions, call stacks.
- **`debugger;`** statements to break in code.
- **Logging:** structured logs with request ids; `console.trace` for where a call came from; `NODE_DEBUG=http,net` for core module internals; the `debug` package for library namespaces (`DEBUG=express:*`).
- **Warnings and errors:** `--trace-warnings`, `--trace-uncaught`, `--enable-source-maps` for TypeScript stack traces.
- **Performance:** `--cpu-prof` or `--prof` for CPU profiles, flame graphs (Clinic.js flame, 0x), `perf_hooks` for event loop delay.
- **Memory:** heap snapshots (`--inspect` and DevTools, `--heapsnapshot-signal`), comparing snapshots over time.
- **In production:** error tracking with source maps (Sentry), distributed tracing (OpenTelemetry), and reproducing with captured inputs locally.

## How do you implement logging in a high-traffic Node.js app? {advanced}

**In one line:** use a fast structured logger (pino) that writes JSON lines to stdout asynchronously, include request ids and context, choose levels carefully, and let the platform ship the logs to a central system.

```js
const pino = require('pino');
const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  redact: ['req.headers.authorization', 'password', '*.token'],   // never log secrets
});

app.use(require('pino-http')({ logger, genReqId: (req) => req.headers['x-request-id'] ?? crypto.randomUUID() }));

app.get('/orders/:id', async (req, res) => {
  req.log.info({ orderId: req.params.id }, 'fetching order');     // carries the request id
});
```

**Principles:**
- **Structured JSON,** not free text, so logs can be searched and aggregated (`{"level":30,"reqId":"…","orderId":7}`).
- **Do not block the event loop:** `console.log` to a slow destination is synchronous; pino is designed to be cheap and can move formatting to a worker thread.
- **Log to stdout** and let Docker, Kubernetes or an agent (Fluent Bit, Vector) ship logs to Elasticsearch, Loki, Datadog or CloudWatch; the app should not manage files and rotation.
- **Levels:** `error` and `warn` always; `info` for important business events; `debug` off in production. Sample noisy logs.
- **Correlation:** a request id (or trace id with OpenTelemetry) on every line, passed to downstream services.
- **Privacy:** redact tokens, passwords and personal data.
- **Logs are not metrics:** count and time things with metrics (Prometheus), and use logs for detail.

## How do you keep settings separate for development, staging and production? {advanced}

**In one line:** keep code the same everywhere and put anything that differs between environments in environment variables (the twelve-factor approach), validated at start-up into one typed config object, with secrets coming from a secret manager.

```js
// config.js: read once, validate, fail fast
const { z } = require('zod');
const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});
module.exports = Env.parse(process.env);   // crashes at boot with a clear message if something is missing
```

**Practices:**
- **Local development:** a `.env` file (git-ignored) loaded with `node --env-file=.env` (built in since Node 20.6) or dotenv; commit a `.env.example` with every key and no real values.
- **Deployed environments:** variables from the platform (Kubernetes ConfigMaps and Secrets, AWS Parameter Store or Secrets Manager, Vault, Doppler).
- **One config module:** the rest of the app imports typed values instead of reading `process.env` everywhere.
- **Separate what varies from what is fixed:** feature flags in a flag service, constants in code.
- **Never commit secrets;** rotate them and scan the repository for leaks.

## Sketch a real-time chat backend in Node.js {advanced}

**In one line:** clients hold WebSocket connections to stateless Node gateway servers; messages are written to a database and published through a pub/sub layer (Redis or Kafka) so whichever server holds the recipient's connection can deliver them; offline users get push notifications and fetch history over REST.

**Requirements to clarify:** one-to-one and group chats, delivery and read receipts, online presence, typing indicators, history and search, attachments, scale (concurrent connections, messages per second), and ordering guarantees.

```
client ⇄ WebSocket ⇄ gateway (Node + Socket.IO or ws) ─┬─ Redis pub/sub / Kafka (fan-out across gateways)
                                                        ├─ message service → database (Postgres or Cassandra)
                                                        ├─ presence (Redis keys with TTL)
                                                        └─ push service (FCM, APNs) for offline users
```

**Message flow:**
1. The sender emits `{ chatId, clientMsgId, text }` over its socket.
2. The gateway authenticates (token checked at connection time), validates, and the message service stores it with a server timestamp and sequence number per chat, de-duplicating by `clientMsgId` so retries are safe.
3. It acknowledges the sender (single tick) and publishes to the chat's channel.
4. Every gateway subscribed to that channel pushes the message to connected members (double tick on their acknowledgement); offline members get a push notification.
5. Reconnecting clients ask for messages after their last sequence number, so nothing is lost.

**Scaling and reliability:**
- **Many connections per server:** Node handles tens of thousands of idle sockets each; raise file-descriptor limits.
- **Sticky sessions or a pure WebSocket transport** at the load balancer; the Socket.IO Redis adapter for cross-server rooms.
- **Presence:** heartbeats update a Redis key with a TTL; publish only changes, and throttle typing indicators.
- **Storage:** partition messages by chat id; recent history cached; attachments in object storage with signed URLs.
- **Ordering:** per-chat sequence numbers, not client clocks.
- **Protection:** rate limits per user, message size limits, validation and escaping of content, and authorisation checks that the user belongs to the chat.
- **Operations:** graceful shutdown that tells clients to reconnect elsewhere, metrics on connections and delivery latency.
