---
title: Fundamentals
summary: What React is and why it exists, nodes vs elements vs components, JSX, state vs props, one-way data flow, fragments, and keys.
---

## What is React, and what are its benefits? {basic}

**In one line:** React is a JavaScript library for building user interfaces from components, where you describe what the UI should look like for the current data and React works out how to update the DOM to match.

**Picture it:** instead of giving a painter step-by-step instructions ("erase the 3, paint a 4"), you hand over a new photo of how the wall should look, and the painter changes only what differs.

**Why it was created:** Facebook's UI had many places showing the same data (unread counts in the chat, the header, the sidebar). With hand-written DOM updates, each change had to be propagated everywhere by hand, and they kept drifting out of sync. React (open-sourced in 2013) made the UI a function of state: when data changes, re-render, and let the library reconcile the DOM.

**Benefits:**
- **Declarative:** describe the result for each state, not the sequence of DOM edits.
- **Components:** self-contained, reusable pieces composed into larger ones.
- **Predictable data flow:** data goes down through props, so it is clear where a value comes from.
- **Efficient updates:** reconciliation changes only the DOM nodes that differ.
- **Ecosystem and portability:** routers, data libraries, frameworks (Next.js), React Native for mobile, and a huge community.

**Trade-offs:** it is a UI library, not a full framework, so routing, data fetching and state need choices; JSX and the hooks model take some learning.

## What is the difference between a React node, a React element and a component? {basic}

**In one line:** a component is a function (or class) that returns UI; an element is the plain object describing one piece of UI, created by JSX; a node is anything React can render: an element, a string, a number, an array of nodes, `null` or a boolean.

```jsx
function Greeting({ name }) {              // component: a function
  return <h1>Hi {name}</h1>;
}

const el = <Greeting name="Riya" />;       // element: { type: Greeting, props: { name: 'Riya' }, … }

const node = ['text', 42, el, null];       // all valid React nodes
```

**Picture it:** the component is a recipe, the element is one order ticket that says "make Greeting with name Riya", and a node is anything allowed on the plate, including an empty plate (`null`).

**Why the distinction matters:** elements are cheap, immutable descriptions created on every render; React compares them to decide what to change. Components are called by React, not by you, which is why `<Greeting />` is correct and calling `Greeting()` directly breaks hooks.

**Traps:**
- Typing a prop as `ReactElement` when any renderable content is allowed; that type is `ReactNode`.

## What does JSX turn into before the browser sees it? {basic}

**In one line:** JSX is a syntax extension that lets you write HTML-like markup in JavaScript; a compiler turns each tag into a function call that creates a React element.

```jsx
const el = <button className="primary" onClick={save}>Save {count}</button>;

// compiled (the automatic runtime, React 17+):
import { jsx as _jsx } from 'react/jsx-runtime';
const el = _jsx('button', { className: 'primary', onClick: save, children: ['Save ', count] });
```

**Why it exists:** UI structure and the logic that drives it belong together; JSX keeps the familiar look of markup while staying plain JavaScript, so expressions, maps and conditions work naturally.

**Rules that differ from HTML:**
- `className` instead of `class`, `htmlFor` instead of `for`, camelCase attributes (`onClick`, `tabIndex`).
- Every tag must be closed (`<img />`); one root per expression (use a fragment).
- `{}` holds any JavaScript expression, but not statements (no `if`; use a ternary or `&&`).
- Lowercase tags are DOM elements; capitalised tags are components.
- Text is escaped automatically, which protects against XSS.

**Traps:**
- `{count && <Badge />}` renders `0` when `count` is 0; use `count > 0 &&`.

## What is the difference between state and props? {basic}

**In one line:** props are inputs passed in by the parent and are read-only inside the component; state is data the component owns and changes itself, and changing it triggers a re-render.

**Picture it:** props are the instructions written on a delivery slip; state is what the courier writes in their own notebook along the way.

