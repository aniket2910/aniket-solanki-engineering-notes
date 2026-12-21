// Where the desktop app finds the built UI and the notes, and where it keeps your data.

import { app } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repo when running from source (main.mjs is in desktop/out/), the .app's Resources when packaged. */
const root = app.isPackaged ? process.resourcesPath : join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const appPaths = () => ({
  dist: join(root, 'dist'),
  content: join(root, 'content'),
  /** The app icon as a PNG, for the Dock when running from source (a packaged app uses icon.icns). */
  icon: join(root, 'desktop', 'icon.png'),
  /** ~/Library/Application Support/Engineering Notes */
  data: app.getPath('userData'),
});

/**
 * Points the shared server at the desktop's settings file (.env in Application Support). The data
 * itself is in Postgres, the same database the web app uses: DATABASE_URL from that .env, or the
 * `docker compose up -d db` Postgres on this machine (server/db.ts). Must run before startServer().
 */
export function useDesktopStorage(dataDir: string) {
  process.env.AI_ENV_FILE = join(dataDir, '.env');
}
