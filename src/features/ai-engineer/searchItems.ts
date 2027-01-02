// What the ⌘K palette can find in the AI Engineer course: the course page and every chapter.

import type { SearchItem } from '@/features/search/searchIndex';
import { extractToc } from '@/features/system-design/docs/extractToc';
import { chapterPath, chapters, COURSE_PATH } from './chapters';

export function courseItems(): SearchItem[] {
  return [
    { id: 'p-ai', title: 'AI Engineer', subtitle: 'The AI Engineer course', group: 'Go to', to: COURSE_PATH, keywords: 'ai llm course chapters' },
    ...chapters.map((c) => ({
      id: `ai-${c.slug}`,
      title: c.title,
      subtitle: `AI Engineer · Chapter ${c.number}`,
      group: 'Topics' as const,
      to: chapterPath(c.slug),
      keywords: `${c.summary} ${extractToc(c.body).map((e) => e.text).join(' ')}`.toLowerCase(),
    })),
  ];
}
