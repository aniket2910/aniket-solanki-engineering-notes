// The screens `npm run screenshots` captures into docs/screenshots/.
// mode: 'web' is framed as a browser tab, 'desktop' as the Mac app window (with the desktop preload).
// empty: true captures before the demo data is seeded, to show what a fresh clone looks like.
// label: what the address bar shows, when run moves to a page whose address changes per seed.
// run: JavaScript run in the page after it loads (open a dialog, click a tab), then it waits again.

const firstApp = `[...document.querySelectorAll('a[href^="#/track/app/"]')]
  .find((a) => /interview|offer/i.test(a.textContent))?.getAttribute('href')`;

/** Clicks the button or range with exactly this text. */
const click = (text) => `[...document.querySelectorAll('button, [role=radio]')].find((b) => b.textContent.trim() === '${text}').click();`;
/** Puts the section with this heading at the top, under the bar. */
const scrollTo = (text) => `const h = [...document.querySelectorAll('h2, h3')].find((x) => x.textContent.trim().startsWith('${text}'));
  scrollTo(0, h.getBoundingClientRect().top + scrollY - 90);`;

/** Puts the page's nth interactive explainer at the top, under the menu and the path bar, then runs `then`. */
const scrollToWidget = (n, then = '') => `const w = document.querySelectorAll('.widget')[${n}];
  scrollTo(0, w.getBoundingClientRect().top + scrollY - 130); ${then}`;

/** In a playground problem: picks the cause, runs `then`, and moves the time to the end of the run. */
const playHerd = (then = '') => `${click('Many items expire together')} ${then}
  setTimeout(() => document.querySelector('input[aria-valuetext="0.0 s"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })), 300);`;

export const SHOTS = [
  { name: 'track-empty', hash: '#/track', mode: 'web', empty: true },
  { name: 'home-empty', hash: '#/', mode: 'web', empty: true },
  { name: 'desktop-track-empty', hash: '#/track', mode: 'desktop', empty: true },

  { name: 'home', hash: '#/', mode: 'web', run: click('1Y') },
  { name: 'home-practice', hash: '#/', mode: 'web', run: scrollTo('What you work on') },
  { name: 'home-accounts', hash: '#/', mode: 'web', run: click('Coding accounts') },
  { name: 'journey-medals', hash: '#/me/journey', mode: 'web', run: scrollTo('Medals') },
  { name: 'plan-today', hash: '#/plan', mode: 'web' },
  { name: 'plan-setup', hash: '#/plan/setup', mode: 'web', run: `scrollTo(0, 330); document.querySelector('main [aria-haspopup=dialog]')?.click();` },
  { name: 'plan-levels', hash: '#/plan/levels', mode: 'web' },
  { name: 'plan-session', hash: '#/plan/session/theory', mode: 'web' },
  { name: 'plan-tests', hash: '#/plan/tests', mode: 'web' },
  { name: 'low-level-design', hash: '#/read/low-level-design/classic-problems', mode: 'web' },

  { name: 'read', hash: '#/read', mode: 'web' },
  { name: 'path-bar', hash: '#/read/system-design/fundamentals/caching', mode: 'web', run: `document.querySelector('[aria-label="Pages beside Fundamentals"]').click();` },
  { name: 'dsa-home', hash: '#/read/dsa', mode: 'web' },
  { name: 'dsa-concept', hash: '#/read/dsa/concept/time-complexity', mode: 'web' },
  { name: 'dsa-problem', hash: '#/read/dsa/best-time-to-buy-and-sell-stock', mode: 'web' },
  { name: 'dsa-cheatsheet', hash: '#/read/dsa/cheatsheet', mode: 'web' },
  { name: 'system-design-home', hash: '#/read/system-design', mode: 'web' },
  { name: 'system-design-topic', hash: '#/read/system-design/fundamentals', mode: 'web' },
  { name: 'system-design-system', hash: '#/read/system-design/systems/ride-booking/design', mode: 'web' },
  { name: 'system-design-canvas', hash: '#/read/system-design/canvas', mode: 'web' },
  {
    name: 'playground-herd',
    hash: '#/read/system-design/playground/thundering-herd',
    mode: 'web',
    // Points at the chart where the errors start, so the system above it shows that moment.
    run: `${playHerd()} setTimeout(() => {
      const lab = document.querySelector('[aria-label=Simulator]'); scrollTo(0, lab.getBoundingClientRect().top + scrollY - 110);
      const chart = lab.querySelector('svg[role=img]'); const r = chart.getBoundingClientRect();
      chart.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + 44 + (r.width - 52) * 0.42, clientY: r.top + 40, bubbles: true })); }, 900);`,
  },
  {
    name: 'playground-fix',
    hash: '#/read/system-design/playground/thundering-herd',
    mode: 'web',
    run: `${playHerd("document.querySelector('main input[type=checkbox]').click();")} setTimeout(() => {
      const chart = document.querySelector('[aria-label=Simulator] figure'); scrollTo(0, chart.getBoundingClientRect().top + scrollY - 120); }, 900);`,
  },
  { name: 'questions-subject', hash: '#/read/javascript', mode: 'web' },
  { name: 'questions-section', hash: '#/read/react/hooks', mode: 'web' },
  { name: 'ai-course', hash: '#/read/ai-engineer', mode: 'web' },
  { name: 'ai-tokenizer', hash: '#/read/ai-engineer/secret-language-of-llms', mode: 'web', run: scrollToWidget(0, click('Convert to tokens')) },
  { name: 'dbms-subject', hash: '#/read/dbms', mode: 'web' },
  { name: 'dbms-normalization', hash: '#/read/dbms/normalization', mode: 'web', run: scrollToWidget(0, click('1NF: one value in each cell')) },
  { name: 'dbms-isolation', hash: '#/read/dbms/concurrency-control', mode: 'web', run: scrollToWidget(0) },
  { name: 'dbms-join', hash: '#/read/dbms/joins-grouping-schema-changes', mode: 'web', run: scrollToWidget(0, click('LEFT')) },
  {
    name: 'search',
    hash: '#/read',
    mode: 'web',
    run: `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true }));
      setTimeout(() => { const i = document.querySelector('input'); if (i) { i.focus();
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        set.call(i, 'closure'); i.dispatchEvent(new Event('input', { bubbles: true })); } }, 400);`,
  },

  { name: 'track-board', hash: '#/track', mode: 'web' },
  { name: 'track-application', hash: '#/track', label: '#/track/app/…', mode: 'web', run: `location.hash = ${firstApp}` },
  { name: 'track-targets', hash: '#/track/targets', mode: 'web' },
  { name: 'track-insights', hash: '#/track/insights', mode: 'web' },
  { name: 'track-journal', hash: '#/me/experience', mode: 'web' },
  { name: 'track-resume', hash: '#/me/resume', label: '#/me/resume', mode: 'web', run: `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'New resume').click();` },
  { name: 'settings', hash: '#/settings', mode: 'web' },

  { name: 'desktop-read', hash: '#/read/dsa/best-time-to-buy-and-sell-stock', mode: 'desktop' },
  { name: 'desktop-track', hash: '#/track', mode: 'desktop' },
  { name: 'desktop-system-design', hash: '#/read/system-design/systems/ride-booking/design', mode: 'desktop' },
  { name: 'desktop-light', hash: '#/read/javascript', mode: 'desktop', theme: 'light' },

  // Last, because it deletes a demo entry to show the message that offers to undo it.
  { name: 'undo', hash: '#/me/experience', mode: 'web', run: `window.confirm = () => true; document.querySelector('main button[aria-label^="Delete"]').click();` },
];
