---
title: Security
summary: XSS, CSRF, SQL injection, sensitive data, Content Security Policy, security headers, clickjacking, input validation, finding vulnerabilities, authentication and the same-origin policy.
---

## What is cross-site scripting (XSS) and how do you prevent it? {intermediate}

**In one line:** XSS is when an attacker gets their script to run in your page, in your users' browsers, usually by getting untrusted input rendered as HTML; prevent it by never treating data as code: escape output, avoid raw HTML sinks, sanitise when HTML is required, and add a Content Security Policy.

**Picture it:** a noticeboard where anyone can pin a note; if the building reads notes aloud as instructions, someone pins "open all the doors".

**Kinds:**
- **Stored:** the payload is saved (a comment) and served to every visitor.
- **Reflected:** the payload is in a URL parameter and echoed back in the response.
- **DOM-based:** client-side code moves data from `location`, `postMessage` or storage into a dangerous sink.

```js
el.innerHTML = comment;                  // vulnerable: <img src=x onerror="steal(document.cookie)">
el.textContent = comment;                // safe
el.innerHTML = DOMPurify.sanitize(html); // when rich text is genuinely needed
```

**What an attacker gets:** anything the page can do: read data on screen, make requests as the user, read tokens in localStorage, change the page, log keystrokes.

**Prevention:**
- Frameworks escape by default (`{value}` in React); the danger is the escape hatches: `dangerouslySetInnerHTML`, `v-html`, `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, `setTimeout('string')`.
- Validate URLs before putting them in `href` or `src` (block `javascript:`).
- Escape for the right context: HTML, attribute, URL and JavaScript contexts differ.
- Content Security Policy as a second layer, and Trusted Types to lock down DOM sinks.
- `HttpOnly` cookies so scripts cannot read session cookies.

## What is CSRF and how do you mitigate it? {intermediate}

**In one line:** cross-site request forgery tricks a logged-in user's browser into sending a request your server trusts, because browsers attach cookies automatically, even when the request starts on another site.

**Picture it:** someone slips a pre-filled, signed cheque into your pile of paperwork; you sign everything in the pile, so it goes through.

```html
<!-- on evil.example -->
<form action="https://bank.example/transfer" method="POST">
  <input name="to" value="attacker"><input name="amount" value="50000">
</form>
<script>document.forms[0].submit();</script>
```

**Mitigations:**
- **`SameSite` cookies:** `Lax` (the default in modern browsers) stops cookies on cross-site POSTs; `Strict` stops them on all cross-site requests.
- **CSRF tokens:** a random token per session or form that the attacker's page cannot read, checked by the server (synchroniser token or double-submit cookie).
- **Check `Origin` or `Referer`** headers on state-changing requests.
- **No state changes on GET.**
- **Tokens in an `Authorization` header** instead of cookies are not sent automatically, which avoids CSRF (but are exposed to XSS if stored in JavaScript).
- Re-authentication for sensitive actions.

## How do you prevent SQL injection in JavaScript applications? {intermediate}

**In one line:** never build SQL by concatenating user input; use parameterised queries (or an ORM or query builder that uses them), so input is always sent as data and never parsed as SQL.

```js
// vulnerable: id = "1; DROP TABLE users" or "1 OR 1=1"
db.query(`SELECT * FROM users WHERE id = ${req.params.id}`);

// safe: the value travels separately from the SQL text
db.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
await sql`SELECT * FROM users WHERE id = ${id}`;     // tagged-template libraries parameterise for you
await prisma.user.findUnique({ where: { id } });
```

**Also:**
- Validate types and ranges (an id must be an integer).
- Identifiers such as column names or sort order cannot be parameterised; pick them from an allow-list.
- Give the database user only the permissions it needs.
- The same idea applies to NoSQL: reject objects where strings are expected (`{ "$gt": "" }` in MongoDB queries).

## What are best practices for handling sensitive data in JavaScript? {intermediate}

- **Assume the client is public:** anything shipped to the browser (bundle, environment variables prefixed for the client, API responses) can be read. Never put secrets or private API keys in frontend code.
- **Send only what is needed:** filter fields on the server; do not send full user records and hide fields in the UI.
- **HTTPS everywhere,** with HSTS.
- **Sessions in `HttpOnly; Secure; SameSite` cookies,** not localStorage.
- **Do not log secrets or personal data**, in the console or in error trackers; scrub them.
- **Hash passwords on the server** with bcrypt, scrypt or argon2; never store or log them in plain text.
- **Clear sensitive state** on logout; avoid autocomplete on sensitive fields where appropriate.
- **Use `crypto.getRandomValues` / `crypto.randomUUID`,** never `Math.random`, for anything security related.
- **Secrets on the server** in environment variables or a secret manager, never committed to git.

## What is a Content Security Policy (CSP) and how does it improve security? {intermediate}

**In one line:** CSP is a response header that tells the browser which sources of scripts, styles, images and connections are allowed, so injected or unexpected code is blocked even if an XSS bug exists.

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'nonce-r4nd0m';
  style-src 'self';
  img-src 'self' https://images.example.com data:;
  connect-src 'self' https://api.example.com;
  frame-ancestors 'none';
  object-src 'none';
  base-uri 'self'
```

