import { retrying } from './db.ts';
import { pgRepo } from './pgRepo.ts';
import type { TrackerRepo } from './repo.ts';

/** The tracker in Postgres. A failed connection is retried on the next call, not kept. */
export const trackerRepo: () => Promise<TrackerRepo> = retrying(() => pgRepo());

/** For scripts: connects once and fails with a readable message. */
export const pickRepo = () => trackerRepo();
