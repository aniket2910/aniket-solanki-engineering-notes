---
title: Server rendering and routing
summary: Server-side rendering, static generation, hydration, render vs hydrate, server and client components, and client-side vs server-side routing.
---

## What is server-side rendering, and what are its benefits? {intermediate}

**In one line:** with SSR, the server runs your React components for each request and sends finished HTML, so the page shows content immediately; the JavaScript then loads and hydrates it to make it interactive.

**Why it exists:** a client-rendered SPA sends an almost empty HTML file; users see nothing until the JavaScript downloads, parses, runs and fetches data, and crawlers may see nothing at all.

**Benefits:**
- **Faster first content (FCP and LCP),** especially on slow phones and networks.
- **SEO and link previews:** crawlers and social cards get real content and meta tags.
- **Data close to the source:** fetch from the database or internal APIs on the server, no extra round trip from the browser.
- **Works before JavaScript loads** (partially, for links and forms).

**Costs:**
- Server work on every request, and a server to run (Node or edge).
- **Time to interactive** still depends on the JavaScript; a page can look ready but not respond until hydrated.
- Code must be safe in both environments (no `window` during render).
- More complex caching and deployment.

Modern React (React 18+) streams SSR with `renderToPipeableStream`, so Suspense boundaries can arrive progressively.

## What is static generation, and what are its benefits? {intermediate}

**In one line:** static site generation (SSG) renders pages to HTML at build time, so every request is served as a pre-built file from a CDN.

**Benefits:**
- **Fastest possible delivery:** no server rendering per request; a CDN serves files near the user.
- **Cheap and robust:** static hosting scales without servers to crash.
- **Great SEO,** like SSR.

**Limits:**
- Data is only as fresh as the last build.
- Build times grow with the number of pages.
- Personalised content needs client-side fetching on top.

**In between:** incremental static regeneration (Next.js) rebuilds a page in the background after a time or on demand, so pages stay static but fresh. Rule of thumb: SSG for content that is the same for everyone (blogs, docs, marketing, product pages), SSR for per-request or per-user pages, client rendering for highly interactive logged-in apps.

## What is hydration? {intermediate}

**In one line:** hydration is React taking over server-rendered HTML in the browser: it renders the same components again, matches their output to the existing DOM, and attaches event handlers and state, instead of creating the DOM from scratch.

**Picture it:** the server delivers a fully built, furnished house; hydration is connecting the electricity and plumbing so things actually work.

```jsx
import { hydrateRoot } from 'react-dom/client';
hydrateRoot(document.getElementById('root'), <App />);
```

**Hydration mismatch:** if the client's first render differs from the server HTML, React warns and may re-render that part on the client. Common causes:
- Dates and times (`new Date()`), random values, locale formatting differences.
- Browser-only checks during render (`typeof window !== 'undefined'`, `localStorage`).
- Invalid HTML nesting (a `div` inside a `p`) that the browser silently fixes.

Fix: render the same output on both sides, and move client-only values into an effect, or use `suppressHydrationWarning` for unavoidable cases like timestamps.

**Improvements:** selective hydration (React 18) hydrates Suspense boundaries independently and prioritises the part the user interacts with; Server Components avoid hydrating parts that need no interactivity.

## What is the difference between ReactDOM.render and ReactDOM.hydrate? {advanced}

**In one line:** `render` creates the DOM from nothing inside a container; `hydrate` assumes the container already holds server-rendered HTML for the same components and attaches React to it. Both were replaced in React 18 by `createRoot` and `hydrateRoot`.

```jsx
// React 17 and earlier
ReactDOM.render(<App />, container);       // client-only app
ReactDOM.hydrate(<App />, container);      // server-rendered app

// React 18+
createRoot(container).render(<App />);
hydrateRoot(container, <App />);
```

**Why it matters:** using `render` on server HTML throws that HTML away and rebuilds it (a flash and wasted work); using `hydrate` on an empty container warns about mismatches. The new root APIs also turn on concurrent features and automatic batching. In React 19, `ReactDOM.render` and `hydrate` are removed.

## What is the difference between server components and client components? {advanced}

Also asked: What is the difference between React server components and client components?

**In one line:** Server Components run only on the server (at build or request time), can read databases and files directly, and send their rendered result to the browser with none of their code; Client Components are the usual interactive components, shipped as JavaScript and hydrated, marked with `'use client'`.

| | Server Component | Client Component |
|---|---|---|
| Runs | On the server only | Server (for SSR) and browser |
| JavaScript sent to the browser | None | Its code and dependencies |
| Can use | `async/await`, database, file system, secrets | State, effects, event handlers, browser APIs |
| Cannot use | `useState`, `useEffect`, `onClick`, `window` | Server-only modules and secrets |
| Default in Next.js App Router | Yes | Opt in with `'use client'` |

```jsx
// ProductPage.jsx: a Server Component
export default async function ProductPage({ id }) {
  const product = await db.product.find(id);          // direct data access, no API route
  return (
    <>
      <h1>{product.name}</h1>
      <Markdown source={product.description} />        {/* heavy library stays on the server */}
      <AddToCart productId={id} />                      {/* interactive island */}
    </>
  );
}

// AddToCart.jsx
'use client';
export function AddToCart({ productId }) {
  const [pending, setPending] = useState(false);
  return <button disabled={pending} onClick={() => add(productId)}>Add to cart</button>;
}
```

**Benefits:** smaller bundles, no client-side waterfalls, secrets stay on the server, and data loading lives next to the component.

**Rules and traps:**
- Server Components can import and render Client Components; Client Components cannot import Server Components, but can receive them as `children` or props.
- Props passed from server to client must be serialisable (no functions, except Server Actions).
- RSC is not the same as SSR: SSR produces HTML; RSC produces a serialised component tree that can be streamed and merged into an existing page. Frameworks use both together.

## What is the difference between client-side and server-side routing? {intermediate}

**In one line:** with server-side routing, every navigation requests a new HTML page from the server and the browser reloads; with client-side routing, JavaScript intercepts navigation, updates the URL with the History API and renders the new view without a full reload.

| | Server-side | Client-side (React Router, TanStack Router) |
|---|---|---|
| Navigation | Full page load | Swap components in place |
| State between pages | Lost | Kept (layout, scroll, in-memory data) |
| First load | Light | Heavier (router and app code) |
| Later navigations | Slower | Fast, can prefetch |
| SEO | Natural | Needs SSR or pre-rendering |

```jsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/products/:id" element={<Product />} />
  </Routes>
</BrowserRouter>
<Link to="/products/7">Pen</Link>        {/* no reload */}
```

**Hybrid:** frameworks like Next.js and Remix render the first page on the server and route on the client afterwards, prefetching linked pages.

**Traps:**
- The server must return the app for every deep URL (history fallback), or refreshing `/products/7` gives a 404.
- Manage focus and announce page changes for screen-reader users, which full reloads did for free.
