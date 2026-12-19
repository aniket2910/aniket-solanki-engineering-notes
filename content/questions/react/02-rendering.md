---
title: Rendering and reconciliation
summary: What a re-render is, the virtual DOM, reconciliation and diffing, Fiber, time slicing, what a state setter really does, why not to mutate state, and resetting state.
---

## What exactly happens when a component re-renders? {basic}

**In one line:** re-rendering is React calling your component function again to get a fresh description of its UI, then comparing it with the previous one and applying only the differences to the DOM.

**Picture it:** the chef re-reads the recipe and plates the dish again; only if the new plate looks different does the waiter swap anything on your table.

**What triggers a re-render:**
1. The component's own state changes (a setter is called with a different value).
2. Its parent re-renders (by default, all children re-render too, whether or not their props changed).
3. A context it reads changes.
4. A subscribed external store changes (`useSyncExternalStore`).

Two phases:
- **Render phase:** call components, build the new element tree, diff it. Pure, can be paused or thrown away.
- **Commit phase:** apply DOM changes, run layout effects, then effects.

**Traps:**
- A re-render is not a DOM update. Re-rendering is usually cheap; it becomes a problem only when components are expensive or the tree is huge.
- Props changing does not cause a re-render by itself; the parent re-rendering does.

## How does the virtual DOM work, and what are its benefits and downsides? {intermediate}

**In one line:** the virtual DOM is the tree of plain JavaScript objects (elements) your components return; on each update React builds a new tree, compares it with the old one, and changes the real DOM only where they differ.

**Picture it:** an architect compares the new blueprint with the old one and sends builders only to the rooms that changed.

**Why React used it:** direct DOM manipulation scattered across an app was error-prone, and naively re-creating the DOM on every change is slow and loses focus and scroll state. Re-rendering a lightweight description and diffing it gives the simple "re-render everything" programming model with targeted DOM updates.

**Benefits:**
- A simple, declarative model: write the UI for the current state.
- Batched, minimal DOM changes.
- A description that is not tied to the browser, so the same model renders to native views (React Native), canvas or the server.

**Downsides:**
- It is overhead, not magic: diffing costs CPU and memory, and a perfectly hand-written DOM update is faster.
- Large trees re-render more than needed unless you memoise or split state.
- Frameworks with fine-grained reactivity (Solid, Svelte, signals) skip the virtual DOM and update exact nodes, which can be faster.

**Traps:**
- Saying "the virtual DOM makes React faster than the DOM". It makes declarative updates fast enough, which is a different claim.

## What is reconciliation, and how does React decide what to update? {intermediate}

**In one line:** reconciliation is the diffing step that compares the new element tree with the previous one; React uses two shortcuts that make it O(n): elements of a different type produce entirely new subtrees, and keys identify children across renders.

**The rules:**
1. **Different type at the same position** (`<div>` → `<span>`, `ComponentA` → `ComponentB`): unmount the old subtree completely (state lost) and mount the new one.
2. **Same DOM element type:** keep the DOM node and update only the changed attributes, then recurse into children.
3. **Same component type:** keep the instance and its state, re-render it with the new props.
4. **Lists of children:** match by `key`; without keys, match by index.

```jsx
// toggling isEditing swaps the type at this position: the Input's state is reset each time
{isEditing ? <Input /> : <Text />}

// the same type at the same position keeps its state
{isEditing ? <Input mode="edit" /> : <Input mode="view" />}
```

**Why heuristics:** a general tree diff is O(n³); React trades perfect minimal diffs for linear time, which is right for real UIs where types rarely change in place.

**Which components update:** a component re-renders if its state changed, its parent re-rendered (unless it is memoised and props are shallow-equal), or a context it uses changed. The DOM is then touched only where the output differs.

**Traps:**
- Defining a component inside another component's body creates a new type every render, so it remounts every time and loses state.

## What is React Fiber, and how did it improve on the old approach? {advanced}

**In one line:** Fiber (React 16, 2017) rewrote the reconciler so rendering work is split into small units that can be paused, prioritised, resumed or thrown away, instead of one recursive pass that had to finish once started.

**Picture it:** the old reconciler read a whole book aloud without stopping, even if someone urgent walked in; Fiber reads a page at a time and can pause for the interruption, then continue where it left off.

**The problem it solved:** the old "stack" reconciler walked the tree recursively on the JavaScript call stack. A big update could block the main thread for hundreds of milliseconds, so typing and animations stuttered, and there was no way to say "this update is urgent, that one can wait".

