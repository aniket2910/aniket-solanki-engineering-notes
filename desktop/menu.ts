// The macOS menu bar. Without an Edit menu, Cmd+C, Cmd+V, Cmd+Z and Cmd+A do nothing in an
// Electron window, so the standard roles are always present.

import { BrowserWindow, dialog, Menu, shell, type MenuItemConstructorOptions } from 'electron';
import { basename } from 'node:path';
import { trackerRepo } from '../server/pickRepo.ts';
import { checkTrackerFile, importTracker } from './importTracker.ts';

const PICK: Electron.OpenDialogOptions = { title: 'Import tracker.json', properties: ['openFile'], filters: [{ name: 'Tracker JSON', extensions: ['json'] }] };

/** File › Import tracker.json…: pick a file, confirm, back up and replace, then reload the window. */
async function importFlow(dataDir: string) {
  const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0];
  const show = (opts: Electron.MessageBoxOptions) => (win ? dialog.showMessageBox(win, opts) : dialog.showMessageBox(opts));
  const picked = await (win ? dialog.showOpenDialog(win, PICK) : dialog.showOpenDialog(PICK));
  const source = picked.filePaths[0];
  if (picked.canceled || !source) return;

  const checked = await checkTrackerFile(source);
  if (!checked.ok) return void (await show({ type: 'error', message: `Cannot import ${basename(source)}`, detail: checked.message }));
  const answer = await show({
    type: 'warning',
    message: `Replace your tracker with ${basename(source)}?`,
    detail: `It holds ${checked.message}

This replaces the tracker in Postgres for both the desktop and web apps. The current one is saved as a backup file in the data folder first.`,
    buttons: ['Import', 'Cancel'],
    defaultId: 0,
    cancelId: 1,
  });
  if (answer.response !== 0) return;

  try {
    const { backup } = await importTracker(source, dataDir, await trackerRepo());
    win?.webContents.reload();
    await show({ type: 'info', message: 'Tracker imported', detail: backup ? `The previous tracker was saved as ${basename(backup)}.` : 'There was no previous tracker to back up.' });
  } catch (err) {
    await show({ type: 'error', message: 'Import failed', detail: err instanceof Error ? err.message : String(err) });
  }
}


/** `dataDir` is the folder File › Open Data Folder shows in Finder. */
export function setMenu(dataDir: string) {
  const template: MenuItemConstructorOptions[] = [
    { role: 'appMenu' },
    {
      label: 'File',
      submenu: [
        { label: 'Open Data Folder', accelerator: 'CmdOrCtrl+Shift+D', click: () => void shell.openPath(dataDir) },
        { label: 'Import tracker.json…', click: () => void importFlow(dataDir) },
        { type: 'separator' },
        { role: 'close' },
      ],
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
