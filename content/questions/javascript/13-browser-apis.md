---
title: Browser APIs and the network
summary: Storage, fetch and AJAX, XMLHttpRequest vs fetch, aborting requests, JSONP, workers, WebSockets and server-sent events, polyfills, Intl, form validation, history, iframes, redirects, query strings and PWAs.
---

## What is the difference between cookies, sessionStorage and localStorage? {basic}

| | Cookie | localStorage | sessionStorage |
|---|---|---|---|
| Size | About 4 KB each | About 5 MB per origin | About 5 MB per origin |
| Lifetime | Until `Expires`/`Max-Age`, or the session | Until cleared | Until the tab closes |
| Scope | Domain and path; shared across tabs | Origin, all tabs | Origin, one tab |
| Sent to the server | With every matching request | Never | Never |
| Readable from JS | Yes, unless `HttpOnly` | Yes | Yes |
| API | `document.cookie` string, `cookieStore` | `getItem`/`setItem` | Same |

**Pick:**
- **Cookies** for things the server must see on each request, above all session ids, set as `HttpOnly; Secure; SameSite=Lax` so scripts cannot read them.
- **localStorage** for non-sensitive preferences (theme, drafts).
- **sessionStorage** for per-tab state (a wizard's progress).
- **IndexedDB** for large or structured data and offline apps.

**Traps:**
- Never store tokens or secrets in localStorage: any XSS can read it.
- Storage is synchronous and stores strings only; `JSON.stringify` objects and expect it to throw when full or in some private modes.

## How do you make an HTTP request with the Fetch API? {basic}

Also asked: What are the different ways to make an API call in JavaScript?

```js
const res = await fetch('/api/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ item: 'pen', qty: 2 }),
  credentials: 'include',            // send cookies cross-origin (needs CORS support)
  signal: AbortSignal.timeout(8000), // give up after 8 seconds
});
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const order = await res.json();
```

Ways to call an API: `fetch` (built in, promise-based); `XMLHttpRequest` (older); libraries like axios or ky (interceptors, automatic JSON, retries); data-fetching layers like TanStack Query or SWR (caching, deduping, refetching); `navigator.sendBeacon` for analytics on page exit; WebSockets and `EventSource` for push.

**Traps:**
- `fetch` rejects only on network failure; a 404 or 500 still resolves, so check `res.ok`.
- Cookies are not sent cross-origin unless `credentials` is set and the server allows it.
- The body can be read only once (`res.json()` then `res.text()` fails); use `res.clone()` if needed.

## Explain AJAX, and its advantages and disadvantages {basic}

**In one line:** AJAX (Asynchronous JavaScript and XML) is the technique of fetching data from the server in the background and updating part of the page, without a full page reload. Despite the name, the data is almost always JSON now.

**History:** Microsoft added `XMLHttpRequest` for Outlook Web Access around 1999; Gmail (2004) and Google Maps (2005) made the approach famous, and the name was coined in 2005.

**How it works:** JavaScript sends a request (`fetch` or `XMLHttpRequest`), the page stays usable, and when the response arrives a callback updates the DOM.

**Advantages:**
- Smooth, app-like experience: no flash and no lost scroll position.
- Less data over the wire: only the data changes, not the whole page.
- The UI stays responsive while waiting.

**Disadvantages:**
- More client-side complexity: loading, error and race states.
- Back button and bookmarks break unless you manage the History API.
- Content loaded only by JavaScript can be harder for search engines to index.
- Does not work without JavaScript, and needs CORS for other origins.

## What are the differences between XMLHttpRequest and fetch()? {basic}

| | `XMLHttpRequest` | `fetch` |
|---|---|---|
| Style | Events and callbacks | Promises |
| HTTP errors | Check `status` | Resolves; check `res.ok` |
| Upload progress | Yes (`xhr.upload.onprogress`) | Not directly (streams in newer browsers) |
| Cancel | `xhr.abort()` | `AbortController` |
| Streaming the response | No | Yes (`res.body` is a stream) |
| Cookies | Sent same-origin; `withCredentials` for cross-origin | `credentials` option |
| Workers | Yes | Yes, and service workers |

**Pick:** `fetch` for new code; XHR (or a library built on it, like axios in the browser) when you need upload progress events simply.

## How do you abort a web request with AbortController? {intermediate}

```js
const controller = new AbortController();
fetch('/api/search?q=pen', { signal: controller.signal })
  .then((r) => r.json())
  .catch((err) => { if (err.name !== 'AbortError') throw err; });
controller.abort();                        // the fetch rejects with AbortError

fetch(url, { signal: AbortSignal.timeout(5000) });   // timeout in one line
const either = AbortSignal.any([userCancel.signal, AbortSignal.timeout(5000)]);
```

**Where it matters:** search-as-you-type (cancel the previous request so an old, slow response cannot overwrite a newer one), leaving a page or unmounting a component, and timeouts. One signal can cancel many operations, including `addEventListener` listeners.

**Traps:**
- Aborting stops the browser waiting; the server may still finish processing the request.

## How does JSONP work, and why is it not really AJAX? {intermediate}

**In one line:** JSONP loaded cross-origin data by adding a `<script>` tag whose URL names a callback; the server replied with JavaScript calling that function with the data. It predates CORS.

```js
window.handleUser = (data) => console.log(data);
const s = document.createElement('script');
s.src = 'https://api.other.com/user?callback=handleUser';
document.body.append(s);
// the server returns: handleUser({"name":"Riya"})
```

**Why it is not AJAX:** it does not use `XMLHttpRequest` or `fetch` at all. It relies on the fact that `<script>` tags may load from any origin.

**Why it is obsolete:** GET only, poor error handling, and it runs whatever the other server returns, so a compromised server can run any code on your page. CORS replaced it.

## What are workers used for? {advanced}

**In one line:** workers run JavaScript on background threads, so heavy computation does not freeze the page; they cannot touch the DOM and talk to the page by message passing.

```js
// main.js
const worker = new Worker(new URL('./parse.worker.js', import.meta.url), { type: 'module' });
worker.postMessage(hugeCsvText);
worker.onmessage = (e) => renderTable(e.data);

// parse.worker.js
self.onmessage = (e) => self.postMessage(parseCsv(e.data));
```

| Kind | Purpose |
|---|---|
| Dedicated worker | Heavy work for one page: parsing, image processing, crypto, search indexes |
| Shared worker | One worker shared by several tabs of the same origin |
| Service worker | A proxy between the page and the network: offline caching, push notifications, background sync |

**Traps:**
- Messages are copied (structured clone), which costs time for large data; transfer `ArrayBuffer`s instead of copying.
- Starting a worker has a cost; it pays off only for work that takes tens of milliseconds or more.

## What is the WebSocket API? {intermediate}

**In one line:** a WebSocket is a long-lived, two-way connection between browser and server over one TCP connection, so either side can send messages at any time with little overhead.

**Why it exists:** HTTP is request and response, so getting server updates meant polling. WebSockets start as an HTTP request with an `Upgrade` header and then switch protocols.

```js
const ws = new WebSocket('wss://chat.example.com/room/1');
ws.addEventListener('open', () => ws.send(JSON.stringify({ type: 'join' })));
ws.addEventListener('message', (e) => addMessage(JSON.parse(e.data)));
ws.addEventListener('close', () => scheduleReconnect());   // reconnect with backoff yourself
```

**Use for:** chat, multiplayer games, collaborative editing, live dashboards where both sides send often.

**Traps:**
- No automatic reconnection or message acknowledgement; libraries like Socket.IO add these.
- Scaling needs sticky connections or a pub/sub layer (Redis) between servers.

## How do server-sent events push updates to the browser? {advanced}

**In one line:** server-sent events (SSE) let the server push a stream of text events to the browser over a normal, long-lived HTTP response, using the built-in `EventSource`.

```js
const source = new EventSource('/api/stream');
source.addEventListener('price', (e) => updatePrice(JSON.parse(e.data)));
source.onerror = () => console.log('reconnecting…');   // reconnects automatically
```

The server sends `Content-Type: text/event-stream` and lines like `event: price\ndata: {...}\n\n`.

**SSE vs WebSockets:**

| | SSE | WebSocket |
|---|---|---|
| Direction | Server to client | Both ways |
| Protocol | Plain HTTP | Upgraded TCP |
| Reconnect and resume | Built in (`Last-Event-ID`) | Do it yourself |
| Data | Text | Text and binary |

**Use for:** notifications, live feeds, progress updates and streaming AI responses.

## What are polyfills for? {advanced}

**In one line:** a polyfill is code that adds a standard feature to environments that do not have it, so you can write modern code that still runs in older browsers.

```js
if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, 'at', {
    value(i) { const n = Math.trunc(i) || 0; return this[n < 0 ? this.length + n : n]; },
    writable: true, configurable: true,
  });
}
```

**Polyfill vs transpiler:** a polyfill adds missing APIs (`Promise`, `fetch`, `Array.prototype.flat`); a transpiler such as Babel rewrites new syntax (arrow functions, optional chaining) that cannot be added at run time. Projects usually combine `core-js` with a browserslist target.

**Traps:**
- A polyfill must follow the spec and only apply when the feature is missing; otherwise it is just a risky prototype change.
- Shipping polyfills that modern browsers do not need wastes bytes; target them by browser.

## How can a page react when JavaScript is turned off? {intermediate}

**In one line:** JavaScript cannot detect its own absence, so you design for it: show fallback content in `<noscript>`, or start with a "no JavaScript" state that a script removes.

```html
<html class="no-js">
<script>document.documentElement.classList.replace('no-js', 'js');</script>
<noscript><p>This app needs JavaScript. Here is a basic version…</p></noscript>
```

Then CSS like `.no-js .menu-toggle { display: none; }`. On the server, the only signal is the absence of requests that a script would have made.

## What is the Intl namespace for? {intermediate}

**In one line:** `Intl` formats and compares data according to a locale's rules: numbers, currencies, dates, relative times, lists, plurals and sorting order.

```js
new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(2500000);
// '₹25,00,000.00'
new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(new Date());   // '4 December 2026'
new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(-1, 'day');    // 'yesterday'
new Intl.ListFormat('en', { type: 'conjunction' }).format(['a', 'b', 'c']);   // 'a, b, and c'
new Intl.PluralRules('en').select(1);                                        // 'one'
['é', 'z', 'a'].sort(new Intl.Collator('fr').compare);
```

**Why it matters:** formatting by hand gets things wrong (Indian lakh grouping, date order, plural rules in other languages), and libraries for it are large. Create formatters once and reuse them; constructing them is relatively slow.

## How do you validate forms with the Constraint Validation API? {advanced}

**In one line:** HTML attributes (`required`, `type`, `min`, `pattern`) give built-in validation, and the API lets JavaScript check validity, read the reason and set custom messages.

```html
<form novalidate>
  <input name="email" type="email" required>
  <input name="age" type="number" min="18">
</form>
```

```js
form.addEventListener('submit', (e) => {
  if (!form.checkValidity()) {
    e.preventDefault();
    for (const el of form.elements) if (!el.validity.valid) showError(el, el.validationMessage);
  }
});

password2.addEventListener('input', () => {
  password2.setCustomValidity(password2.value === password1.value ? '' : 'Passwords do not match');
});
```

`el.validity` has flags such as `valueMissing`, `typeMismatch`, `patternMismatch`, `tooShort` and `rangeUnderflow`. CSS can style `:invalid` and `:user-invalid`.

**Traps:**
- `setCustomValidity` keeps the field invalid until you clear it with `''`.
- Client validation is for user experience only; always validate again on the server.

## How do you use the window.history API? {basic}

**In one line:** it lets a single-page app change the URL and add browser-history entries without reloading, and react when the user presses back or forward.

```js
history.pushState({ page: 2 }, '', '/products?page=2');   // new entry, no reload
history.replaceState({ page: 2 }, '', '/products?page=2'); // change the current entry
history.back(); history.forward(); history.go(-2);

window.addEventListener('popstate', (e) => render(location.pathname, e.state));
```

**Traps:**
- `pushState` does not fire `popstate`; render yourself after calling it.
- The server must return the app for every deep URL, or a refresh gives a 404 (the "history fallback").

## How do iframes on a page communicate? {intermediate}

**In one line:** with `window.postMessage`, which sends a message to another window, and a `message` listener on the receiving side; always check the origin.

```js
// parent
iframe.contentWindow.postMessage({ type: 'theme', value: 'dark' }, 'https://widget.example.com');

// inside the iframe
window.addEventListener('message', (e) => {
  if (e.origin !== 'https://app.example.com') return;   // ignore everyone else
  applyTheme(e.data.value);
});
window.parent.postMessage({ type: 'height', value: document.body.scrollHeight }, 'https://app.example.com');
```

Same-origin frames can also access each other directly (`iframe.contentWindow.document`), and `BroadcastChannel` reaches all same-origin windows and tabs.

**Traps:**
- Using `'*'` as the target origin can leak data to whatever page ends up in the frame; skipping the `origin` check lets any site send you commands.

## How do you send the user to another page from code? {basic}

```js
window.location.href = '/login';          // adds a history entry
window.location.assign('/login');         // same
window.location.replace('/login');        // replaces the entry: back does not return here
router.navigate('/login');                // inside an SPA, use the router instead
```

**Pick:** `replace` after login or logout, so the back button does not return to a page that no longer makes sense. For permanent redirects, prefer a server-side `301`/`308`, which search engines understand.

## How do you get query string values in JavaScript? {basic}

```js
// URL: /search?q=pen&tag=a&tag=b
const params = new URLSearchParams(window.location.search);
params.get('q');           // 'pen'
params.getAll('tag');      // ['a', 'b']
params.has('page');        // false

const url = new URL(window.location.href);
url.searchParams.set('page', '2');
history.replaceState(null, '', url);       // update the address bar
```

**Traps:**
- `get` returns strings or `null`; convert numbers yourself.
- Building query strings by concatenation skips encoding; `URLSearchParams` encodes for you.

## What turns a website into a Progressive Web App (PWA)? {intermediate}

**In one line:** web apps that use a service worker, a web app manifest and HTTPS to behave like installed apps: installable, fast on repeat visits, working offline, and able to receive push notifications.

The building blocks:
- **Manifest** (`manifest.webmanifest`): name, icons, colours, start URL, display mode; enables "install".
- **Service worker:** intercepts network requests so the app can serve from a cache (offline, instant loads), plus push and background sync.
- **HTTPS:** required for service workers.

Common caching strategies: cache first for static assets, network first for API data, and stale-while-revalidate for content that may lag a little.

**Trade-offs:** cheaper than separate native apps and installable without an app store, but with less device access than native apps, notably on iOS, and service worker caching bugs can leave users stuck on old versions.