**How it works:**
- Each component instance has a **fiber**: an object with its type, props, state, effects, and links to its child, sibling and parent. The tree is a linked list React can walk with a loop instead of recursion.
- React keeps two trees: the **current** tree on screen and a **work-in-progress** tree being built (double buffering).
- The **render phase** works fiber by fiber and can yield to the browser; the **commit phase** applies all DOM changes at once and cannot be interrupted, so users never see half an update.
- Updates get **priorities (lanes)**: typing is urgent; a transition is not.

**What it made possible:** error boundaries, fragments and returning arrays, portals, Suspense, concurrent rendering, `useTransition`, `useDeferredValue` and streaming server rendering.

## What is time slicing, and why is it important? {advanced}

**In one line:** time slicing means React splits rendering into small chunks (about 5 ms) and gives control back to the browser between them, so user input and animations stay responsive during a large update.

**Picture it:** a cashier serving a customer with a huge trolley who pauses every few items to let someone with one item pay.

```jsx
const [query, setQuery] = useState('');
const [isPending, startTransition] = useTransition();

function onChange(e) {
  setQuery(e.target.value);                         // urgent: the input updates immediately
  startTransition(() => setFilter(e.target.value)); // non-urgent: can be sliced and interrupted
}
```

**Why it matters:** the main thread does everything (input, layout, painting, your code). A 300 ms render blocks input for 300 ms. With slicing, a keystroke during a big list render is handled within a frame, and React restarts the render with the newest value instead of finishing a stale one.

**Notes:**
- It only applies to concurrent features (transitions, deferred values, Suspense); default updates still render synchronously.
- It does not make work smaller; it makes the app feel responsive while the work happens. Heavy work still benefits from memoisation or virtualisation.

## What happens when you call a useState setter? {intermediate}

**In one line:** the setter does not change the variable immediately; it queues an update and schedules a re-render, and on that render `useState` returns the new value.

What happens, step by step:
1. The update is added to the component's queue (with a priority).
2. If the new value is the same as the current one (`Object.is`), React may skip the render.
3. Several updates in the same event (or, since React 18, in timeouts and promises too) are **batched** into one render.
4. React re-renders the component, applies the queued updates in order to compute the new state, and reconciles.
5. The DOM is committed, then effects run.

```jsx
function onClick() {
  setCount(count + 1);
  setCount(count + 1);
  console.log(count);           // still the old value: this render's snapshot
}                               // result: +1, not +2

function onClickFixed() {
  setCount((c) => c + 1);
  setCount((c) => c + 1);       // updater functions chain: +2
}
```

**Picture it:** you drop a request in a suggestion box; the change happens at the next meeting (render), and everything dropped in before the meeting is handled together.

**Traps:**
- Reading state right after setting it gives the old value; each render sees a fixed snapshot.
- Setting an object to a mutated copy of itself (`obj.x = 1; setObj(obj)`) is skipped, because it is the same reference.

## What goes wrong when you change state directly? {intermediate}

**In one line:** React decides whether something changed by comparing references (`Object.is`), so mutating an object keeps the same reference and React may skip the update; immutability also keeps each render's snapshot correct.

```jsx
// wrong: same array, React may not re-render
todos.push(newTodo);
setTodos(todos);

// right: a new array
setTodos([...todos, newTodo]);
setUser({ ...user, address: { ...user.address, city: 'Pune' } });   // copy along the path you change
```

**Why immutability matters beyond re-rendering:**
- **Memoisation:** `React.memo`, `useMemo` and dependency arrays compare by reference; mutations make them return stale results.
- **Snapshots:** closures from earlier renders, and concurrent rendering, rely on old state not changing under them.
- **Debugging:** DevTools and time-travel debugging compare old and new states.

**Helpers:** spread and array methods (`map`, `filter`, `toSorted`, `with`), `structuredClone` for deep copies, and Immer (`produce`) to write mutating code that produces immutable results.

## How do you make a component start again with fresh state? {basic}

**In one line:** give the component a different `key`; React then treats it as a new component, unmounts the old one and mounts a fresh one with initial state.

```jsx
// switching contacts should clear the half-written message
<ChatInput key={contact.id} contact={contact} />
```

Other options:
- Call the setters with initial values (fine for a "Reset" button).
- Keep the initial state in a constant and reset with one call: `setForm(INITIAL)`, or a `reset` action in a reducer.
- Store the state higher up and pass it down if several components must reset together.

**Traps:**
- Resetting state in an effect when a prop changes (`useEffect(() => setX(init), [id])`) renders once with stale state first and costs an extra render; a key is cleaner.
- Conditional rendering at the same position with the same type keeps state; a different position or key resets it.
