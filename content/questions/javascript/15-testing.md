---
title: Testing
summary: Kinds of tests, unit vs integration vs end-to-end, frameworks and tools, writing unit tests, TDD, mocks and stubs, testing async code, good test habits and code coverage.
---

## What are the different types of testing? {intermediate}

Also asked: Explain the difference between unit testing, integration testing and end-to-end testing

**In one line:** unit tests check one small piece in isolation, integration tests check several pieces working together, and end-to-end tests drive the whole app like a user would; the higher you go, the more confidence per test but the slower and more brittle it is.

**Picture it:** testing a car: unit tests check each part on a bench (a spark plug fires), integration tests check assembled systems (engine plus gearbox), end-to-end tests take the whole car for a drive.

| | Unit | Integration | End-to-end |
|---|---|---|---|
| Scope | A function, hook or component | Several modules, a component with its children, an API with a database | The real app in a browser |
| Speed | Milliseconds | Seconds | Seconds to minutes |
| Dependencies | Mocked | Partly real | All real |
| Tools | Vitest, Jest | Testing Library, Supertest, MSW | Playwright, Cypress |
| Breaks because | The logic changed | Contracts between parts changed | Anything, including flaky timing |

Other kinds: **static** checks (TypeScript, ESLint), **snapshot**, **visual regression**, **contract** tests between services, **performance and load**, **accessibility** (axe), **smoke** tests after a deploy.

**Strategy:** the classic test pyramid has many unit tests and a few E2E tests. The "testing trophy" view puts the most weight on integration tests, since they catch real bugs while staying fast.

## What are popular JavaScript testing frameworks and tools? {basic}

- **Test runners:** Vitest (fast, Vite-native, Jest-compatible API), Jest, Mocha with Chai, and Node's built-in `node:test`.
- **UI components:** Testing Library (React, Vue, DOM): tests through what the user sees.
- **End-to-end:** Playwright (multi-browser, auto-waiting, trace viewer), Cypress.
- **API mocking:** MSW (Mock Service Worker) intercepts `fetch` at the network level; Supertest for HTTP servers.
- **Mocks and spies:** built into Vitest and Jest; Sinon.
- **Coverage:** V8 or Istanbul, through the runner.
- **Other:** Storybook for component states, axe for accessibility, Chromatic or Percy for visual diffs.

## What does a good JavaScript unit test look like? {intermediate}

**In one line:** call the unit with known inputs and assert on its outputs or effects, following arrange, act, assert, and keep each test focused on one behaviour.

```js
// price.js
export function totalWithTax(items, rate) {
  if (rate < 0) throw new RangeError('rate must be positive');
  const sum = items.reduce((s, i) => s + i.price * i.qty, 0);
  return Math.round(sum * (1 + rate) * 100) / 100;
}

// price.test.js
import { describe, it, expect } from 'vitest';
import { totalWithTax } from './price';

describe('totalWithTax', () => {
  it('adds tax to the sum of line items', () => {
    const items = [{ price: 100, qty: 2 }, { price: 50, qty: 1 }];   // arrange
    const total = totalWithTax(items, 0.18);                          // act
    expect(total).toBe(295);                                          // assert
  });

  it('returns 0 for an empty cart', () => {
    expect(totalWithTax([], 0.18)).toBe(0);
  });

  it('rejects a negative rate', () => {
    expect(() => totalWithTax([], -1)).toThrow(RangeError);
  });
});
```

**What to cover:** the happy path, edge cases (empty, zero, boundaries, very large), and error cases.

**Makes code easier to test:** pure functions, dependencies passed in rather than imported globals, and keeping I/O at the edges.

## What is test-driven development (TDD)? {intermediate}

**In one line:** writing a failing test first, then the least code to make it pass, then refactoring with the test as a safety net, in short repeated cycles called red, green, refactor.

1. **Red:** write a test for the next small behaviour; watch it fail (proving the test can fail).
2. **Green:** write the simplest code that passes.
3. **Refactor:** clean up code and tests while everything stays green.

**Benefits:** every line has a reason and a test; the design is pushed towards small, testable units; you get fast feedback and a regression suite for free.

**Costs and limits:** slower at first; awkward for exploratory or UI-layout work; tests can over-fit to implementation if written badly. Many teams use it selectively: for business logic, bug fixes (write the failing test that reproduces the bug first) and algorithms.

