#!/usr/bin/env node
// House rules for app code in src/, server/ and desktop/ (content/ is data and is exempt):
//   1. No file over MAX_LINES lines. Split by responsibility instead.
//   2. No inline styles (style={...}). Style with Tailwind classes and design tokens.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_LINES = 120;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (/\.(tsx?|css)$/.test(name)) yield path;
  }
}

const problems = [];
for (const file of [...walk(join(root, 'src')), ...walk(join(root, 'server')), ...walk(join(root, 'desktop'))]) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n').length;
  const name = relative(root, file);
  if (lines > MAX_LINES) problems.push(`${name}: ${lines} lines (max ${MAX_LINES})`);
  if (/\.tsx$/.test(file) && /\bstyle=\{/.test(text)) problems.push(`${name}: inline style, use classes`);
}

if (problems.length) {
  console.error(`✖ ${problems.length} problem(s) in src/, server/ and desktop/:\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}
console.log(`✔ src/, server/ and desktop/ files are ≤ ${MAX_LINES} lines with no inline styles`);
