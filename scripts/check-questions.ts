// Checks every question-bank file parses cleanly and keeps to the house rules.
// npm run check:questions

import { readdirSync, readFileSync } from 'node:fs';
import { parseSection } from '../src/features/questions/parse.ts';

const root = new URL('../content/questions/', import.meta.url);
const banned = [/namaste/i, /akshay/i];
let failed = 0;
let total = 0;

for (const subject of readdirSync(root).sort()) {
  const ids = new Set<string>();
  for (const file of readdirSync(new URL(`${subject}/`, root)).filter((f) => f.endsWith('.md')).sort()) {
    const path = `${subject}/${file}`;
    const raw = readFileSync(new URL(path, root), 'utf8');
    const problems: string[] = [];
    const section = parseSection(`/content/questions/${path}`, raw);
    if (!section.title) problems.push('no title in frontmatter');
    if (!section.questions.length) problems.push('no questions');
    for (const q of section.questions) {
      if (q.answer.trim().length < 80) problems.push(`short answer: ${q.text}`);
      const key = `${section.slug}/${q.id}`;
      if (ids.has(key)) problems.push(`duplicate id: ${key}`);
      ids.add(key);
    }
    let fenced = false;
    for (const [n, line] of raw.split('\n').entries()) {
      if (line.startsWith('```')) fenced = !fenced;
      if (fenced) continue;
      if (line.startsWith('>')) problems.push(`line ${n + 1}: blockquote`);
      if (line.startsWith('## ') && !/\{(basic|intermediate|advanced)\}\s*$/.test(line)) problems.push(`line ${n + 1}: heading without a level`);
    }
    for (const re of banned) if (re.test(raw)) problems.push(`mentions ${re.source}`);
    total += section.questions.length;
    if (problems.length) {
      failed++;
      console.log(`✗ ${path}\n${problems.map((p) => `    ${p}`).join('\n')}`);
    }
  }
}
console.log(failed ? `✖ ${failed} question file(s) failed` : `✔ ${total} questions parse cleanly`);
process.exit(failed ? 1 : 0);
