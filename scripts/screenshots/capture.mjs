// `npm run screenshots`: regenerates docs/screenshots/*.png from the real app, in headless Chrome.
// Starts the production server on a throwaway data folder (your own tracker is never touched),
// captures the empty-tracker screens, seeds the made-up demo data, then captures the rest.
// Desktop shots set the same `window.desktop` flag desktop/preload.ts sets in Electron, so the
// page renders exactly as it does inside the Mac app; the frame then draws the window around it.
// Pass shot names to capture only those: `node scripts/screenshots/capture.mjs home track-board`.

import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome } from './cdp.mjs';
import { frameHtml } from './frame.mjs';
import { SHOTS } from './shots.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const outDir = join(root, 'docs', 'screenshots');
const only = process.argv.slice(2);
const PORT = 5197;
const W = 1440;
const H = 900;
const OUT_WIDTH = 1200;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The server runs from a throwaway folder that links to dist/ and content/, so the tracker lands in
// its own data/tracker.json and the screens show the same path a fresh clone shows.
const work = mkdtempSync(join(tmpdir(), 'en-shots-'));
for (const dir of ['dist', 'content']) symlinkSync(join(root, dir), join(work, dir));
// A provider is set only so the AI controls (the assistant bar, the debrief button) are visible.
writeFileSync(join(work, '.env'), 'AI_PROVIDER=claude-code\n');
const env = { ...process.env, PORT: String(PORT) };
for (const key of ['DATABASE_URL', 'TRACKER_DATA_DIR', 'AI_ENV_FILE', 'NOTES_CONTENT_DIR']) delete env[key];
const node = ['--experimental-strip-types', '--no-warnings'];

function startServer() {
  const child = spawn('node', [...node, join(root, 'server/main.ts')], { cwd: work, env, stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise((resolve) => child.stdout.on('data', (d) => d.toString().includes('Engineering Notes on') && resolve(child)));
}

async function load(page, url) {
  const loaded = page.once('Page.loadEventFired');
  await page.send('Page.navigate', { url });
  await loaded;
}

async function capture(page, shot) {
  const dark = shot.theme !== 'light';
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] });
  await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const flag = shot.mode === 'desktop'
    ? await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.desktop = { isDesktop: true, platform: 'darwin' };` })
    : undefined;
  await load(page, `http://localhost:${PORT}/${shot.hash}`);
  await sleep(2500);
  if (shot.run) {
    await page.evaluate(`(() => { ${shot.run} })()`);
    await sleep(2500);
  }
  const { data: raw } = await page.send('Page.captureScreenshot', { format: 'png' });
  if (flag) await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: flag.identifier });

  // Frame it on a blank page: a browser tab for web, a Mac window for desktop.
  await page.send('Emulation.setDeviceMetricsOverride', { width: W + 80, height: H + 120, deviceScaleFactor: 1, mobile: false });
  await load(page, 'about:blank');
  const html = frameHtml({ image: `data:image/png;base64,${raw}`, mode: shot.mode, theme: shot.theme, url: `localhost:5180/${shot.label ?? shot.hash}`, width: W, height: H });
  const rect = await page.evaluate(`new Promise((done) => {
    document.open(); document.write(${JSON.stringify(html)}); document.close();
    const img = document.querySelector('img');
    const measure = () => { const r = document.querySelector('.stage').getBoundingClientRect(); done({ width: r.width, height: r.height }); };
    img.complete ? measure() : (img.onload = measure);
  })`);
  const clip = { x: 0, y: 0, width: rect.width, height: rect.height, scale: OUT_WIDTH / rect.width };
  const { data: framed } = await page.send('Page.captureScreenshot', { format: 'png', clip });
  return Buffer.from(framed, 'base64');
}

mkdirSync(outDir, { recursive: true });
const server = await startServer();
const page = await launchChrome();
const wanted = SHOTS.filter((s) => !only.length || only.includes(s.name));
try {
  for (const empty of [true, false]) {
    if (!empty) spawnSync('node', [...node, join(root, 'scripts/seed-demo.ts'), '--force'], { cwd: work, env, stdio: 'inherit' });
    for (const shot of wanted.filter((s) => !!s.empty === empty)) {
      writeFileSync(join(outDir, `${shot.name}.png`), await capture(page, shot));
      console.log(`✔ docs/screenshots/${shot.name}.png`);
    }
  }
} finally {
  page.close();
  server.kill();
  rmSync(work, { recursive: true, force: true });
}
