// Remembers the window's size and position between launches, in window.json in the data folder.

import { app, screen, type BrowserWindow, type Rectangle } from 'electron';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const file = () => join(app.getPath('userData'), 'window.json');

const overlaps = (b: Rectangle, a: Rectangle) => b.x < a.x + a.width && b.x + b.width > a.x && b.y < a.y + a.height && b.y + b.height > a.y;

/** The last bounds, or only the last size when that spot is on a display that is no longer connected. */
export function savedBounds(): Partial<Rectangle> {
  try {
    const b = JSON.parse(readFileSync(file(), 'utf8')) as Rectangle;
    if (![b.x, b.y, b.width, b.height].every(Number.isFinite)) return {};
    const visible = screen.getAllDisplays().some((d) => overlaps(b, d.workArea));
    return visible ? b : { width: b.width, height: b.height };
  } catch {
    return {};
  }
}

export function keepBounds(win: BrowserWindow) {
  win.on('close', () => {
    try {
      mkdirSync(app.getPath('userData'), { recursive: true });
      writeFileSync(file(), JSON.stringify(win.getNormalBounds()));
    } catch {
      // Not worth failing a quit over.
    }
  });
}