**How it helps:**
- Inline scripts and `eval` are blocked unless explicitly allowed, which defeats most injected payloads.
- Nonces or hashes allow specific inline scripts the server intended.
- `connect-src` limits where stolen data could be sent.
- `frame-ancestors` prevents clickjacking.

**Rolling it out:** start with `Content-Security-Policy-Report-Only` and a report endpoint, fix violations, then enforce.

**Traps:**
- `'unsafe-inline'` and `'unsafe-eval'` remove most of the protection.
- Allowing a whole CDN domain can allow attacker-hosted scripts on that CDN.

## Which security headers should a site send, and what does each one stop? {intermediate}

| Header | Purpose |
|---|---|
| `Content-Security-Policy` | Allowed sources for scripts, styles and so on; limits XSS |
| `Strict-Transport-Security` | Forces HTTPS for future visits (HSTS) |
| `X-Content-Type-Options: nosniff` | Stops browsers guessing content types (which can turn uploads into scripts) |
| `X-Frame-Options: DENY` / CSP `frame-ancestors` | Prevents the page being framed (clickjacking) |
| `Referrer-Policy: strict-origin-when-cross-origin` | Limits what URL data leaks to other sites |
| `Permissions-Policy` | Turns off features like camera or geolocation for the page and its frames |
| `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` | Isolate the page from other origins (needed for `SharedArrayBuffer`) |
| `Set-Cookie: …; HttpOnly; Secure; SameSite=Lax` | Safer cookies |

In Node, the `helmet` middleware sets sensible defaults for most of these.

## How do you prevent clickjacking? {advanced}

**In one line:** clickjacking loads your site in an invisible iframe over a decoy page, so the user clicks your real buttons without knowing; prevent it by forbidding other sites from framing yours.

```
Content-Security-Policy: frame-ancestors 'self'      (modern)
X-Frame-Options: DENY                                (older browsers)
```

Extra protection for sensitive actions: confirmation steps and re-authentication. JavaScript "frame-busting" code is unreliable and was the old approach.

## What is input validation and why is it important for security? {intermediate}

**In one line:** checking that every input has the expected type, format, length and range before using it, and rejecting what does not fit; it shrinks the attack surface for injection and logic bugs.

- **Validate on the server,** always; client-side validation is only for user experience and is trivially bypassed.
- **Allow-lists over block-lists:** define what is valid (`^[a-z0-9_]{3,20}$`) rather than trying to list every bad pattern.
- **Schema validation** at the API boundary (zod, Joi, JSON Schema), so the rest of the code can trust the shape.
- **Limit sizes:** body size, string length, array length, file size and type.
- **Validation is not output encoding:** valid input can still be dangerous in another context, so still escape output and parameterise queries.

```js
const Signup = z.object({ email: z.string().email().max(254), age: z.number().int().min(18) });
const data = Signup.parse(req.body);   // throws on bad input
```

## What tools and techniques find security vulnerabilities in JavaScript code? {intermediate}

- **Dependency scanning:** `npm audit`, Dependabot or Renovate, Snyk, Socket (supply-chain risk).
- **Static analysis:** ESLint security plugins, Semgrep, CodeQL.
- **Dynamic testing:** OWASP ZAP or Burp Suite against a running app.
- **Secret scanning:** gitleaks, GitHub secret scanning.
- **Headers and config:** securityheaders.com, Mozilla Observatory, CSP evaluators.
- **Process:** code review with a security checklist (OWASP Top 10), threat modelling for new features, lockfiles and minimal dependencies, penetration tests for critical systems.

## How do you implement secure authentication and authorization? {advanced}

**In one line:** authentication proves who the user is, authorization decides what they may do; do both on the server, use proven libraries and protocols, and treat the client as untrusted.

**Authentication:**
- Hash passwords with argon2 or bcrypt; rate-limit and lock out brute-force attempts; support MFA or passkeys.
- Prefer an identity provider or OAuth 2.0 / OpenID Connect with PKCE over rolling your own.
- **Sessions:** a random session id in an `HttpOnly; Secure; SameSite` cookie, stored on the server, rotated at login, expired on logout.
- **JWTs:** short-lived access tokens, refresh tokens in `HttpOnly` cookies, verify the signature and algorithm on every request, avoid storing them in localStorage.

**Authorization:**
- Check permissions on the server for every request and every object (prevent "insecure direct object references": user A requesting `/orders/123` belonging to user B).
- Role-based or attribute-based access control, deny by default.
- Hiding a button in the UI is not authorization.

## What is the same-origin policy? {intermediate}

**In one line:** a browser rule that lets a page's scripts read responses and data only from the same origin (same scheme, host and port), so a malicious site cannot read your bank's pages using your logged-in cookies.

```
https://app.example.com:443
scheme   host            port     → all three must match
```

| From `https://app.example.com` | Same origin? |
|---|---|
| `https://app.example.com/api` | Yes |
| `http://app.example.com` | No (scheme) |
| `https://api.example.com` | No (host) |
| `https://app.example.com:8443` | No (port) |

**What it blocks and what it allows:** a page can still **send** many cross-origin requests (forms, images, scripts) but cannot **read** the responses. That is why CSRF exists, and why CORS exists: a server opts in to sharing responses with other origins through `Access-Control-Allow-Origin`.

Ways to communicate across origins on purpose: CORS, `postMessage`, and server-side proxies.
