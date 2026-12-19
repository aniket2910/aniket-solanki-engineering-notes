---
title: Component patterns
summary: Higher-order components, render props, presentational and container components, forwardRef, portals, error boundaries, and React's event system.
---

## How does a higher-order component (HOC) share logic? {intermediate}

**In one line:** a higher-order component (HOC) is a function that takes a component and returns a new component that wraps it with extra props or behaviour.

```jsx
function withAuth(Component) {
  return function WithAuth(props) {
    const user = useUser();
    if (!user) return <Navigate to="/login" />;
    return <Component {...props} user={user} />;
  };
}

export default withAuth(Dashboard);
```

**Why they existed:** before hooks, HOCs were the main way to reuse logic across class components (Redux's `connect`, React Router's `withRouter`).

**Downsides:**
- **Wrapper hell:** several HOCs nest many layers in DevTools.
- **Prop collisions:** two HOCs may inject the same prop name.
- **Indirection:** it is unclear where a prop comes from.
- Static methods and refs need extra forwarding.

**Today:** custom hooks replace most HOCs. HOCs still fit cross-cutting wrappers that change what is rendered, like `React.memo`, auth gates and error-boundary wrappers.

## What are render props, and how do they differ from HOCs? {intermediate}

**In one line:** a render prop is a function prop that a component calls to decide what to render, passing its internal state to the caller; HOCs wrap a component from outside, render props let the caller render inside.

```jsx
function MouseTracker({ children }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  return <div onMouseMove={(e) => setPos({ x: e.clientX, y: e.clientY })}>{children(pos)}</div>;
}

<MouseTracker>{({ x, y }) => <p>{x}, {y}</p>}</MouseTracker>
```

| | HOC | Render prop |
|---|---|---|
| Composition | At definition: `withX(Component)` | At render: inside JSX |
| Where data comes from | Hidden injected props | Explicit function arguments |
| Naming collisions | Possible | None |
| Downside | Wrapper nesting | Nested callbacks ("callback pyramid") |

**Today:** both are mostly replaced by custom hooks for sharing logic. Render props remain useful when a component must control what is rendered in specific slots (virtualised lists' `renderItem`, headless UI libraries).

## What is the presentational vs container component pattern? {intermediate}

**In one line:** presentational components only render what they are given through props and raise events; container components fetch data, hold state and pass it to presentational ones.

```jsx
// presentational: pure, easy to test and to show in Storybook
function UserList({ users, onSelect }) {
  return <ul>{users.map((u) => <li key={u.id} onClick={() => onSelect(u.id)}>{u.name}</li>)}</ul>;
}

// container: knows where data comes from
function UserListContainer() {
  const { data = [] } = useQuery({ queryKey: ['users'], queryFn: fetchUsers });
  const navigate = useNavigate();
  return <UserList users={data} onSelect={(id) => navigate(`/users/${id}`)} />;
}
```

**Why it was popular:** separating "how it looks" from "how it works" made UI reusable and testable.

**Today:** hooks let a component get data without a container wrapper, and Dan Abramov (who popularised the pattern) later said not to split this way dogmatically. The idea survives as separating logic into hooks and keeping leaf components presentational.

## What is forwardRef() used for? {advanced}

**In one line:** `forwardRef` let a function component receive a `ref` from its parent and attach it to an inner DOM element; since React 19, `ref` is a normal prop for function components and `forwardRef` is no longer needed.

```jsx
// React 18 and earlier
const TextInput = forwardRef(function TextInput(props, ref) {
  return <input ref={ref} {...props} />;
});

// React 19
function TextInput({ ref, ...props }) {
  return <input ref={ref} {...props} />;
}

function Form() {
  const ref = useRef(null);
  return <><TextInput ref={ref} /><button onClick={() => ref.current.focus()}>Focus</button></>;
}
```

**Why it was needed:** `ref`, like `key`, was handled specially by React and not passed in props, so reusable inputs and buttons in design systems could not expose their DOM node.

**Related:** `useImperativeHandle(ref, () => ({ focus, clear }))` exposes a limited API instead of the whole DOM node.

## What are portals, and when would you use them? {advanced}

**In one line:** `createPortal(children, domNode)` renders children into a different place in the DOM (usually `document.body`) while keeping them in the same place in the React tree, so context and events still behave as if they were inside the parent.

```jsx
function Modal({ open, onClose, children }) {
  if (!open) return null;
  return createPortal(
    <div className="backdrop" onClick={onClose}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
```

**Why they are needed:** a modal, tooltip or dropdown rendered inside a card can be clipped by `overflow: hidden` or trapped under other content by a `z-index` stacking context. Moving it in the DOM escapes those, without moving it in the component structure.

**A complex example:** a design system's dropdown menu inside a scrollable table cell. The menu is portalled to `body`, positioned from the trigger's `getBoundingClientRect` (recomputed on scroll and resize), closes on outside clicks and Escape, traps and restores focus, and still reads the table's context (theme, permissions). Because events bubble through the React tree, a click inside the menu still reaches the table row's `onClick` unless stopped.

**Traps:**
- Events bubble through the **React** tree, not the DOM tree, which surprises people.
- Accessibility needs deliberate work: focus management, `aria-modal`, inert background. The native `<dialog>` element and the Popover API now cover many of these cases.

## What are error boundaries for? {intermediate}

**In one line:** an error boundary is a component that catches errors thrown while rendering its children, shows a fallback UI instead of a blank page, and can report the error.

```jsx
class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { reportError(error, info.componentStack); }
  render() {
    if (this.state.error) return this.props.fallback ?? <p>Something went wrong.</p>;
    return this.props.children;
  }
}

<ErrorBoundary fallback={<WidgetError />}>
  <RevenueChart />
</ErrorBoundary>
```

**Why they exist:** since React 16, an uncaught render error unmounts the whole tree (a broken UI is worse than none). Boundaries contain the damage to one part of the page.

**What they do not catch:** errors in event handlers (use `try/catch`), async code such as `setTimeout` or promises (unless rethrown during render), server-side rendering, and errors in the boundary itself.

**Notes:**
- They must be class components; the `react-error-boundary` package offers a ready-made one with reset support.
- Place them around independent widgets and routes, not just once at the top.

## How does React handle events differently from native DOM events? {intermediate}

Also asked: What is the React event system and how is it different from native DOM events?

**In one line:** React attaches one listener per event type at the root container and dispatches to your handlers itself (event delegation), passing a `SyntheticEvent` wrapper that behaves the same across browsers.

Differences:
- **Naming:** camelCase props with a function (`onClick={handle}`), not lowercase strings.
- **Delegation:** listeners live on the root (since React 17; before that on `document`), not on each element.
- **SyntheticEvent:** a cross-browser wrapper with the native event at `e.nativeEvent`. Event pooling was removed in React 17, so the event can be used asynchronously.
- **Propagation follows the React tree,** including through portals.
- **`onChange`** fires on every keystroke for inputs (like the native `input` event), not on blur.
- **Default actions:** you must call `e.preventDefault()`; returning `false` does nothing.
- Some events behave differently: `onFocus` and `onBlur` bubble in React (they use `focusin` and `focusout`), and `onScroll` does not bubble.

**Traps:**
- Mixing `addEventListener` on `document` with React handlers: the native listener may run before or after React's, and `e.stopPropagation()` in React does not stop a native listener already on `document`.
