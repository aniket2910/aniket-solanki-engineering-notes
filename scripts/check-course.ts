// Checks the AI Engineer course: chapters are complete and numbered in order, and the tokenizer keeps the text whole.
// npm run check:course

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { parseFrontMatter } from '../src/features/system-design/content/frontMatter.ts';
import { encodings } from '../src/features/system-design/widgets/tokenizer/encodings.ts';
import { countTokens, toPieces } from '../src/features/system-design/widgets/tokenizer/tokenize.ts';

const root = new URL('../content/ai-engineer/', import.meta.url);
const files = readdirSync(root).filter((f) => /^\d+-.+\.md$/.test(f)).sort();
const readme = readFileSync(new URL('README.md', root), 'utf8');

for (const [i, file] of files.entries()) {
  const raw = readFileSync(new URL(file, root), 'utf8');
  const { data, body } = parseFrontMatter(raw);
  assert.equal(Number(file.split('-')[0]), i + 1, `${file}: numbered in order`);
  assert.ok(data.title && data.summary, `${file}: has a title and a summary`);
  assert.ok(readme.includes(`./${file}`), `${file}: listed in the course README`);
  assert.ok(!/^>/m.test(body.replace(/^```[\s\S]*?^```/gm, '')), `${file}: no blockquotes`);
}

// An emoji and a Hindi word are split inside one character, and special tokens must stay plain text.
const samples = ['Asha Rao writes software.', 'नमस्ते 👩‍💻!', 'a <|endoftext|> b', '  two  spaces\n', ''];
for (const { id, load } of encodings) {
  const encoder = await load();
  for (const text of samples) {
    const pieces = toPieces(encoder, text);
    assert.equal(pieces.map((p) => p.text).join(''), text, `${id}: the pieces give back "${text}"`);
    assert.equal(countTokens(pieces) === 0, text === '', `${id}: only empty text has no tokens`);
  }
}
console.log(`✔ AI Engineer course: ${files.length} chapters, ${encodings.length} tokenizers`);
