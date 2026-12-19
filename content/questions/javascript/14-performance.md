---
title: Performance
summary: Common bottlenecks, debounce and throttle, fast DOM updates, reflow and repaint, lazy loading, caching, measuring tools, network optimisation, garbage collection and SEO for single-page apps.
---

## What are common performance bottlenecks in JavaScript apps? {intermediate}

**In one line:** too much JavaScript to download and parse, long tasks blocking the main thread, excessive DOM work and layout, slow or too many network requests, and memory leaks.

| Bottleneck | Symptom | Fix |
|---|---|---|
| Large bundles | Slow first load, poor LCP | Code splitting, tree shaking, lighter libraries |
| Long tasks (over 50 ms) | Janky input, poor INP | Break work up, yield, Web Workers |
| Layout thrashing | Stutter while scrolling or animating | Batch reads, then writes |
| Huge DOM or long lists | Slow renders | Virtualise the list |
| Request waterfalls | Slow data | Parallel requests, prefetch, caching |
| Frequent events | Work on every keystroke or scroll | Debounce or throttle |
| Unoptimised images | Large downloads, layout shifts | Modern formats, sizes, lazy loading |
| Memory leaks | Page slows down over time | Remove listeners, clear timers, release references |

**Approach:** measure first (Lighthouse, the Performance panel, real-user Core Web Vitals), fix the largest cost, measure again.

## What are debouncing and throttling? {basic}

**In one line:** both limit how often a function runs during a burst of events; debounce waits until the events stop for a while and then runs once, throttle runs at most once per time window while events keep coming.

**Picture it:** debounce is a lift door that closes only when nobody has walked in for a few seconds; throttle is a tap that lets one drop through per second however hard you turn it.

```js
function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

function throttle(fn, interval) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= interval) {
      last = now;
      fn.apply(this, args);
    }
  };
}

searchInput.addEventListener('input', debounce((e) => search(e.target.value), 300));
window.addEventListener('scroll', throttle(updateProgressBar, 100));
```

| Use debounce for | Use throttle for |
|---|---|
| Search-as-you-type | Scroll and resize handlers |
| Auto-save after typing stops | Mouse-move tracking, drag |
| Validating a field | Infinite-scroll checks, rate-limiting clicks |

**Traps:**
- The simple throttle drops the final call; production versions (lodash) add a trailing call so the last state is not lost.
- In React, create the debounced function once (`useMemo` or `useRef`); a new one each render never fires correctly.
- For visual updates, `requestAnimationFrame` is a natural throttle tied to the screen's refresh rate.

## How can you optimise DOM manipulation? {advanced}

**In one line:** touch the DOM less and in batches: build off-screen, insert once, avoid alternating reads and writes, and render only what is visible.

- **Batch inserts** with a `DocumentFragment` or one `append(...nodes)` call.
- **Separate reads from writes:** read all measurements first, then apply all changes.
- **Change classes, not many inline styles:** one class change restyles in one pass.
- **Animate `transform` and `opacity`:** they can run on the compositor without layout or paint.
- **Virtualise long lists:** render only the rows on screen (react-window, TanStack Virtual).
- **Delegate events** instead of adding thousands of listeners.
- **Use `requestAnimationFrame`** for visual updates so they line up with the next frame.
- **Use CSS `content-visibility: auto`** to skip rendering off-screen sections.

## What are reflows and repaints, and how do you reduce them? {advanced}

**In one line:** a reflow (layout) recalculates the size and position of elements; a repaint redraws pixels without changing layout; reflows are more expensive and usually trigger a repaint too.

The rendering pipeline: **style → layout → paint → composite**. Changing `width` re-runs layout onwards; `color` re-runs paint onwards; `transform` and `opacity` can skip both and only composite.

**Forced synchronous layout:** reading a layout property (`offsetHeight`, `getBoundingClientRect`, `scrollTop`) after a style change forces the browser to do layout right now. Doing that in a loop is **layout thrashing**:

```js
// bad: read and write alternate, layout runs on every iteration
items.forEach((el) => { el.style.height = `${el.offsetWidth}px`; });

// good: read everything, then write everything
const widths = items.map((el) => el.offsetWidth);
items.forEach((el, i) => { el.style.height = `${widths[i]}px`; });
```

**Ways to reduce them:**
- Batch DOM reads and writes (libraries like fastdom help).
- Animate `transform` and `opacity`, not `top`, `left`, `width`.
- Use `will-change` sparingly for elements about to animate.
- Make changes on elements taken out of the flow, or hidden, then show them.
- Use CSS containment (`contain: layout`) to limit how far layout spreads.
- Set image dimensions to avoid layout shifts.

## What is lazy loading and how does it improve performance? {basic}

**In one line:** loading resources only when they are needed, such as images when they near the viewport or code when the user opens a feature, so the first load is smaller and faster.

```html
<img src="product.jpg" loading="lazy" width="400" height="300" alt="Pen">
<iframe src="https://maps…" loading="lazy"></iframe>
```

```js
const Chart = lazy(() => import('./Chart'));            // React: code split by component
button.onclick = async () => (await import('./editor.js')).open();

new IntersectionObserver((entries, obs) => {
  for (const e of entries) if (e.isIntersecting) { loadMore(); obs.unobserve(e.target); }
}).observe(sentinel);                                    // infinite scroll
```

