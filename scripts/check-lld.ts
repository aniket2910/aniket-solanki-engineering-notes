// Runs the TypeScript sample of every low-level design question and checks what it does.
// npm run check:lld

import { readdirSync, readFileSync } from 'node:fs';
import { transpile } from '../src/features/dsa/runner/transpile.ts';
import { parseSection } from '../src/features/questions/parse.ts';
import { cases } from './lld/cases.ts';

const root = new URL('../content/questions/low-level-design/', import.meta.url);
const left = new Set(Object.keys(cases));
const problems: string[] = [];
let ran = 0;

for (const file of readdirSync(root).filter((f) => f.endsWith('.md')).sort()) {
  for (const q of parseSection(`/${file}`, readFileSync(new URL(file, root), 'utf8')).questions) {
    const code = [...q.answer.matchAll(/^```ts\n([\s\S]*?)^```/gm)].map((m) => m[1]).join('\n');
    if (!code) continue;
    const check = cases[q.id];
    left.delete(q.id);
    if (!check) {
      problems.push(`${q.id}: has code but no check in scripts/lld/cases.ts`);
      continue;
    }
    const names = [...code.matchAll(/^(?:abstract )?(?:class|function|const|let) (\w+)/gm)].map((m) => m[1]);
    try {
      await check(new Function(`${transpile(code)}\nreturn { ${names.join(', ')} };`)());
      ran++;
    } catch (e) {
      problems.push(`${q.id}: ${(e as Error).message}`);
    }
  }
}
for (const id of left) problems.push(`${id}: a check without a question`);
console.log(problems.length ? `✖ low-level design samples\n${problems.map((p) => `    ${p}`).join('\n')}` : `✔ ${ran} low-level design samples run correctly`);
process.exit(problems.length ? 1 : 0);
