// The one app window: a native Mac look, the saved size and position, and recovery if the page crashes.

import { BrowserWindow, nativeTheme } from 'electron';
import { join } from 'node:path';
import { keepBounds, savedBounds } from './windowState.ts';

export function createWindow(appUrl: string, preloadDir: string): BrowserWindow {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    ...savedBounds(),
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: 'Engineering Notes',
    // No title bar: the traffic lights sit inset in the app's 52px header (Shell.tsx), which is
    // also the drag area (src/app/desktop.css).
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 19 },
    // Matches --bg in tokens.css, so there is no white flash before the page paints.
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0b0b0b' : '#fbfbfa',
    webPreferences: {
      preload: join(preloadDir, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // A hidden window stops its timers and animations, so it costs no CPU in the background.
      backgroundThrottling: true,
    },
  });
  keepBounds(win);

  // If the page process dies (out of memory, a GPU fault), load it again instead of leaving a blank
  // window. Twice in a minute means something is really wrong, so stop rather than loop.
  let crashes: number[] = [];
  win.webContents.on('render-process-gone', (_e, details) => {
    if (details.reason === 'clean-exit') return;
    crashes = [...crashes.filter((t) => Date.now() - t < 60_000), Date.now()];
    console.error(`The page process stopped (${details.reason}).`);
    if (crashes.length < 2 && !win.isDestroyed()) void win.loadURL(appUrl);
  });

  win.once('ready-to-show', () => win.show());
  void win.loadURL(appUrl);
  return win;
}
