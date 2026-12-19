// `npm run desktop:dev`: the Vite dev server (with the tracker and AI APIs, as in `npm run dev`)
// plus an Electron window pointed at it. React hot reload works as usual. Closing the app stops both.
// Extra arguments go to Electron, for example `npm run desktop:dev -- --remote-debugging-port=9222`.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import electron from 'electron';
import { createServer } from 'vite';
import { buildDesktop } from './build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

await buildDesktop();
const vite = await createServer({ root });
await vite.listen();
const url = vite.resolvedUrls?.local[0];
if (!url) throw new Error('Vite did not report a local URL');
console.log(`Vite on ${url}, opening Electron`);

const child = spawn(electron, [root, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, DESKTOP_DEV_URL: url } });
child.on('close', async (code) => {
  await vite.close();
  process.exit(code ?? 0);
});
