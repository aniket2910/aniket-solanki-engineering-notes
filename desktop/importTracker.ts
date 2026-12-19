// File › Import tracker.json…: the file work behind the menu item, kept free of Electron so it can
// be tested with plain Node. The dialogs live in menu.ts.
// fileRepo (server/repo.ts) reads tracker.json from disk on every request and keeps nothing in
// memory, so once the file is replaced a window reload is all the app needs to show it.

import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseTracker } from '../src/features/tracker/model/validate.ts';

export interface ImportCheck {
  ok: boolean;
  /** Why the file was refused, or a one-line summary of what it holds. */
  message: string;
}

/** Reads and checks a chosen file. Returns the parsed JSON when it is tracker data. */
export async function checkTrackerFile(path: string): Promise<ImportCheck & { raw?: Record<string, unknown> }> {
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path, 'utf8'));
  } catch (err) {
    return { ok: false, message: `Could not read it as JSON: ${err instanceof Error ? err.message : String(err)}` };
  }
  const data = parseTracker(raw);
  if (!data) return { ok: false, message: 'This JSON is not a tracker file (expected the format saved in tracker.json).' };
  return {
    ok: true,
    raw: raw as Record<string, unknown>,
    message: `${data.applications.length} applications and ${data.targets.length} targets.`,
  };
}

const stamp = (d: Date) => d.toISOString().replace(/[:.]/g, '-');

/**
 * Backs up the current tracker.json (if any) as tracker.backup-<time>.json, then writes the
 * imported document in its place. Its revision is moved past the current one, so a save still in
 * flight from the window (based on the old revision) is refused instead of overwriting the import.
 * Returns the backup's path, or undefined when there was nothing to back up.
 */
export async function importTracker(source: string, dataDir: string, now = new Date()): Promise<{ backup?: string }> {
  const checked = await checkTrackerFile(source);
  if (!checked.ok || !checked.raw) throw new Error(checked.message);
  await mkdir(dataDir, { recursive: true });
  const file = join(dataDir, 'tracker.json');

  let backup: string | undefined;
  let currentRev = 0;
  try {
    const current = parseTracker(JSON.parse(await readFile(file, 'utf8')));
    currentRev = current?.rev ?? 0;
  } catch {
    // Missing or unreadable: nothing to compare revisions with. It is still backed up below if present.
  }
  try {
    backup = join(dataDir, `tracker.backup-${stamp(now)}.json`);
    await copyFile(file, backup);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    backup = undefined;
  }

  const importedRev = typeof checked.raw.rev === 'number' ? checked.raw.rev : 0;
  const next = { ...checked.raw, rev: Math.max(importedRev, currentRev) + 1 };
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  await rename(tmp, file);
  return { backup };
}
