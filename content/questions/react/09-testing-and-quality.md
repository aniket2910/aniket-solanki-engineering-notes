---
title: Testing, debugging and quality
summary: Testing React apps, shallow vs full rendering, debugging, Strict Mode, localisation, and accessibility.
---

## What do you test in a React app, and with which tools? {intermediate}

**In one line:** test components the way users use them: render them, find elements by role and label, interact, and assert on what appears; add unit tests for logic and a few end-to-end tests for critical journeys.

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

test('adds a todo', async () => {
  const user = userEvent.setup();
  render(<TodoApp />);
  await user.type(screen.getByRole('textbox', { name: /new todo/i }), 'Buy milk');
  await user.click(screen.getByRole('button', { name: /add/i }));
  expect(screen.getByRole('listitem')).toHaveTextContent('Buy milk');
});
```

**The layers:**
- **Unit:** pure functions, reducers and custom hooks (`renderHook`) with Vitest or Jest.
- **Component and integration:** React Testing Library with jsdom, the network mocked with MSW so components run their real data code.
- **End-to-end:** Playwright or Cypress against the running app for sign-up, checkout and similar flows.
- **Also:** TypeScript and ESLint, Storybook for visual states, axe for accessibility, visual regression.

**Good habits:** query by role, label and text (what users and screen readers see); use `findBy` for async UI; avoid testing internal state or implementation details; keep mocks at the network boundary.

## What is the difference between shallow rendering and full DOM rendering in tests? {intermediate}

**In one line:** shallow rendering renders one component one level deep, leaving child components as unrendered placeholders; full DOM rendering mounts the whole tree into a (simulated) DOM, so children, effects and events all run.

| | Shallow (Enzyme `shallow`, `react-test-renderer/shallow`) | Full (React Testing Library, Enzyme `mount`) |
|---|---|---|
| Children | Not rendered | Rendered |
| Effects and lifecycle | Partly or not at all | Run |
| DOM | None | jsdom or a real browser |
| Speed | Fast | Slower |
| Confidence | Low: tests implementation | High: tests behaviour |

**Why the community moved away from shallow rendering:** it ties tests to the component's structure (which child components it uses), so refactors break tests while the app still works, and bugs in how components integrate go unnoticed. Enzyme is not maintained for modern React, and React Testing Library deliberately supports only full rendering.

**When isolating a child still makes sense:** mock a heavy or third-party child module (a chart, a map) with your test runner, while rendering the rest fully.

## What is your routine for tracking down a React bug? {basic}

- **React DevTools:** inspect the component tree, props, state and hooks; edit values live; see which context a component reads.
- **Profiler** (in DevTools): record interactions, see which components rendered, why, and how long they took; "highlight updates when components render".
- **Browser DevTools:** breakpoints in the Sources panel (source maps map to your code), the `debugger` statement, the Network panel for API calls.
- **Strict Mode** to surface impure renders and missing effect clean-ups.
- **Error boundaries** that log component stacks; error tracking (Sentry) in production.
- **Lint rules** (`react-hooks/exhaustive-deps`) catch stale closures before they happen.
- Common culprits to check first: stale closures, missing keys or index keys, state mutation, effects with wrong dependencies, and hydration mismatches.

## What is Strict Mode, and how does it help? {basic}

Also asked: How does React.StrictMode help detect unsafe lifecycles and side effects?

**In one line:** `<StrictMode>` is a development-only wrapper that runs extra checks to expose bugs early; it renders nothing and does nothing in production.

```jsx
createRoot(root).render(<StrictMode><App /></StrictMode>);
```

What it does in development:
- **Double-invokes rendering** (components, initialisers, reducers, `useMemo` functions) to catch impure renders that mutate things or depend on outside state.
- **Mounts, unmounts and re-mounts effects** once, to prove that effects clean up after themselves (subscriptions, timers, connections). This simulates what features like Activity and fast refresh do.
- **Warns about unsafe and deprecated APIs:** legacy lifecycles (`componentWillMount`, `componentWillReceiveProps`, `componentWillUpdate`), string refs, legacy context and `findDOMNode`.

**Why:** concurrent rendering can start, pause, throw away and repeat renders, so render logic must be pure and effects must be reversible. Strict Mode makes violations visible instead of rare and random.

**Traps:**
- "My API is called twice in development" is Strict Mode working as designed; the fix is a proper clean-up or a data library, not removing Strict Mode.

## How do you localise React applications? {intermediate}

**In one line:** keep all user-facing text in translation files keyed by message ids, load the right locale, and render through an i18n library that handles interpolation, plurals, and formatting of dates, numbers and currencies.

```jsx
// with react-i18next
const { t, i18n } = useTranslation();
<h1>{t('cart.title')}</h1>
<p>{t('cart.items', { count: items.length })}</p>     // "1 item" / "3 items", per language rules
<button onClick={() => i18n.changeLanguage('hi')}>हिन्दी</button>

// formatting with the built-in Intl API
new Intl.NumberFormat(locale, { style: 'currency', currency: 'INR' }).format(price);
```

**Checklist:**
- Libraries: react-i18next, FormatJS (react-intl), Lingui.
- Use ICU message syntax for plurals and gender; never build sentences by concatenating fragments (word order differs between languages).
- Lazy-load translations per locale and per route.
- Detect the locale (URL segment, user setting, `Accept-Language`), and put it in the URL for SEO.
- Support right-to-left languages (`dir="rtl"`, logical CSS properties such as `margin-inline-start`).
- Leave room for longer text (German runs about 30% longer).

## How do you handle accessibility in a React application? {intermediate}

**In one line:** use semantic HTML first, make everything work with a keyboard, give every control an accessible name, manage focus on route changes and dialogs, and test with automated tools and a screen reader.

**Practices:**
- **Semantic elements:** `button` for actions, `a` for navigation, `label` for inputs, headings in order, `nav`, `main` and lists. A `div` with `onClick` is not keyboard- or screen-reader-accessible.
- **Accessible names:** `alt` text on images, labels on inputs (`useId` to link them), `aria-label` for icon-only buttons.
- **Keyboard:** everything reachable with Tab, visible focus styles, Escape closes popups, no keyboard traps.
- **Focus management:** move focus into dialogs and back to the trigger afterwards; move focus to the main heading on client-side navigation.
- **ARIA only when HTML cannot express it,** and correctly (`aria-expanded`, `aria-live` for announcements, `aria-modal`).
- **Colour and motion:** sufficient contrast, do not rely on colour alone, respect `prefers-reduced-motion`.
- **Forms:** errors linked with `aria-describedby` and announced.

**Tools:** `eslint-plugin-jsx-a11y`, axe DevTools and `jest-axe`, Lighthouse, Testing Library queries by role (if a test cannot find it by role, neither can a screen reader), and manual checks with VoiceOver or NVDA. Accessible component libraries (Radix, React Aria) handle the hard widgets.
