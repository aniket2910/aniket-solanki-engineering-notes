---
title: The DOM and events
summary: The DOM tree, attributes vs properties, selecting and changing elements, event listeners, capturing and bubbling, delegation, default actions, script loading and page-load events.
---

## What is the DOM, and how does HTML become a tree? {basic}

**In one line:** the Document Object Model is the browser's live, in-memory tree of objects built from the HTML, which JavaScript reads and changes to update the page.

**Picture it:** the HTML file is the architect's drawing; the DOM is the actual building. Change the building and people see it at once; the drawing on disk stays the same.

```
document
└── html
    ├── head
    │   └── title  → "Shop"
    └── body
        ├── h1      → "Cart"
        └── ul#items
            ├── li  → "Pen"
            └── li  → "Book"
```

- Every item is a **node**: element nodes, text nodes, comment nodes, and the document node at the root.
- Nodes have parents, children and siblings (`parentNode`, `children`, `nextElementSibling`).
- It is language-independent; JavaScript is just the usual way to use it.

**Traps:**
- The DOM is not the HTML source: the browser fixes invalid markup, adds missing elements like `<tbody>`, and reflects later changes made by scripts.

## What is the difference between an attribute and a property? {intermediate}

**In one line:** attributes are what is written in the HTML (always strings); properties are fields on the DOM object, which start from the attributes but can hold any type and change as the user interacts.

```html
<input id="name" value="Riya" type="checkbox" checked>
```

```js
const input = document.getElementById('name');
input.value = 'Ann';               // property: the current value
input.getAttribute('value');       // 'Riya': the original, default value
input.checked;                     // true (boolean property)
input.getAttribute('checked');     // '' (string attribute)
input.dataset.userId;              // reads data-user-id
```

**Key differences:**
- Some are kept in sync both ways (`id`, `class` ↔ `className`); some only set the initial state (`value`, `checked`).
- Custom attributes (`data-*`, `aria-*`) are read with `getAttribute` or `dataset`.
- Properties can be objects or booleans (`el.style`, `el.disabled`), attributes are strings.

## What is the difference between querySelector() and getElementById()? {basic}

| | `getElementById('x')` | `querySelector('#x')` |
|---|---|---|
| Accepts | An id only | Any CSS selector |
| Called on | `document` only | `document` or any element (searches inside it) |
| Speed | Slightly faster (direct lookup) | Fast enough for nearly everything |
| Returns | The element or `null` | The first match or `null` |

```js
document.getElementById('cart');
document.querySelector('#cart .item:not(.sold-out)');
document.querySelectorAll('.item');    // static NodeList: does not update
document.getElementsByClassName('item'); // live HTMLCollection: updates as the DOM changes
```

**Traps:**
- `querySelectorAll` returns a NodeList, which has `forEach` but not `map`; use `[...list]` or `Array.from`.
- Ids that start with a digit need escaping in selectors (`CSS.escape`).

## How do you add, remove and modify elements with JavaScript? {basic}

```js
const li = document.createElement('li');
li.textContent = 'Pen';                  // safe: treated as text
li.classList.add('item');
li.dataset.id = '7';
list.append(li);                         // also prepend, before, after
list.insertAdjacentHTML('beforeend', '<li>Book</li>');   // parses HTML: only for trusted strings

li.replaceWith(newLi);
li.remove();

// many inserts in one go
const frag = document.createDocumentFragment();
items.forEach((i) => frag.append(Object.assign(document.createElement('li'), { textContent: i })));
list.append(frag);
```

**Traps:**
- `innerHTML` with user input is an XSS risk, and rewriting it destroys existing child nodes and their listeners.
- Changing the DOM one node at a time inside a loop can cause repeated layout work; batch the changes.

## How do you add an event listener, and how do you remove it again? {basic}

**In one line:** functions registered with `addEventListener(type, handler, options)` that the browser calls when that event happens on that element (or, through bubbling, on one inside it).

```js
function onClick(event) {
  console.log(event.type, event.target, event.currentTarget);
}
button.addEventListener('click', onClick);
button.addEventListener('click', onScroll, { once: true });              // removed after one call
window.addEventListener('scroll', onScroll, { passive: true });          // promises no preventDefault: smoother scrolling
button.addEventListener('click', onClick, { signal: controller.signal }); // remove with controller.abort()

button.removeEventListener('click', onClick);   // must be the same function reference
```

