import { isoToday } from '../model/empty';
import { parseTracker } from '../model/validate';
import { getTracker, replaceAll } from './useTracker';

/** Downloads everything as one JSON file. */
export function exportTracker() {
  const { data } = getTracker();
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `tracker-backup-${isoToday()}.json` });
  a.click();
  URL.revokeObjectURL(url);
}

/** Replaces everything with a backup file. Returns a message for the user. */
export async function importTracker(file: File): Promise<string> {
  try {
    const data = parseTracker(JSON.parse(await file.text()));
    if (!data) return 'That file is not a tracker backup.';
    replaceAll(data);
    return `Restored ${data.applications.length} applications and ${data.targets.length} targets.`;
  } catch {
    return 'That file could not be read as JSON.';
  }
}
