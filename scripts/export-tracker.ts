// npm run tracker:export [-- <file>]: writes the tracker from Postgres to a JSON backup file, the
// same format Settings › Export backup gives. npm run tracker:import brings one back.
// The default output is tracker-export.json in the current folder. Refuses to overwrite an existing file.

import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pickRepo } from '../server/pickRepo.ts';

const out = resolve(process.argv[2] ?? 'tracker-export.json');
if (existsSync(out)) {
  console.error(`✖ ${out} already exists. Pass another file name: npm run tracker:export -- <file>`);
  process.exit(1);
}

const repo = await pickRepo();
const data = await repo.read();
await writeFile(out, `${JSON.stringify(data, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
console.log(`✔ Exported ${repo.where} to ${out}: ${data.applications.length} applications, ${data.targets.length} targets.`);
process.exit(0);
