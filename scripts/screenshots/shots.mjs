// The screens `npm run screenshots` captures into docs/screenshots/.
// mode: 'web' is framed as a browser tab, 'desktop' as the Mac app window (with the desktop preload).
// empty: true captures before the demo data is seeded, to show what a fresh clone looks like.
// label: what the address bar shows, when run moves to a page whose address changes per seed.
// run: JavaScript run in the page after it loads (open a dialog, click a tab), then it waits again.

const firstApp = `[...document.querySelectorAll('a[href^="#/track/app/"]')]
  .find((a) => /interview|offer/i.test(a.textContent))?.getAttribute('href')`;

export const SHOTS = [
  { name: 'track-empty', hash: '#/track', mode: 'web', empty: true },
  { name: 'desktop-track-empty', hash: '#/track', mode: 'desktop', empty: true },

  { name: 'read', hash: '#/read', mode: 'web' },
  { name: 'dsa-home', hash: '#/read/dsa', mode: 'web' },
  { name: 'dsa-concept', hash: '#/read/dsa/concept/time-complexity', mode: 'web' },
  { name: 'dsa-problem', hash: '#/read/dsa/best-time-to-buy-and-sell-stock', mode: 'web' },
  { name: 'dsa-cheatsheet', hash: '#/read/dsa/cheatsheet', mode: 'web' },
  { name: 'system-design-home', hash: '#/read/system-design', mode: 'web' },
  { name: 'system-design-topic', hash: '#/read/system-design/fundamentals', mode: 'web' },
  { name: 'system-design-system', hash: '#/read/system-design/systems/ride-booking/design', mode: 'web' },
  { name: 'system-design-canvas', hash: '#/read/system-design/canvas', mode: 'web' },
  { name: 'questions-subject', hash: '#/read/javascript', mode: 'web' },
  { name: 'questions-section', hash: '#/read/react/hooks', mode: 'web' },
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
];