**Why `addEventListener` beats `onclick =`:** several listeners per event, options (`once`, `passive`, `capture`, `signal`), and no overwriting each other.

## Explain the event phases: capturing and bubbling {intermediate}

**In one line:** an event travels in three phases: capturing (from `window` down through the ancestors to the target), at-target, and bubbling (from the target back up to `window`); listeners run in bubbling by default, or in capturing with `{ capture: true }`.

**Picture it:** a stone dropped into a well: it falls through every level (capture), hits the bottom (target), and the ripple rises back up past every level (bubble).

```js
document.body.addEventListener('click', () => console.log('body capture'), { capture: true });
document.body.addEventListener('click', () => console.log('body bubble'));
button.addEventListener('click', () => console.log('button'));
// clicking the button: body capture, button, body bubble
```

**Why both exist:** two early browsers chose opposite orders (Netscape captured, Internet Explorer bubbled); the standard kept both.

**When to use capture:** to see an event before inner handlers can stop it (analytics, closing a menu on any outside click), and for events that do not bubble, such as `focus` and `blur` (or use `focusin`/`focusout`, which bubble).

**Traps:**
- Not all events bubble: `focus`, `blur`, `mouseenter`, `mouseleave`, `load` and `scroll` on elements do not.

## What is event delegation? {basic}

**In one line:** attaching one listener to a common ancestor instead of one per child, and using `event.target` to work out which child the event came from; it works because events bubble.

```js
document.querySelector('#todo-list').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn || !e.currentTarget.contains(btn)) return;
  const id = btn.closest('li').dataset.id;
  if (btn.dataset.action === 'delete') remove(id);
});
```

**Benefits:**
- One listener instead of thousands: less memory and setup time.
- Items added later work automatically, with no re-binding.
- No clean-up when items are removed.

**Traps:**
- `e.target` may be a child of the element you care about (an icon inside a button); use `closest`.
- A child that calls `stopPropagation` hides its events from the delegate.
- React itself uses delegation: it attaches listeners at the root container.

## How do you prevent the default behaviour of an event? {basic}

**In one line:** call `event.preventDefault()` inside the listener to stop the browser's built-in action, such as following a link, submitting a form or checking a box.

```js
form.addEventListener('submit', async (e) => {
  e.preventDefault();             // no full-page reload
  await save(new FormData(form));
});

link.addEventListener('click', (e) => {
  e.preventDefault();
  router.navigate(link.getAttribute('href'));   // client-side routing
});
```

**Traps:**
- It does nothing in a `{ passive: true }` listener (the browser warns), and nothing for events that are not cancelable (`e.cancelable`).
- `return false` only prevents the default in old `onclick=` style handlers (and in jQuery, where it also stops propagation), not in `addEventListener`.

## What is the difference between preventDefault() and stopPropagation()? {intermediate}

**In one line:** `preventDefault` stops the browser's default action but the event keeps travelling; `stopPropagation` stops the event reaching other elements, but the default action still happens.

```js
link.addEventListener('click', (e) => {
  e.preventDefault();     // the link does not navigate
  e.stopPropagation();    // parent click handlers do not run
});
```

`stopImmediatePropagation` also stops other listeners on the same element.

**Traps:**
- Using `stopPropagation` casually breaks delegated listeners and "click outside to close" logic elsewhere on the page. Prefer checking `e.target` in the parent.

## What is the difference between mouseenter and mouseover? {basic}

**In one line:** `mouseover` bubbles and fires again each time the pointer moves onto a child element; `mouseenter` does not bubble and fires once when the pointer enters the element itself.

| | `mouseenter` / `mouseleave` | `mouseover` / `mouseout` |
|---|---|---|
| Bubbles | No | Yes |
| Fires when moving between children | No | Yes, repeatedly |
| Usual use | Hover effects on one element | Delegated hover handling on a container |

For hover styling, CSS `:hover` is usually better than either.

## What is the difference between innerHTML and textContent? {intermediate}

