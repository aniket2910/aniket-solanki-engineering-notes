---
title: Hooks
summary: Why hooks exist, their rules, useEffect and its dependencies, useLayoutEffect, functional updates, useRef, useCallback, useMemo, useReducer, useId, custom hooks, and clean-up.
---

## What are hooks, and why were they introduced? {basic}

**In one line:** hooks are functions like `useState` and `useEffect` that let function components hold state, run side effects and use other React features, which before 2019 needed class components.

**Why they were introduced (React 16.8):**
- **Reusing stateful logic was awkward:** higher-order components and render props wrapped components in layers ("wrapper hell") just to share logic like subscriptions or form handling.
- **Related logic was split across lifecycle methods:** a subscription was set up in `componentDidMount`, updated in `componentDidUpdate` and removed in `componentWillUnmount`, mixed with unrelated code in each.
- **Classes were confusing:** `this` binding, boilerplate constructors, and they are harder for tools to optimise.

**Benefits:**
- Logic reuse through **custom hooks**, plain functions that compose.
- Related code lives together (one effect sets up and cleans up).
- Less code, no `this`, easier to test and type.
- They fit concurrent rendering, which relies on components being functions of props and state.

```jsx
function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}
```

## What are the rules of hooks? {intermediate}

**In one line:** call hooks only at the top level of a React function component or a custom hook, and always in the same order on every render: never inside conditions, loops, nested functions or after an early return.

```jsx
function Profile({ id }) {
  if (!id) return null;                 // wrong: the hooks below are skipped on some renders
  const [user, setUser] = useState(null);
}

function ProfileFixed({ id }) {
  const [user, setUser] = useState(null);   // hooks first
  if (!id) return null;                     // then conditions
}
```

**Why the rule exists:** React does not know hooks by name. It stores each component's hook state in a list and matches calls to entries **by call order**. If a hook is skipped on one render, every later hook reads the wrong slot.

**Picture it:** a coat check that hands back coats by queue position rather than ticket number: skip one person in the line and everyone gets the wrong coat.

**Also:**
- Only call hooks from React functions (components and custom hooks), not from regular functions or class components.
- Custom hooks must start with `use` so the linter can check them.
- `eslint-plugin-react-hooks` enforces both rules and checks dependency arrays.
- The `use` API (React 19) is the exception: it can be called conditionally.

## What does the dependency array of useEffect control? {intermediate}

**In one line:** it decides when the effect runs again: after every render if there is no array, only after the first render if it is empty, and otherwise after any render where a listed value changed (compared with `Object.is`).

```jsx
useEffect(() => { document.title = title; });             // after every render
useEffect(() => { connect(); return disconnect; }, []);    // on mount, clean up on unmount
useEffect(() => { fetchUser(id); }, [id]);                 // when id changes
```

**The rule:** list every reactive value (props, state, and values derived from them) that the effect uses. The array is not a "when to run" choice; it describes what the effect reads, so it never sees stale values.

**Traps:**
- **Missing dependencies:** the effect keeps using values from an old render (stale closure). Trust the lint rule.
- **Objects and functions created during render** are new every time, so the effect runs every render. Move them inside the effect, memoise them, or depend on primitive fields (`user.id`, not `user`).
- **Infinite loops:** an effect that sets state it depends on, with no condition.
- If you want to read a value without reacting to it, React 19.2's `useEffectEvent` (or a ref) handles that.

## What is the difference between useEffect and useLayoutEffect? {intermediate}

**In one line:** `useEffect` runs after the browser has painted, so it never blocks the screen; `useLayoutEffect` runs after the DOM is updated but before paint, so you can measure and adjust layout without a visible flicker, at the cost of blocking paint.

```
render → commit DOM → useLayoutEffect → browser paints → useEffect
```

```jsx
function Tooltip({ anchor }) {
  const ref = useRef(null);
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const { height } = ref.current.getBoundingClientRect();   // measure
    setTop(anchor.top - height);                              // re-render before the user sees it
  }, [anchor]);
  return <div ref={ref} style={{ top }}>…</div>;
}
```

**Pick:** `useEffect` for almost everything (data fetching, subscriptions, logging); `useLayoutEffect` only when you read layout and must change something before the paint (tooltips, scroll position, animations from measured sizes).

