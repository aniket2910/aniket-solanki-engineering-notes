// A question bank is one Markdown file per section. Each `## Question {level}` heading starts a
// question; `Also asked:` lines right under it list other ways the same question gets asked.

import { parseFrontMatter } from '../system-design/content/frontMatter.ts';
import { slugify } from '../../shared/lib/slugify.ts';

export type Level = 'basic' | 'intermediate' | 'advanced';
export const LEVELS: Level[] = ['basic', 'intermediate', 'advanced'];

export interface Question {
  id: string;
  text: string;
  level: Level;
  also: string[];
  answer: string;
}

export interface Section {
  slug: string;
  title: string;
  summary: string;
  order: number;
  questions: Question[];
}

const HEADING = /^## (.+?)\s*\{(basic|intermediate|advanced)\}\s*$/;

/** Splits the body into questions, ignoring `##` inside code fences. */
function questionsOf(body: string): Question[] {
  const out: Question[] = [];
  const ids = new Set<string>();
  let fence = false;
  for (const line of body.split('\n')) {
    if (line.startsWith('```')) fence = !fence;
    const m = fence ? null : HEADING.exec(line);
    if (m) {
      let id = slugify(m[1]).slice(0, 64).replace(/-+$/, '');
      while (ids.has(id)) id += '-2';
      ids.add(id);
      out.push({ id, text: m[1], level: m[2] as Level, also: [], answer: '' });
      continue;
    }
    const q = out.at(-1);
    if (!q) continue;
    const also = /^Also asked:\s*(.+)$/.exec(line);
    if (also && !q.answer.trim()) q.also.push(also[1].trim());
    else q.answer += `${line}\n`;
  }
  for (const q of out) q.answer = q.answer.trim();
  return out;
}

export function parseSection(path: string, raw: string): Section {
  const { data, body } = parseFrontMatter(raw);
  const file = path.split('/').pop()!.replace(/\.md$/, '');
  return {
    slug: file.replace(/^\d+-/, ''),
    title: data.title || file,
    summary: data.summary || '',
    order: Number(data.order ?? /^\d+/.exec(file)?.[0] ?? 999),
    questions: questionsOf(body),
  };
}

/** How many questions of each level a list holds. */
export const countByLevel = (qs: Question[]) => Object.fromEntries(LEVELS.map((l) => [l, qs.filter((q) => q.level === l).length])) as Record<Level, number>;
