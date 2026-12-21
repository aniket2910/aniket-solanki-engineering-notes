// The Electron main process, as a composition root: it wires the parts and owns the app's lifecycle.
//   security.ts  permissions, navigation and new-window rules
//   port.ts      the shared server (server/app.ts) on a port that stays the same between launches
//   window.ts    the one window
//   menu.ts      the menu bar
// The UI and API are the same code as the web app, and the data is in the same Postgres.
// With DESKTOP_DEV_URL (desktop/dev.mjs) it opens the Vite dev server instead of starting its own.

import { app, BrowserWindow, dialog, nativeImage } from 'electron';
import type { Server } from 'node:http';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDb } from '../server/db.ts';
import { setMenu } from './menu.ts';
import { appPaths, useDesktopStorage } from './paths.ts';
import { startOnStablePort } from './port.ts';
import { harden } from './security.ts';
import { loadShellPath } from './shellPath.ts';
import { createWindow } from './window.ts';

const here = dirname(fileURLToPath(import.meta.url));
let server: Server | undefined;
let origin = '';

/** The address to load: the Vite dev server, or the shared server started here. */
async function start(): Promise<string> {
  const devUrl = process.env.DESKTOP_DEV_URL;
  if (devUrl) return devUrl;
  const paths = appPaths();
  useDesktopStorage(paths.data);
  const running = await startOnStablePort({ host: '127.0.0.1', distDir: paths.dist, contentDir: paths.content });
  server = running.server;
  // Postgres may not be up yet: the window still opens, says why, and retries on the next request.
  running.repo.then(
    (r) => console.log(`Engineering Notes on ${running.url}, tracker in ${r.where}`),
    (err: unknown) => console.error(`Tracker storage failed: ${err instanceof Error ? err.message : String(err)}`),
  );
  return running.url;
}

/** From source, macOS shows the stock Electron binary's icon in the Dock, so set ours. */
function setDevDockIcon() {
  if (app.isPackaged || process.platform !== 'darwin') return;
  const icon = nativeImage.createFromPath(appPaths().icon);
  if (!icon.isEmpty()) app.dock?.setIcon(icon);
}

async function ready() {
  harden(() => origin);
  setDevDockIcon();
  // Only the AI features need your shell's PATH (to find `claude` and `ollama`), and only later,
  // so it loads alongside start-up instead of holding the window back.
  void loadShellPath();
  const url = await start();
  origin = new URL(url).origin;
  setMenu(appPaths().data);
  const win = createWindow(url, here);
  // A second launch (Dock, Spotlight, `npm run desktop` again) focuses this window.
  app.on('second-instance', () => {
    if (win.isMinimized()) win.restore();
    win.focus();
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.whenReady().then(ready).catch((err: unknown) => {
    dialog.showErrorBox('Engineering Notes could not start', err instanceof Error ? err.message : String(err));
    app.quit();
  });

  // One window is the whole app, so closing it quits, on macOS too (as System Settings and Calculator
  // do). Staying alive without a window kept the server, the database pool and Chromium in memory,
  // and reopened a window whenever the app was switched to.
  app.on('window-all-closed', () => app.quit());

  // Stop taking requests, then close the database connections, then exit.
  let closing = false;
  app.on('before-quit', (event) => {
    if (closing) return;
    closing = true;
    event.preventDefault();
    server?.close();
    void closeDb().finally(() => app.exit(0));
  });

  // Should a window be closed some other way while the app stays up, open one again on activate.
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && origin && createWindow(origin, here));
}
