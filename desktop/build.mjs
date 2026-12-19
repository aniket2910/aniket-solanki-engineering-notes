// Compiles the Electron main process (with the shared server code it starts) and the preload from
// TypeScript into desktop/out/. Main is an ES module; the preload is CommonJS because sandboxed
// preloads must be. npm packages are bundled in too, so the packaged app ships no node_modules.
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out');

/** The desktop app never uses Postgres, so its modules are swapped for a stub and `pg` is not needed. */
const noPostgres = {
  name: 'no-postgres',
  setup(b) {
    b.onResolve({ filter: /\/pg(Repo|Vectors)\.ts$/ }, () => ({ path: join(here, 'noPostgres.ts') }));
  },
};

// Some bundled packages are CommonJS and call require(); an ES module has none, so make one.
const requireShim = "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);";

export async function buildDesktop() {
  const common = { bundle: true, platform: 'node', target: 'node22', sourcemap: 'linked', external: ['electron'], logLevel: 'warning' };
  await Promise.all([
    build({ ...common, entryPoints: [join(here, 'main.ts')], outfile: join(out, 'main.mjs'), format: 'esm', banner: { js: requireShim }, plugins: [noPostgres] }),
    build({ ...common, entryPoints: [join(here, 'preload.ts')], outfile: join(out, 'preload.cjs'), format: 'cjs' }),
  ]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildDesktop();
  console.log('✔ desktop/out built');
}