**Traps:**
- Heavy work in `useLayoutEffect` delays every frame.
- It does nothing on the server and warns in older versions; there, use `useEffect`.

## What is the callback form of setState for, and when should you use it? {intermediate}

**In one line:** passing a function, `setCount((c) => c + 1)`, makes React compute the new state from the latest queued state rather than the value captured in this render; use it whenever the next state depends on the previous one.

```jsx
// three clicks' worth in one handler
setCount(count + 1); setCount(count + 1); setCount(count + 1);   // +1: all read the same snapshot
setCount((c) => c + 1); setCount((c) => c + 1); setCount((c) => c + 1);   // +3

// stale closure in an interval
useEffect(() => {
  const id = setInterval(() => setSeconds((s) => s + 1), 1000);   // no dependency on seconds needed
  return () => clearInterval(id);
}, []);
```

**Why it exists:** each render's state is a snapshot; updates are queued and batched, so `count` in the handler does not change until the next render. The updater receives the up-to-date pending value.

In class components, the same applies: `this.setState((prev, props) => ({ count: prev.count + props.step }))`.

## What is useRef, and when should you use it? {intermediate}

**In one line:** `useRef` returns a mutable object `{ current }` that persists across renders; changing `current` does not trigger a re-render. Use it for DOM nodes and for values you need to remember but do not display.

```jsx
function Search() {
  const inputRef = useRef(null);                 // DOM access
  const timerRef = useRef(null);                 // an instance variable
  useEffect(() => inputRef.current.focus(), []);

  function onChange(e) {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(e.target.value), 300);
  }
  return <input ref={inputRef} onChange={onChange} />;
}
```

**Use for:** focusing or measuring elements, storing timer and interval ids, previous values, the latest callback for an event handler, flags like "has this run", and integrating non-React libraries (maps, charts).

**Picture it:** a sticky note on the component's desk: it stays between renders, and changing it does not call a meeting.

**Traps:**
- Do not read or write `ref.current` during render (except lazy initialisation); it makes rendering impure and is invisible to React.
- Changing a ref does not update the screen; if the value is displayed, it should be state.

## What is useCallback, and when should you use it? {intermediate}

**In one line:** `useCallback(fn, deps)` returns the same function object across renders until a dependency changes; it matters only when something compares that function by reference.

```jsx
const Row = memo(function Row({ item, onSelect }) { /* … */ });

function List({ items }) {
  const [selected, setSelected] = useState(null);
  const onSelect = useCallback((id) => setSelected(id), []);   // stable across renders
  return items.map((i) => <Row key={i.id} item={i} onSelect={onSelect} />);   // Row can skip re-rendering
}
```

**When it helps:**
- Passing callbacks to children wrapped in `React.memo`.
- A function used in another hook's dependency array (an effect that should not re-run every render).
- Callbacks returned from custom hooks, so their users can depend on them.

**When it is pointless:** callbacks passed to plain DOM elements or non-memoised children; the wrapper costs a little and saves nothing.

**Note:** `useCallback(fn, deps)` is equivalent to `useMemo(() => fn, deps)`. The React Compiler (stable since late 2025) inserts this memoisation automatically.

## What is useMemo, and when should you use it? {intermediate}

**In one line:** `useMemo(() => compute(a, b), [a, b])` caches the result of a calculation between renders and recomputes only when a dependency changes.

```jsx
const visible = useMemo(
  () => todos.filter((t) => matches(t, filter)).sort(byDate),   // expensive on 10,000 items
  [todos, filter],
);

const options = useMemo(() => ({ theme, locale }), [theme, locale]);   // stable object for a memo child or a dependency
```

**Use for:**
- Expensive calculations (sorting, filtering or transforming large data).
- Keeping an object or array reference stable for a `memo` child, a context value, or an effect dependency.

**Do not use for:** cheap calculations; the memo bookkeeping can cost more than the work.

**Traps:**
- It is a performance hint, not a guarantee: React may drop the cache (for example offscreen). Code must still be correct without it.
- Do not put side effects inside it.

## What is useReducer, and when should you use it? {intermediate}

**In one line:** `useReducer(reducer, initialState)` manages state through a pure function `(state, action) => newState`; you `dispatch` actions describing what happened, and the reducer decides how state changes.

