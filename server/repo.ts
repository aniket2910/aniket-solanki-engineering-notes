// Where the tracker document is kept. The API only talks to this interface; the one implementation
// is Postgres (pgRepo.ts), shared by the web and desktop apps.

import type { TrackerData } from '../src/features/tracker/model/types.ts';

export interface TrackerRepo {
  /** Shown in Settings, for example "Postgres localhost:5434/notes". */
  readonly where: string;
  read(): Promise<TrackerData>;
  /** Stores `data` only if the stored revision is still `baseRev`. Returns false when it moved on. */
  write(data: TrackerData, baseRev: number): Promise<boolean>;
}
