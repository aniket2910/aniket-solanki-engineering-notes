// File › Import tracker.json…: brings a tracker backup (or an old data/tracker.json) into Postgres,
// kept free of Electron so it can be tested with plain Node. The dialogs live in menu.ts.
// The server reads Postgres on every request, so after the write a window reload shows it, and the
// web app shows it too on its next focus.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TrackerRepo } from '../server/repo.ts';
import type { TrackerData } from '../src/features/tracker/model/types.ts';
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
 * Saves what Postgres holds now as tracker.backup-<time>.json in `backupDir` (when it has anything),
 * then stores the imported document there. Its revision is moved past the current one, so a save
 * still in flight from either app (based on the old revision) is refused instead of overwriting it.
 * Returns the backup's path, or undefined when there was nothing to back up.
 */
export async function importTracker(source: string, backupDir: string, repo: TrackerRepo, now = new Date()): Promise<{ backup?: string }> {
  const checked = await checkTrackerFile(source);
  if (!checked.ok || !checked.raw) throw new Error(checked.message);
  const current = await repo.read();

  let backup: string | undefined;
  if (current.rev > 0 || current.applications.length || current.targets.length) {
    await mkdir(backupDir, { recursive: true });
    backup = join(backupDir, `tracker.backup-${stamp(now)}.json`);
    await writeFile(backup, `${JSON.stringify(current, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
  }

  const importedRev = typeof checked.raw.rev === 'number' ? checked.raw.rev : 0;
  const next = parseTracker({ ...checked.raw, rev: Math.max(importedRev, current.rev) + 1 }) as TrackerData;
  if (!(await repo.write(next, current.rev))) throw new Error('The tracker changed while importing. Try again.');
  return { backup };
}
