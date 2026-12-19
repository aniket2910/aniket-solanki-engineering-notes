// The Electron main process: one window showing the app. The UI and API are the same code as the
// web version; this file only adds what a Mac app needs (window, menu, link handling).
// With DESKTOP_DEV_URL (desktop/dev.mjs) it loads the Vite dev server; otherwise it starts the
// shared server from server/app.ts on a free local port, with data in Application Support.

import { app, BrowserWindow, dialog, nativeTheme, shell } from 'electron';
import type { Server } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../server/app.ts';
import { setMenu } from './menu.ts';
import { appPaths, useDesktopStorage } from './paths.ts';
import { loadShellPath } from './shellPath.ts';
import { keepBounds, savedBounds } from './windowState.ts';

const here = dirname(fileURLToPath(import.meta.url));
const devUrl = process.env.DESKTOP_DEV_URL;
let server: Server | undefined;

const isWeb = (url: string) => /^https?:\/\//i.test(url);
const sameApp = (url: string, appUrl: string) => new URL(url).origin === new URL(appUrl).origin;

function createWindow(appUrl: string) {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    ...savedBounds(),
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: 'Engineering Notes',
    // Native Mac look: no title bar, traffic lights inset into the app's 52px header (Shell.tsx),
    // vertically centred on it. The header is the drag area (src/app/desktop.css).
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 19 },
    // Matches --bg in tokens.css, so there is no white flash before the page paints.
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0b0b0b' : '#fbfbfa',
    webPreferences: {
      preload: join(here, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  keepBounds(win);

  // Links that leave the app open in the default browser, never inside this window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isWeb(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (sameApp(url, appUrl)) return;
    event.preventDefault();
    if (isWeb(url)) void shell.openExternal(url);
  });

  win.once('ready-to-show', () => win.show());
  void win.loadURL(appUrl);
  return win;
}

/** The address to load, and the folder the tracker is kept in (for File › Open Data Folder). */
async function start(): Promise<{ url: string; dataDir: string }> {
  const paths = appPaths();
  if (devUrl) return { url: devUrl, dataDir: paths.devData };
  useDesktopStorage(paths.data);
  const running = await startServer({ port: 0, host: '127.0.0.1', distDir: paths.dist, contentDir: paths.content });
  server = running.server;
  console.log(`Engineering Notes on ${running.url}, tracker in ${(await running.repo).where}`);
  return { url: running.url, dataDir: paths.data };
}

if (!app.requestSingleInstanceLock()) app.quit();

app.whenReady().then(async () => {
  try {
    await loadShellPath();
    const { url, dataDir } = await start();
    setMenu(dataDir);
    let win = createWindow(url);

    // A second launch focuses the window that is already open.
    app.on('second-instance', () => {
      if (win.isMinimized()) win.restore();
      win.focus();
    });
    // Mac apps stay running with no window; clicking the Dock icon opens one again.
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) win = createWindow(url);
    });
  } catch (err) {
    dialog.showErrorBox('Engineering Notes could not start', err instanceof Error ? err.message : String(err));
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => server?.close());