| | Props | State |
|---|---|---|
| Owned by | The parent | The component |
| Changed by | The parent re-rendering with new props | The component's setter |
| Inside the component | Read-only | Read and update through the setter |
| Purpose | Configure and pass data down | Remember things that change over time |

```jsx
function Counter({ step }) {                 // step: a prop
  const [count, setCount] = useState(0);     // count: state
  return <button onClick={() => setCount((c) => c + step)}>{count}</button>;
}
```

**Traps:**
- Copying a prop into state (`useState(props.value)`) only uses the first value; later prop changes are ignored. Derive from props during render instead.
- Storing values that can be computed from other state or props; compute them while rendering.

## What is one-way data flow, and what are its benefits? {basic}

**In one line:** data in React flows down the component tree through props; children cannot change parent data directly, they ask by calling a callback the parent passed down.

```jsx
function Parent() {
  const [name, setName] = useState('');
  return <NameInput value={name} onChange={setName} />;    // data down, events up
}
function NameInput({ value, onChange }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} />;
}
```

**Why React chose it:** two-way binding (early AngularJS) let any part of the app change shared data, so tracing why a value changed meant following many paths, and cascading updates were hard to predict. One direction means each piece of state has one owner and one place where it changes.

**Benefits:**
- **Predictable:** to find why something changed, look at the owner.
- **Easier debugging and testing:** components are functions of their props.
- **Fewer bugs from shared mutable data.**

**Cost:** some boilerplate passing callbacks; deep trees lead to prop drilling, solved with composition, context or a store.

## What are fragments used for? {basic}

**In one line:** a fragment groups several elements without adding an extra DOM node, because a component must return a single root.

```jsx
function Columns() {
  return (
    <>
      <td>Name</td>
      <td>Email</td>
    </>
  );   // an extra <div> here would break the table
}

{items.map((i) => (
  <Fragment key={i.id}>              {/* the long form accepts a key */}
    <dt>{i.term}</dt>
    <dd>{i.meaning}</dd>
  </Fragment>
))}
```

**Why it matters:** wrapper `div`s break layouts that depend on direct children (CSS grid and flex, tables, lists) and add needless DOM nodes.

**Traps:**
- The short syntax `<>` cannot take a `key`; use `<Fragment key>` in lists.

## Why does React ask for a key on list items? {basic}

**In one line:** a key gives each item in a list a stable identity, so when the list changes React can match old items to new ones and reuse, move, add or remove the right components and their state.

**Picture it:** name tags at a reunion: without them, you would match people by where they are standing, and everyone who moved would be greeted by the wrong name.

```jsx
<ul>
  {todos.map((t) => <TodoItem key={t.id} todo={t} />)}
</ul>
```

**What keys do:**
- Without keys (or with unstable keys), React matches items by position, so inserting at the top makes it update every item instead of adding one.
- Component state (an input's text, an open/closed flag) stays with the right item when the list is reordered.
- Changing a key on purpose remounts a component with fresh state.

**Rules:** unique among siblings (not globally), stable across renders, and usually an id from the data.

**Traps:**
- `key={Math.random()}` remounts every item on every render, destroying state and performance.
- `key` is not passed to the component as a prop.

## What happens if you use array indexes as keys? {intermediate}

**In one line:** when items are inserted, removed or reordered, the indexes shift, so React attaches the wrong state and DOM to the wrong items, causing visible bugs and extra work.

```jsx
// items: ['Pen', 'Book'] → user deletes 'Pen' → ['Book']
{items.map((item, i) => <Row key={i} label={item} />)}
// React sees: key 0 changed from 'Pen' to 'Book', key 1 removed.
// Row 0 keeps the state that belonged to 'Pen' (its checkbox, its typed text).
```

**Symptoms:** a checked box jumps to another row, typed text appears in the wrong input, animations play on the wrong item, and every row re-renders on insert.

**When index keys are acceptable:** the list is static (never reordered, filtered or inserted into) and items have no state or uncontrolled inputs.

**Fix:** use a stable id from the data; if there is none, generate one when the item is created (`crypto.randomUUID()`), not during render.
