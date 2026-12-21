// npm run seed:demo: fills the tracker with the made-up demo journey, so you can look around.
// Writes to the app's Postgres (DATABASE_URL, or the `docker compose up -d db` one; see server/db.ts).
// Refuses to replace a tracker that already has data unless you pass --force.

import { pickRepo } from '../server/pickRepo.ts';
import { buildDemo } from '../src/features/tracker/model/demo.ts';

const force = process.argv.includes('--force');
const repo = await pickRepo();
const current = await repo.read();

if ((current.applications.length || current.targets.length) && !force) {
  console.error(`✖ ${repo.where} already has ${current.applications.length} applications and ${current.targets.length} targets.`);
  console.error('  Export a backup from Settings first, then run: npm run seed:demo -- --force');
  process.exit(1);
}

const demo = { ...buildDemo(), rev: current.rev + 1 };
if (!(await repo.write(demo, current.rev))) {
  console.error('✖ The tracker changed while seeding. Run it again.');
  process.exit(1);
}
console.log(`✔ Demo data written to ${repo.where}: ${demo.applications.length} applications, ${demo.targets.length} targets.`);
process.exit(0);