**Benefits:** less data and JavaScript up front, faster largest contentful paint and time to interactive, and bandwidth saved for content never viewed.

**Traps:**
- Never lazy-load the main above-the-fold image (it delays LCP); give it `fetchpriority="high"` instead.
- Without width and height, lazy images cause layout shifts.

## What is caching and how does it improve performance? {basic}

**In one line:** keeping a copy of data or responses closer to where they are needed, so repeated requests skip the slow work of fetching or computing them again.

Layers in a web app:
- **HTTP cache:** `Cache-Control: max-age=31536000, immutable` for hashed static files; `no-cache` with `ETag` for HTML so it is revalidated.
- **CDN:** copies of assets near users.
- **Service worker:** offline and instant repeat loads.
- **In memory:** memoising function results (`useMemo`, a `Map`), and data-fetching caches like TanStack Query with stale-while-revalidate.
- **Browser storage:** IndexedDB or localStorage for data that survives reloads.

```js
const cache = new Map();
async function getUser(id) {
  if (!cache.has(id)) cache.set(id, fetch(`/api/users/${id}`).then((r) => r.json()));
  return cache.get(id);    // storing the promise also de-duplicates concurrent requests
}
```

**Traps:**
- The hard part is invalidation: decide how stale is acceptable, and bust caches with versioned file names.
- Unbounded in-memory caches become memory leaks; cap them (LRU) or use a `WeakMap`.

## What tools measure and analyse JavaScript performance? {advanced}

- **Chrome DevTools Performance panel:** flame charts of the main thread, long tasks, layout and paint, with CPU and network throttling.
- **Lighthouse:** lab audit with scores and concrete suggestions.
- **Core Web Vitals from real users:** LCP (loading), INP (responsiveness), CLS (visual stability), collected with the `web-vitals` library or seen in Search Console and the Chrome UX Report.
- **WebPageTest:** detailed waterfalls from real devices and locations.
- **Memory panel:** heap snapshots and allocation timelines for leaks.
- **Bundle analysers:** `rollup-plugin-visualizer`, `webpack-bundle-analyzer`, `source-map-explorer`.
- **React DevTools Profiler:** which components rendered, why, and how long.
- **In code:** `performance.now()`, `performance.mark` and `measure`, and `PerformanceObserver` for long tasks.

**Principle:** lab tools find problems; real-user data tells you whether they matter.

## How can you optimise network requests? {advanced}

**Fewer and smaller requests:**
- Compress with Brotli or gzip; minify; tree-shake; split code by route.
- Modern image formats (AVIF, WebP), responsive `srcset`, and correct sizes.
- Remove unused dependencies; check the bundle analyser.

**Sooner:**
- `<link rel="preload">` for critical fonts and images, `preconnect` for third-party origins, `prefetch` for the likely next page.
- A CDN, HTTP/2 or HTTP/3 multiplexing.
- Avoid waterfalls: start independent requests in parallel and fetch data on the server or at the route level, not deep in components.

**Not at all:**
- Long-lived caching of hashed assets; service worker caching.
- De-duplicate identical requests; debounce search; paginate and request only the fields needed.
- Cancel stale requests with `AbortController`.

## How does garbage collection work in JavaScript? {advanced}

**In one line:** the engine frees memory automatically by finding objects that can no longer be reached from the roots (globals, the current call stack, live closures) and reclaiming them, mainly with a mark-and-sweep algorithm.

**Picture it:** start from the front door (roots) and walk every corridor (references); any room you cannot reach is cleared out.

How engines like V8 do it:
- **Mark and sweep:** mark everything reachable from the roots, then free the rest. Unlike reference counting, it handles cycles (two objects pointing only at each other are still collected).
- **Generational:** most objects die young, so new objects go in a small young generation that is collected often and quickly (a scavenger); survivors move to the old generation, collected less often.
- **Incremental and concurrent:** marking is split into small pieces and done partly on background threads to avoid long pauses.

**Common leaks** (memory that stays reachable by mistake):
- Event listeners and intervals never removed.
- Detached DOM nodes still referenced from JavaScript.
- Global variables and unbounded caches.
- Closures holding large objects longer than needed.

Use `WeakMap`, `WeakRef` and `FinalizationRegistry` for data that should not keep objects alive.

## What is a single-page app, and how do you make one SEO-friendly? {intermediate}

**In one line:** an SPA loads one HTML shell and then renders and switches views with JavaScript, without full page loads; to make it SEO-friendly, serve real HTML content for each URL through server-side rendering or static generation, with proper URLs and metadata.

**Why SPAs struggle with SEO:** the first HTML is nearly empty; crawlers that do not run JavaScript, or defer it, see no content, and social previews need meta tags in the HTML.

**Fixes:**
- **Server-side rendering** (Next.js, Remix, Nuxt) or **static generation** for content pages; hydrate on the client.
- **Real URLs** with the History API (not `#/` hashes), each returning a 200 and its own content.
- **Per-page metadata:** `<title>`, meta description, canonical URL, Open Graph tags, structured data.
- **Sitemap and robots.txt**, links as real `<a href>` elements crawlers can follow.
- **Performance:** Core Web Vitals affect ranking.

**Trade-off:** SPAs give app-like navigation; SSR adds server cost and complexity. Pages that need search traffic (marketing, products, articles) should be server-rendered; logged-in dashboards rarely need SEO.
