// Runs before the page, in a sandbox. Exposes only a flag so the UI can tell it is in the desktop
// app (for example to hide voice, which Electron's Chromium cannot do). No Node APIs reach the page.

import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  platform: process.platform,
});
