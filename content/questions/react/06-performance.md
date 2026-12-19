---
title: Performance
summary: React.memo, memo vs useMemo, preventing unnecessary re-renders, code splitting, and optimising a large application.
---

## When does React.memo save work, and when does it not? {intermediate}

**In one line:** `React.memo(Component)` makes a component skip re-rendering when its parent re-renders with props that are shallowly equal to last time.

```jsx
const ProductCard = memo(function ProductCard({ product, onAdd }) {
  return <article>{product.name}<button onClick={() => onAdd(product.id)}>Add</button></article>;
});

function Catalog({ products }) {
  const [query, setQuery] = useState('');
  const onAdd = useCallback((id) => addToCart(id), []);   // stable, or memo is useless
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      {products.map((p) => <ProductCard key={p.id} product={p} onAdd={onAdd} />)}
    </>
  );
}
```

**Use when:** the component renders often with the same props (because a parent re-renders for unrelated reasons), and its render is expensive or its subtree is large (list rows, charts).

**Traps:**
- New objects, arrays or functions passed as props every render defeat it; stabilise them with `useMemo` and `useCallback`, or pass primitives.
- `children` passed as JSX is a new element every render, so memo rarely helps components that take `children`.
- It does not stop re-renders caused by the component's own state or context.
- A custom comparison (`memo(C, areEqual)`) that ignores a prop causes stale UI.
- With the React Compiler, most manual `memo` becomes unnecessary.

## What is the difference between React.memo and useMemo? {intermediate}

**In one line:** `React.memo` wraps a **component** to skip re-rendering it when props are unchanged; `useMemo` is a **hook** inside a component that caches a **value** between renders.

| | `React.memo` | `useMemo` |
|---|---|---|
| Is | A higher-order component | A hook |
| Caches | A component's rendered output | The result of a calculation |
| Decides by | Shallow comparison of props | The dependency array |
| Used | Around a component definition | Inside a component's body |

They often work together: `useMemo` (and `useCallback`) keep props stable so a `memo` child can actually skip rendering.

```jsx
const sorted = useMemo(() => [...rows].sort(byName), [rows]);   // value
return <Table rows={sorted} />;                                  // Table = memo(TableImpl)
```

## Components render too often: what do you check first? {advanced}

**First, measure:** React DevTools Profiler ("why did this render?") and highlighting updates. Many re-renders are cheap and fine.

**Structure the state well (biggest wins, no memoisation needed):**
- **Keep state local:** move state down into the component that uses it, so changes do not re-render siblings.
- **Lift content up:** pass expensive parts as `children` to a stateful wrapper; children created by the parent do not re-render when the wrapper's state changes.

```jsx
function ScrollTracker({ children }) {
  const [y, setY] = useState(0);
  useEffect(() => { const f = () => setY(scrollY); addEventListener('scroll', f); return () => removeEventListener('scroll', f); }, []);
  return <><Progress y={y} />{children}</>;   // children do not re-render on scroll
}
```

- **Do not store derived data in state;** compute it during render.
- **Split contexts** and memoise their values; use selector-based stores for frequently changing global state.

**Then memoise where measured:**
- `React.memo` on expensive components, with stable props through `useMemo` and `useCallback`.
- Stable keys in lists, and never define components inside other components.

**And reduce the work:**
- Virtualise long lists.
- `useTransition` or `useDeferredValue` so heavy updates do not block typing.
- Debounce input-driven updates.
- The React Compiler memoises components and values automatically.

## How do you load parts of a React app only when they are needed? {intermediate}

**In one line:** splitting the JavaScript bundle into chunks that load on demand, usually per route or per heavy feature, so the first load downloads only what the first screen needs.

```jsx
const Settings = lazy(() => import('./pages/Settings'));
const Chart = lazy(() => import('./Chart'));

function App() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Routes>
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Suspense>
  );
}
```

**How it works:** dynamic `import()` tells the bundler to put that module in a separate file; `React.lazy` turns the promise into a component, and `Suspense` shows a fallback while it loads.

**Where to split:** routes first, then heavy, rarely used parts (rich editors, charts, maps, admin panels, modals).

**Traps:**
- Splitting too finely creates request waterfalls; prefetch likely chunks on hover or idle.
- A failed chunk load (after a new deploy) needs an error boundary with a retry or reload.
- `lazy` needs a default export, or `.then((m) => ({ default: m.Named }))`.

## How would you optimise a large React application? {advanced}

**Measure first:** Lighthouse and real-user Core Web Vitals (LCP, INP, CLS), the React Profiler, the Performance panel and a bundle analyser. Fix the biggest problem first.

**Loading:**
- Code-split by route and heavy feature; prefetch likely next routes.
- Trim the bundle: analyse it, replace heavy libraries (`moment` → `date-fns` or `Intl`), import only what you use.
- Server-side rendering, static generation or React Server Components for content pages, so HTML arrives ready and less JavaScript ships.
- Optimise images (sizes, modern formats, lazy below the fold), fonts and caching.

**Data:**
- Use a server-state cache (TanStack Query, SWR, RSC) to dedupe and cache requests.
- Avoid waterfalls: fetch in parallel, at the route level.
- Paginate and virtualise large lists.

**Rendering:**
- Colocate state; split contexts; selector-based stores.
- Memoise expensive components and values where profiling shows the need, or adopt the React Compiler.
- `useTransition` and `useDeferredValue` to keep input responsive during heavy updates.
- Move heavy computation to Web Workers.

**Keep it fast:** performance budgets in CI (bundle size, Lighthouse), and monitoring in production.