```jsx
function cartReducer(state, action) {
  switch (action.type) {
    case 'add': return { ...state, items: [...state.items, action.item] };
    case 'remove': return { ...state, items: state.items.filter((i) => i.id !== action.id) };
    case 'clear': return { ...state, items: [] };
    default: throw new Error(`Unknown action ${action.type}`);
  }
}

const [cart, dispatch] = useReducer(cartReducer, { items: [] });
dispatch({ type: 'add', item });
```

**Pick it over useState when:**
- Several values change together (a form with loading, error and data).
- The next state depends on the previous one in non-trivial ways.
- Many event handlers update state; centralising the logic makes it easier to read and test.
- You want to pass one stable `dispatch` down instead of many callbacks (`dispatch` never changes).

**Bonus:** the reducer is a pure function, testable without React.

## What is useId, and when should you use it? {intermediate}

**In one line:** `useId` generates a unique, stable id per component instance that matches between server and client rendering, for linking elements through accessibility attributes.

```jsx
function Field({ label }) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={`${id}-hint`} />
      <p id={`${id}-hint`}>At least 8 characters</p>
    </>
  );
}
```

**Why it exists:** hard-coded ids clash when a component appears twice; random ids or counters differ between the server HTML and the client render, causing hydration mismatches.

**Traps:**
- Not for list keys (keys must come from your data) and not for CSS selectors (the ids contain colons).

## What are custom hooks, and when should you write one? {intermediate}

**In one line:** a custom hook is a function whose name starts with `use` and that calls other hooks; it extracts reusable stateful logic out of components. Each component that calls it gets its own independent state.

```jsx
function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function useFetch(url) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true }));
    fetch(url, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => error.name !== 'AbortError' && setState({ data: null, error, loading: false }));
    return () => ctrl.abort();
  }, [url]);
  return state;
}

function SearchPage() {
  const [q, setQ] = useState('');
  const term = useDebouncedValue(q);
  const { data } = useFetch(`/api/search?q=${encodeURIComponent(term)}`);
}
```

**When to write one:** the same combination of state and effects appears in several components (subscriptions, form fields, media queries, local storage), or a component's logic is big enough that naming it improves readability.

**Traps:**
- Custom hooks share logic, not state: two components using `useCart()` each get separate state unless the hook reads from context or a store.

## How does useEffect clean-up compare with componentWillUnmount? {intermediate}

**In one line:** `componentWillUnmount` runs once when the component is removed; an effect's clean-up runs before the effect re-runs (when dependencies change) and on unmount, so it undoes exactly what that version of the effect set up.

```jsx
useEffect(() => {
  const conn = chat.connect(roomId);
  return () => conn.disconnect();   // runs when roomId changes, before connecting to the new room, and on unmount
}, [roomId]);
```

In a class you would need `componentDidMount` to connect, `componentDidUpdate` to compare `roomId` and reconnect, and `componentWillUnmount` to disconnect, which is easy to get wrong.

**Strict Mode:** in development, React mounts, cleans up and re-mounts effects once to prove the clean-up is correct.

**Traps:**
- The clean-up sees the values from its own render, not the latest ones, which is what you want for unsubscribing the right thing.

## How do you subscribe to an external data source and clean up correctly? {intermediate}

**In one line:** subscribe in an effect and unsubscribe in its clean-up, or better, use `useSyncExternalStore`, which handles subscription, snapshots and concurrent-rendering consistency for you.

```jsx
// effect version
function usePrice(symbol) {
  const [price, setPrice] = useState(null);
  useEffect(() => {
    let active = true;
    const unsubscribe = feed.subscribe(symbol, (p) => { if (active) setPrice(p); });
    return () => { active = false; unsubscribe(); };
  }, [symbol]);
  return price;
}

// recommended for stores
function useWindowWidth() {
  return useSyncExternalStore(
    (onChange) => { window.addEventListener('resize', onChange); return () => window.removeEventListener('resize', onChange); },
    () => window.innerWidth,        // client snapshot
    () => 1024,                     // server snapshot
  );
}
```

**Why `useSyncExternalStore`:** with concurrent rendering, an effect-based subscription can show different values in different parts of the same render ("tearing"). This hook reads a consistent snapshot and is what Redux, Zustand and similar libraries use.

**Checklist:** clean up every subscription, timer and listener; ignore results that arrive after unmount or after the input changed; keep the subscribe function stable so it does not resubscribe on every render.
