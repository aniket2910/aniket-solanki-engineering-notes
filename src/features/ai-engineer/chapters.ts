// The AI Engineer course: one Markdown file per chapter in content/ai-engineer/, bundled at build time.
// Chapter files start with a number (01-evolution-of-ai.md), which sets their order.

import { parseFrontMatter } from '@/features/system-design/content/frontMatter';
import { stripLeadingTitle } from '@/features/system-design/docs/extractToc';

export interface Chapter {
  slug: string;
  number: string;
  title: string;
  summary: string;
  body: string;
}

const files = import.meta.glob('@content/ai-engineer/[0-9]*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

function toChapter(path: string, raw: string): Chapter {
  const [, number, slug] = /(\d+)-([^/]+)\.md$/.exec(path) ?? ['', '', path];
  const { data, body } = parseFrontMatter(raw);
  return { slug, number, title: data.title ?? slug, summary: data.summary ?? '', body: stripLeadingTitle(body) };
}

export const chapters = Object.entries(files)
  .map(([path, raw]) => toChapter(path, raw))
  .sort((a, b) => Number(a.number) - Number(b.number));

export const COURSE_PATH = '/read/ai-engineer';
export const chapterPath = (slug: string) => `${COURSE_PATH}/${slug}`;
