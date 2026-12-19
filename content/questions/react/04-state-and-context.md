---
title: State, context and data flow
summary: Controlled vs uncontrolled components, the Context API, its pitfalls and how to make it fast, the Flux pattern, and optimistic updates.
---

## What is the difference between controlled and uncontrolled components? {intermediate}

**In one line:** a controlled input's value lives in React state and changes only through `onChange`; an uncontrolled input keeps its own value in the DOM, and you read it when needed through a ref or the form data.

```jsx
// controlled: React is the single source of truth
function Controlled() {
  const [email, setEmail] = useState('');
  return <input value={email} onChange={(e) => setEmail(e.target.value.trim())} />;
}

// uncontrolled: the DOM holds the value
function Uncontrolled() {
  const ref = useRef(null);
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(ref.current.value); }}>
      <input ref={ref} defaultValue="" name="email" />
    </form>
  );
}
```

| | Controlled | Uncontrolled |
|---|---|---|
| Value lives in | React state | The DOM |
| Initial value | `value` | `defaultValue` |
| Instant validation, formatting, dependent fields | Easy | Awkward |
| Re-renders per keystroke | Yes | No |
| File inputs | Not possible | Always uncontrolled |

**Pick:** controlled when the UI reacts to the value as it changes; uncontrolled for simple forms, large forms where re-rendering per keystroke hurts, and integrating non-React code. Form libraries like React Hook Form are mostly uncontrolled for speed; React 19 form actions read `FormData` from uncontrolled fields.

**Traps:**
- Switching from `value={undefined}` to a string flips an input from uncontrolled to controlled and triggers a warning; initialise with `''`.

## How does the Context API work, and when should you use it? {intermediate}

**In one line:** context lets a provider make a value available to every component below it, without passing it through each level as props; any component can read it with `useContext` (or `use`).

```jsx
const ThemeContext = createContext('light');

function App() {
  const [theme, setTheme] = useState('dark');
  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return (
    <ThemeContext.Provider value={value}>   {/* React 19: <ThemeContext value={value}> */}
      <Page />
    </ThemeContext.Provider>
  );
}

function ToggleButton() {
  const { theme, setTheme } = useContext(ThemeContext);
  return <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme}</button>;
}
```

**Why it exists:** passing the same props through many layers that do not use them ("prop drilling") clutters every component in between.

**Good fits:** values many components need that change rarely: theme, locale, the signed-in user, feature flags, and dependency injection (an API client).

**Not a full state manager:** it has no selectors, so it is a poor fit for large, frequently changing state; a store (Zustand, Redux, Jotai) or a server-cache library (TanStack Query) handles that better.

## What are the pitfalls of using context? {intermediate}

**In one line:** every component that reads a context re-renders when its value changes, so a large or unstable context value causes widespread re-renders; context also hides dependencies and makes components harder to reuse.

The common problems:
- **New value every render:** `value={{ user, setUser }}` creates a new object each time the provider re-renders, so all consumers re-render. Memoise it.
- **One big context:** putting unrelated state together means a change to one part re-renders readers of every part.
- **No selectors:** a component that only needs `user.name` still re-renders when anything in the value changes.
- **Hidden coupling:** components silently depend on a provider being above them; tests and stories must wrap them, and a missing provider gives the default value quietly.
- **Overuse:** reaching for context to avoid two levels of props, when composition (passing components as `children`) would avoid the drilling entirely.

```jsx
const Ctx = createContext(null);
function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');   // fail loudly
  return ctx;
}
```

## How do you optimise context to reduce re-renders? {advanced}

1. **Memoise the value:**

```jsx
const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
```

2. **Split contexts** by how often they change, and separate state from actions (actions are stable, so components that only dispatch never re-render):

```jsx
<CartStateContext.Provider value={cart}>
  <CartActionsContext.Provider value={actions}>   {/* actions memoised once */}
    {children}
  </CartActionsContext.Provider>
</CartStateContext.Provider>
```

3. **Keep providers low** in the tree, around only the part that needs them.
4. **Pass `children` through the provider component** so the provider's state changes do not re-render the children it was given (they are created by the parent).
5. **Memoise consumers' expensive subtrees** with `React.memo`, reading context in a thin wrapper and passing only the needed fields down.
6. **Use a store with selectors** for state that changes often (Zustand, Redux, Jotai, or `useSyncExternalStore`), so each component re-renders only when its slice changes.

## How does data move in the Flux pattern, and why did it catch on? {intermediate}

**In one line:** Flux is an application architecture with one-way data flow: views dispatch actions, a dispatcher sends them to stores, stores update their state, and views re-render from the stores.

```
View ──action──▶ Dispatcher ──▶ Store ──change──▶ View
```

**Why Facebook introduced it (2014):** with MVC and two-way bindings, models and views updated each other in cascades, and bugs like the stale unread-message count were hard to trace. Flux forces every change to go through one path, as an explicit action.

**Benefits:**
- **Predictable:** state changes only in stores, only in response to actions.
- **Traceable:** every change is an action you can log, replay or inspect.
- **Decoupled:** views do not know how state is updated.

**Today:** Redux simplified Flux to one store and pure reducer functions; `useReducer` brings the same idea into components. Redux Toolkit is the modern way to write Redux, and many apps now split state into server cache (TanStack Query) plus small client stores.

## How do you implement optimistic UI updates? {advanced}

**In one line:** update the UI immediately as if the server request succeeded, send the request in the background, and roll back (and tell the user) if it fails.

**Picture it:** a waiter crossing an item off your bill before the manager approves the discount, ready to write it back if the manager says no.

```jsx
// React 19: useOptimistic
function Likes({ post }) {
  const [optimisticLikes, addOptimistic] = useOptimistic(post.likes, (current, delta) => current + delta);
  async function like() {
    addOptimistic(1);                  // shows straight away
    await api.like(post.id);           // if this throws, the optimistic value is discarded
  }
  return <form action={like}><button>♥ {optimisticLikes}</button></form>;
}

// Manual version with rollback
async function toggleDone(todo) {
  const previous = todos;
  setTodos((ts) => ts.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t)));
  try {
    await api.update(todo.id, { done: !todo.done });
  } catch {
    setTodos(previous);
    toast('Could not save. Changes were undone.');
  }
}
```

TanStack Query supports this with `onMutate` (snapshot and update the cache), `onError` (roll back) and `onSettled` (refetch to sync).

**Good for:** likes, toggles, reordering, chat messages, anything that almost always succeeds. **Avoid for:** payments and irreversible actions.

**Traps:**
- Concurrent edits: roll back to a snapshot, but refetch afterwards so you do not overwrite newer server data.
- Show pending state subtly (dimmed, "sending…") so failures are understandable.
