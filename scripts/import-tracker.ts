// npm run tracker:import -- <file>: puts a tracker JSON file (a Settings backup, or an old
// data/tracker.json from before Postgres) into Postgres, for both the web and desktop apps.
// What Postgres held before is saved first as data/tracker.backup-<time>.json (data/ is git-ignored).

import { resolve } from 'node:path';
import { importTracker } from '../desktop/importTracker.ts';
import { pickRepo } from '../server/pickRepo.ts';

const source = process.argv[2];
if (!source) {
  console.error('✖ Name the file: npm run tracker:import -- data/tracker.json');
  process.exit(1);
}

try {
  const repo = await pickRepo();
  const { backup } = await importTracker(resolve(source), resolve('data'), repo);
  const now = await repo.read();
  console.log(`✔ Imported ${source} into ${repo.where}: ${now.applications.length} applications, ${now.targets.length} targets (rev ${now.rev}).`);
  if (backup) console.log(`  The previous tracker was saved as ${backup}.`);
  process.exit(0);
} catch (err) {
  console.error(`✖ ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
