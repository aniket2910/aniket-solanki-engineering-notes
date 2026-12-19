import { join, resolve } from 'node:path';
import { fileRepo, type TrackerRepo } from './repo.ts';

/** Postgres when DATABASE_URL is set, otherwise data/tracker.json (or TRACKER_DATA_DIR). */
export async function pickRepo(): Promise<TrackerRepo> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { pgRepo } = await import('./pgRepo.ts');
    return pgRepo(url);
  }
  const custom = process.env.TRACKER_DATA_DIR;
  const dir = custom ?? resolve('data');
  return fileRepo(dir, custom ? join(dir, 'tracker.json') : 'data/tracker.json');
}
