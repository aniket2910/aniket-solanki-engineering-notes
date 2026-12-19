---
title: Web servers and security
summary: Middleware, JWT authentication, CORS, TCP vs HTTP, protecting against XSS and injection, and SSL/TLS.
---

## What is middleware? {basic}

**In one line:** middleware is a function in the request pipeline that receives the request and response, can read or change them, end the response, or call `next()` to pass control to the next function.

**Picture it:** airport security: the passenger (request) goes through check-in, ID check, bag scan and boarding in order; any station can stop them, and each can add a stamp the next one reads.

```js
const app = express();

app.use(express.json({ limit: '100kb' }));              // parse bodies
app.use((req, res, next) => {                           // logging
  const start = Date.now();
  res.on('finish', () => log(req.method, req.url, res.statusCode, Date.now() - start));
  next();
});

function requireAuth(req, res, next) {                  // auth on chosen routes
  if (!req.headers.authorization) return res.status(401).end();
  next();
}
app.get('/orders', requireAuth, listOrders);

app.use((err, req, res, next) => {                      // error middleware: four arguments, registered last
  res.status(err.status ?? 500).json({ error: err.expose ? err.message : 'Internal error' });
});
```

**Typical middleware:** body parsing, CORS, security headers (helmet), compression, logging, authentication, rate limiting, validation, error handling.

**Traps:**
- Order matters: a logger registered after the routes never sees them.
- Forgetting `next()` (or a response) leaves the request hanging until it times out.
- Calling `next()` after sending a response causes "headers already sent" errors.

## How would you build login with JWTs in a Node.js API? {intermediate}

**In one line:** after verifying the user's credentials, the server signs a short-lived JSON Web Token with the user's id and roles; the client sends it with each request, and middleware verifies the signature and expiry before trusting it.

```js
const jwt = require('jsonwebtoken');

app.post('/login', async (req, res) => {
  const user = await users.verify(req.body.email, req.body.password);   // bcrypt or argon2 compare
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '15m' });
  res.json({ token });
});

function auth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
```

**A JWT is three base64url parts:** header, payload (claims like `sub`, `exp`, `role`), and signature. It is **signed, not encrypted**: anyone can read the payload, so never put secrets in it.

**Good practice:**
- Short-lived access tokens (minutes) plus a refresh token in an `HttpOnly; Secure; SameSite` cookie, rotated on use and revocable on the server.
- Pin the algorithm when verifying (blocks `alg: none` and algorithm-confusion attacks); use RS256 or EdDSA when other services must verify without the secret.
- Validate `exp`, `iss` and `aud`.
- Store tokens in memory or `HttpOnly` cookies, not localStorage (XSS can read localStorage).

**Trade-off:** JWTs need no session lookup (stateless), but cannot be revoked before they expire without a denylist; server-side sessions are simpler when you have one backend.

## Why does the browser block a cross-origin call, and how does a Node.js API allow it? {intermediate}

**In one line:** CORS (Cross-Origin Resource Sharing) is how a server tells browsers which other origins may read its responses; by default the same-origin policy blocks a page on `app.com` from reading responses from `api.com`, and CORS headers relax that on purpose.

**How it works:**
- For simple requests the browser sends `Origin: https://app.com` and only lets the page read the response if it includes `Access-Control-Allow-Origin: https://app.com` (or `*`).
- For other requests (JSON bodies, custom headers, PUT and DELETE) it first sends a **preflight** `OPTIONS` request asking permission; the server answers with the allowed methods and headers.

```js
const cors = require('cors');
app.use(cors({
  origin: ['https://app.example.com'],     // an allow-list, not '*', when credentials are used
  credentials: true,                       // allow cookies; requires an explicit origin
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,                             // cache the preflight for 10 minutes
}));
```

**Traps:**
- CORS is enforced by **browsers only**; it does not protect your API from curl, scripts or other servers. It is not authentication.
- `Access-Control-Allow-Origin: *` cannot be combined with credentials.
- Reflecting any request's `Origin` back with credentials allowed effectively disables the protection.
- In development, a dev-server proxy avoids CORS entirely.

