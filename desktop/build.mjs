// Compiles the Electron main process (with the shared server code it starts) and the preload from
// TypeScript into desktop/out/. Main is an ES module; the preload is CommonJS because sandboxed
// preloads must be. npm packages are bundled in too, so the packaged app ships no node_modules.
import { build } from 'esbuild';
import { rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out');

// Some bundled packages are CommonJS and call require(); an ES module has none, so make one.
const requireShim = "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);";

export async function buildDesktop() {
  // Minified and tree-shaken: less for V8 to parse and hold at start-up. Source maps sit beside the
  // files for stack traces and are left out of the packaged app (electron-builder.yml).
  const common = { bundle: true, platform: 'node', target: 'node22', sourcemap: 'linked', minify: true, treeShaking: true, external: ['electron', 'pg-native'], logLevel: 'warning' };
  await rm(out, { recursive: true, force: true });
  await Promise.all([
    // Split, so code behind a dynamic import (the Anthropic SDK) is its own file, read only when used.
    build({ ...common, entryPoints: { main: join(here, 'main.ts') }, outdir: out, splitting: true, format: 'esm', outExtension: { '.js': '.mjs' }, chunkNames: 'chunks/[name]-[hash]', banner: { js: requireShim } }),
    build({ ...common, entryPoints: [join(here, 'preload.ts')], outfile: join(out, 'preload.cjs'), format: 'cjs' }),
  ]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildDesktop();
  console.log('✔ desktop/out built');
}
