// Where the desktop app finds the built UI and the notes, and where it keeps your data.

import { app } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repo when running from source (main.mjs is in desktop/out/), the .app's Resources when packaged. */
const root = app.isPackaged ? process.resourcesPath : join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const appPaths = () => ({
  dist: join(root, 'dist'),
  content: join(root, 'content'),
  /** ~/Library/Application Support/Engineering Notes */
  data: app.getPath('userData'),
  /** Where `npm run dev` keeps the tracker, used by desktop:dev. */
  devData: process.env.TRACKER_DATA_DIR ?? join(root, 'data'),
});

/**
 * Points the shared server at the desktop data folder: tracker.json, vectors.json and the AI
 * settings in .env. Postgres is never used here, even if DATABASE_URL is set in your shell.
 * Must run before startServer(), which reads these when it starts.
 */
export function useDesktopStorage(dataDir: string) {
  process.env.TRACKER_DATA_DIR = dataDir;
  process.env.AI_ENV_FILE = join(dataDir, '.env');
  delete process.env.DATABASE_URL;
}