## What is the difference between TCP and HTTP in a Node context? {advanced}

**In one line:** TCP is the transport layer: a reliable, ordered stream of bytes between two machines with no idea what the bytes mean; HTTP is an application protocol on top of it that gives those bytes structure: requests, methods, URLs, headers, status codes and bodies.

```js
// TCP: raw bytes, you define the protocol (the net module)
const net = require('node:net');
net.createServer((socket) => {
  socket.on('data', (chunk) => socket.write(`echo: ${chunk}`));
}).listen(4000);

// HTTP: parsed requests and responses (the http module, itself built on net)
const http = require('node:http');
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ path: req.url }));
}).listen(3000);
```

| | TCP (`net`) | HTTP (`http`) |
|---|---|---|
| Layer | Transport (4) | Application (7) |
| Unit | Byte stream | Request and response messages |
| Message boundaries | None: you frame them yourself | Defined by the protocol |
| Use | Custom protocols, databases, Redis, game servers | Web APIs, websites |

**Notes:** HTTP/1.1 and HTTP/2 run over TCP; HTTP/3 runs over QUIC on UDP. WebSockets start as HTTP and then become a framed protocol on the same TCP connection.

## How do you secure a Node.js application against XSS and injection? {advanced}

**Injection (SQL, NoSQL, command):**
- **Parameterised queries** or an ORM; never build queries with string concatenation.

```js
await pool.query('SELECT * FROM users WHERE email = $1', [email]);
```

- **NoSQL:** reject objects where strings are expected (`{ "$ne": null }` as a password bypasses naive Mongo checks); validate with a schema, and turn on Mongoose's `sanitizeFilter` option.
- **Commands:** `execFile`/`spawn` with argument arrays, never `exec` with user input.
- **Paths:** resolve and check that user-supplied file paths stay inside the allowed folder (path traversal: `../../etc/passwd`).
- **Validate all input** at the boundary with a schema (zod, Joi, express-validator): types, lengths, formats, allow-lists.

**XSS:**
- Escape output: templating engines escape by default (`{{ }}` in Handlebars, `<%= %>` in EJS); avoid their raw modes with user data.
- Sanitise any user HTML with DOMPurify or sanitize-html.
- Set a strict Content Security Policy and other headers with `helmet`.
- Session cookies `HttpOnly; Secure; SameSite`.
- Return JSON with `Content-Type: application/json`, never reflect input into HTML.

**General:** keep dependencies patched (`npm audit`, Dependabot), rate-limit authentication endpoints, limit body sizes, never leak stack traces to clients, and run as a non-root user.

## Where should HTTPS end when you run Node.js? {advanced}

**In one line:** Node's `tls` and `https` modules use OpenSSL to encrypt connections: the server presents a certificate and private key, the client verifies the certificate chain, and they agree on session keys for encrypted traffic.

```js
const https = require('node:https');
const fs = require('node:fs');

https.createServer({
  key: fs.readFileSync('/etc/ssl/private/server.key'),
  cert: fs.readFileSync('/etc/ssl/certs/server.crt'),
  minVersion: 'TLSv1.2',
}, app).listen(443);
```

**The handshake, briefly:** client hello (supported versions and ciphers) → server sends its certificate → client checks it was signed by a trusted certificate authority and matches the host name → both derive shared session keys (ECDHE) → encrypted application data. TLS 1.3 does this in one round trip.

**In production:** TLS is usually terminated **before** Node, at a load balancer, reverse proxy (nginx, Caddy) or CDN, which handles certificate renewal (Let's Encrypt) and offloads crypto. Node then serves plain HTTP inside the private network, and must trust `X-Forwarded-Proto` correctly (`app.set('trust proxy', …)`).

**Traps:**
- Never set `NODE_TLS_REJECT_UNAUTHORIZED=0` or `rejectUnauthorized: false` to "fix" certificate errors; it turns off verification and allows man-in-the-middle attacks. Add the right CA with `ca` or `NODE_EXTRA_CA_CERTS` instead.
- Add HSTS so browsers always use HTTPS.
