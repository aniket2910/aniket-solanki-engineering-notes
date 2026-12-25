// Hardening from Electron's security checklist, applied once for every window and web contents:
// no permissions unless listed, no <webview>, no new windows, no navigation away from the app.
// (contextIsolation, sandbox and nodeIntegration: false are set per window in window.ts.)

import { app, session, shell, type WebContents } from 'electron';

/** What the page needs: writing to the clipboard (copy buttons) and notifications (Job Scout's daily run). Camera, mic, location… are denied. */
const ALLOWED = new Set(['clipboard-sanitized-write', 'notifications']);

const isWeb = (url: string) => /^https?:\/\//i.test(url);
const sameOrigin = (url: string, origin: string) => {
  try {
    return new URL(url).origin === origin;
  } catch {
    return false;
  }
};

/** Links that leave the app open in the default browser; anything else is blocked. */
function guard(contents: WebContents, origin: () => string) {
  contents.setWindowOpenHandler(({ url }) => {
    if (isWeb(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event, url) => {
    if (sameOrigin(url, origin())) return;
    event.preventDefault();
    if (isWeb(url)) void shell.openExternal(url);
  });
  contents.on('will-attach-webview', (event) => event.preventDefault());
}

/** Call once before any window opens. `origin` is where the app is served, known once the server is up. */
export function harden(origin: () => string) {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, done) => done(ALLOWED.has(permission)));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => ALLOWED.has(permission));
  app.on('web-contents-created', (_e, contents) => guard(contents, origin));
}
