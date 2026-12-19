// Where the tracker document is kept. The API only talks to this interface: a JSON file by default,
// Postgres when DATABASE_URL is set (pgRepo.ts).

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { emptyTracker } from '../src/features/tracker/model/empty.ts';
import { parseTracker } from '../src/features/tracker/model/validate.ts';
import type { TrackerData } from '../src/features/tracker/model/types.ts';

export interface TrackerRepo {
  /** Shown in Settings, for example "data/tracker.json". */
  readonly where: string;
  read(): Promise<TrackerData>;
  /** Stores `data` only if the stored revision is still `baseRev`. Returns false when it moved on. */
  write(data: TrackerData, baseRev: number): Promise<boolean>;
}

/** One JSON file. Writes go to a temp file first and are renamed into place, so a crash never leaves half a file. */
export function fileRepo(dir: string, label = 'data/tracker.json'): TrackerRepo {
  const file = join(dir, 'tracker.json');
  return {
    where: label,
    async read() {
      try {
        return parseTracker(JSON.parse(await readFile(file, 'utf8'))) ?? emptyTracker();
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === 'ENOENT') return emptyTracker();
        throw err;
      }
    },
    // One process owns the file and the API serialises writes, so the revision check happens there.
    async write(data) {
      await mkdir(dir, { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
      await rename(tmp, file);
      return true;
    },
  };
}