## Stub or mock: which one do you need in a test? {advanced}

**In one line:** test doubles stand in for real dependencies: a stub returns canned answers so the code under test can run; a mock (or spy) also records how it was called, so the test can check the interaction.

| Double | Does | Example |
|---|---|---|
| Stub | Returns fixed data | `getUser` always returns `{ id: 1 }` |
| Spy | Wraps or records calls | Was `analytics.track` called once with these arguments? |
| Mock | Stub plus expectations on calls | `sendEmail` must be called with the user's address |
| Fake | A light working version | In-memory database, fake clock |

```js
import { vi, it, expect } from 'vitest';

it('emails the user after signup', async () => {
  const sendEmail = vi.fn().mockResolvedValue({ ok: true });     // mock
  const repo = { save: vi.fn().mockResolvedValue({ id: 7, email: 'a@b.co' }) };   // stub

  await signup({ email: 'a@b.co' }, { repo, sendEmail });

  expect(sendEmail).toHaveBeenCalledWith('a@b.co', expect.stringContaining('Welcome'));
});

vi.useFakeTimers();          // fake clock for timers
vi.spyOn(Math, 'random').mockReturnValue(0.5);
```

**Use them for:** slow, flaky or costly dependencies (network, payment gateways, email, time, randomness).

**Traps:**
- Mocking too much tests the mocks, not the code; a refactor breaks tests although behaviour did not change. Mock at the boundaries (network with MSW) and keep internal modules real.
- Forgetting to restore mocks between tests (`vi.restoreAllMocks()`).

## How do you test asynchronous code? {intermediate}

**In one line:** make the test itself async and `await` the code, so the test runner waits; use fake timers for timeouts and intervals, and mock the network.

```js
it('loads the user', async () => {
  await expect(getUser(1)).resolves.toEqual({ id: 1, name: 'Riya' });
});

it('rejects on 404', async () => {
  await expect(getUser(999)).rejects.toThrow('Not found');
});

it('debounces the search', async () => {
  vi.useFakeTimers();
  const search = vi.fn();
  const onType = debounce(search, 300);
  onType('a'); onType('ab');
  await vi.advanceTimersByTimeAsync(300);
  expect(search).toHaveBeenCalledOnce();
  expect(search).toHaveBeenCalledWith('ab');
});

// UI: wait for what the user would see
expect(await screen.findByText('Welcome, Riya')).toBeInTheDocument();
```

**Traps:**
- Forgetting `await` (or `return`) lets the test pass before the assertion runs.
- Fixed `sleep` calls make tests slow and flaky; wait for a condition instead.

## What are best practices for maintainable, effective tests? {intermediate}

- **Test behaviour, not implementation:** assert on outputs and what the user sees, not private state or internal calls, so refactors do not break tests.
- **One reason to fail per test,** with a name that reads like a requirement: `it('rejects an expired coupon')`.
- **Arrange, act, assert,** with small builders or factories for test data.
- **Independent tests:** no shared mutable state or order dependence; reset mocks and the DOM between tests.
- **Deterministic:** fake time, seed randomness, mock the network; no real sleeps.
- **Fast:** keep the suite quick enough to run on every change.
- **Cover edge cases and bugs:** every fixed bug gets a test that would have caught it.
- **Readable over clever:** a little repetition in tests is fine.
- **Query like a user** in UI tests: by role and label (`getByRole('button', { name: 'Save' })`), not by class names.

## What is code coverage, and how do you use it to judge test quality? {intermediate}

**In one line:** coverage measures which lines, branches, functions and statements ran during the tests; it shows what is definitely untested, but a high number does not prove the tests are good.

| Metric | Measures |
|---|---|
| Line or statement | Lines that ran |
| Branch | Both sides of each `if`, `?:`, `&&`, `??` taken |
| Function | Functions that were called |

```bash
npx vitest run --coverage
```

**How to use it well:**
- Read the report for **untested important code** (payment, auth, error handling).
- Prefer branch coverage over line coverage.
- Set a sensible floor in CI to prevent drops, not a 100% target.

**Limits:** a test can run every line without asserting anything. Coverage cannot tell you whether the assertions are meaningful; mutation testing (Stryker) checks that by changing the code and seeing if tests fail.
