---
title: Data fetching and Suspense
summary: Loading data asynchronously, the common pitfalls, what Suspense enables, and Suspense for data fetching compared with useEffect.
---

## What are your options for loading data in a React component? {intermediate}

**In one line:** in a plain React app, fetch inside an effect with loading and error state and a clean-up that cancels; in real projects, use a data library (TanStack Query, SWR) or a framework's loaders and server components, which handle caching, deduping and race conditions.

```jsx
// by hand: the minimum that is correct
function User({ id }) {
  const [state, setState] = useState({ status: 'loading' });
  useEffect(() => {
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    fetch(`/api/users/${id}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((user) => setState({ status: 'done', user }))
      .catch((error) => { if (error.name !== 'AbortError') setState({ status: 'error', error }); });
    return () => ctrl.abort();
  }, [id]);
  if (state.status === 'loading') return <Spinner />;
  if (state.status === 'error') return <ErrorMessage error={state.error} />;
  return <Profile user={state.user} />;
}

// with TanStack Query
function UserQuery({ id }) {
  const { data, isPending, error } = useQuery({ queryKey: ['user', id], queryFn: () => getUser(id) });
}
```

**Options and when to pick them:**
- **Effect + state:** learning, or a one-off request.
- **TanStack Query or SWR:** most client apps; caching, background refetching, retries, pagination, optimistic updates.
- **Router loaders (React Router, TanStack Router):** start fetching when navigation starts, not after the component renders.
- **Server Components (Next.js):** fetch on the server, send ready HTML, no client fetching code.

## What are common pitfalls when fetching data in React? {intermediate}

- **Race conditions:** typing "a" then "ab" fires two requests; if "a" returns last, the UI shows stale results. Abort the previous request or ignore results when the input has changed.
- **No clean-up:** setting state after unmount, or when the dependency changed; abort in the effect's clean-up.
- **Waterfalls:** a parent fetches, renders a child, which then starts its own fetch. Fetch in parallel, hoist fetching to the route, or prefetch.
- **Wrong dependencies:** missing ones show stale data; unstable objects or functions as dependencies refetch in a loop.
- **Missing states:** no loading, empty or error handling; `fetch` not rejecting on 404 or 500 (check `res.ok`).
- **Duplicate requests:** several components fetching the same data; use a shared cache.
- **No caching or refetching strategy:** stale data forever, or refetching on every mount.
- **Double requests in development:** Strict Mode runs effects twice; your clean-up should make that harmless.
- **Layout shifts:** content jumping when data arrives; reserve space with skeletons.

## What is Suspense, and what does it enable? {advanced}

**In one line:** `<Suspense fallback={…}>` shows a fallback while anything inside it is waiting (lazy code, data that is not ready), then reveals the content; it lets you declare loading states in the tree instead of handling them in every component.

```jsx
<Suspense fallback={<PageSkeleton />}>
  <Header />
  <Suspense fallback={<FeedSkeleton />}>     {/* nested: reveal in stages */}
    <Feed />
  </Suspense>
</Suspense>
```

**How it works:** a component that is not ready **suspends** by throwing a promise (internally; you use `lazy`, `use` or a Suspense-enabled library rather than throwing yourself). React shows the nearest boundary's fallback, and retries rendering when the promise settles.

**What it enables:**
- **Code splitting** with `React.lazy`.
- **Data fetching** with frameworks and libraries that integrate with it (`use(promise)`, Next.js, TanStack Query's `useSuspenseQuery`, Relay).
- **Streaming SSR:** the server sends HTML for ready parts first and streams the rest as each boundary resolves; **selective hydration** hydrates the parts the user interacts with first.
- **Coordinated loading:** one boundary for a group of components avoids a "popcorn" of spinners.
- **Transitions:** with `useTransition`, React keeps the old screen visible instead of flashing a fallback when navigating.

## How is Suspense for data fetching different from fetching in useEffect? {advanced}

**In one line:** with `useEffect`, the component renders first, then starts fetching, and handles loading itself ("fetch-on-render"); with Suspense, fetching can start before or during render, the component reads the data as if it were already there, and the boundary handles loading ("render-as-you-fetch").

```jsx
// effect: fetch after the first render, then render again
function Comments({ postId }) {
  const [comments, setComments] = useState(null);
  useEffect(() => { getComments(postId).then(setComments); }, [postId]);
  if (!comments) return <Spinner />;
  return <List items={comments} />;
}

// Suspense (React 19 `use`): the promise starts earlier, e.g. in a loader or a parent
function Comments({ commentsPromise }) {
  const comments = use(commentsPromise);      // suspends until ready
  return <List items={comments} />;
}
<Suspense fallback={<Spinner />}><Comments commentsPromise={getComments(id)} /></Suspense>
```

| | `useEffect` | Suspense |
|---|---|---|
| Starts fetching | After the component renders | Before or during render |
| Loading state | `if (loading)` in each component | The nearest boundary |
| Waterfalls | Common (nested components fetch in turn) | Avoidable (start everything at once) |
| Race conditions | Handled by you | Handled by React and the library |
| Server rendering | Client only | Streams from the server |

**Traps:**
- Creating the promise inside the component that reads it makes a new promise every render; promises must be cached (by a library or framework, or created by a parent).