**In one line:** `innerHTML` reads and writes markup that the browser parses into elements; `textContent` reads and writes plain text, with any `<` and `>` shown literally.

```js
el.innerHTML = '<b>bold</b>';     // renders bold text
el.textContent = '<b>bold</b>';   // shows the tags as text

el.innerHTML = userComment;       // XSS if the comment contains <img src=x onerror=…>
el.textContent = userComment;     // safe
```

| | `innerHTML` | `textContent` | `innerText` |
|---|---|---|---|
| Parses HTML | Yes | No | No |
| XSS risk on write | Yes | No | No |
| Hidden elements | Included | Included | Excluded (CSS-aware) |
| Speed | Slower (parsing) | Fastest | Slow (triggers layout) |

**Traps:**
- Setting `innerHTML` replaces every child, destroying their listeners and state.

## How do you change CSS styles with JavaScript? {basic}

```js
el.classList.add('is-open');           // preferred: keep styles in CSS
el.classList.toggle('active', isActive);
el.style.setProperty('--progress', `${pct}%`);   // feed a CSS variable
el.style.transform = 'translateX(10px)';         // one-off inline style
getComputedStyle(el).width;                      // read the final value (may force layout)
```

**Good practice:** toggle classes or CSS custom properties rather than setting many inline styles; it keeps design in CSS and is easier to override.

**Traps:**
- Reading `offsetWidth` or `getComputedStyle` right after changing styles forces a synchronous layout; reading and writing in alternation in a loop causes layout thrashing.

## What is the difference between script, script async and script defer? {basic}

**In one line:** a plain `<script>` stops HTML parsing to download and run; `async` downloads in parallel and runs as soon as it arrives, in any order; `defer` downloads in parallel and runs in document order after parsing finishes, just before `DOMContentLoaded`.

```
<script>        parse ─ stop: download, run ─ parse
<script async>  parse ════════ (run whenever ready, pauses parsing) ═══
<script defer>  parse ═══════════════════════ then run, in order
```

| | Blocks parsing | Order kept | Runs |
|---|---|---|---|
| plain | Yes | Yes | Immediately |
| `async` | Only while running | No | When downloaded |
| `defer` | No | Yes | After parsing |
| `type="module"` | No | Yes | Deferred by default |

**Pick:** `defer` (or modules) for app code that needs the DOM; `async` for independent scripts like analytics.

**Traps:**
- `async` scripts that depend on each other can run in the wrong order.
- Neither attribute affects inline scripts (except `async` on inline modules).

## What is the difference between the Window object and the Document object? {intermediate}

**In one line:** `window` is the global object for the browser tab (timers, location, history, storage, the viewport and all globals); `document` is one property of it: the DOM of the page loaded in that window.

```js
window.innerWidth; window.location.href; window.localStorage; window.setTimeout;
document.title; document.querySelector('h1'); document.cookie; document.readyState;
window.document === document;   // true
```

An iframe has its own `window` and its own `document`.

## What is the difference between the load event and DOMContentLoaded? {intermediate}

**In one line:** `DOMContentLoaded` fires when the HTML is parsed and deferred scripts have run, without waiting for images and stylesheets; `load` fires when everything, including images, fonts and iframes, has finished loading.

```js
document.addEventListener('DOMContentLoaded', initUI);   // the DOM is ready to use
window.addEventListener('load', measureImages);          // sizes of images are known
```

**Traps:**
- Adding a `DOMContentLoaded` listener after it has fired never calls it; check `document.readyState !== 'loading'` first.
- Scripts with `defer` or `type="module"` already run after parsing, so they rarely need either event.

## Why is document.write() almost never the right choice? {advanced}

**In one line:** practically never: it writes markup into the document while it is being parsed, and calling it after the page has loaded wipes the whole page.

Problems:
- After load, it implicitly calls `document.open()`, replacing the entire document.
- It blocks parsing, and browsers may refuse to run scripts injected with it on slow connections.
- It does not work in XHTML or with `async`/`defer` scripts.

**Legacy uses:** old ad and analytics snippets, and the old fallback trick `window.jQuery || document.write('<script src="local-jquery.js"><\/script>')`. Today use `createElement('script')` or DOM methods.
