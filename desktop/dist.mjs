// `npm run desktop:dist`: packages the app with electron-builder, then copies the .dmg into release/.
// The .app is built in a temp folder outside the repo: this repo sits on an iCloud-synced Desktop,
// iCloud adds extended attributes to files there, and codesign refuses any file that has them
// ("resource fork, Finder information, or similar detritus not allowed").
import { copyFile, mkdir, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'electron-builder';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const work = join(tmpdir(), 'engineering-notes-release');
const release = join(root, 'release');

await rm(work, { recursive: true, force: true });
await build({
  projectDir: root,
  mac: [],
  publish: 'never',
  // Everything from the yml, with the output folder moved out of iCloud.
  config: { extends: join(root, 'desktop', 'electron-builder.yml'), directories: { output: work, buildResources: 'desktop' } },
});

await mkdir(release, { recursive: true });
for (const name of await readdir(work)) {
  if (!name.endsWith('.dmg')) continue;
  await copyFile(join(work, name), join(release, name));
  console.log(`✔ release/${name}`);
}
console.log(`  The unpacked app is in ${join(work, 'mac-arm64')}`);
