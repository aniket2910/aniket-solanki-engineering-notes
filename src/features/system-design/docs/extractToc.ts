import { slugify } from '@/shared/lib/slugify';

export interface TocEntry {
  depth: 2 | 3;
  text: string;
  id: string;
}

/** Collect ## and ### headings (outside code fences) for the "On this page" list. */
export function extractToc(markdown: string): TocEntry[] {
  const entries: TocEntry[] = [];
  let inFence = false;
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    if (inFence) continue;
    const match = /^(##|###)\s+(.*)$/.exec(line);
    if (!match) continue;
    const text = match[2].replace(/[`*_]/g, '');
    entries.push({ depth: match[1].length as 2 | 3, text, id: slugify(text) });
  }
  return entries;
}

/** Remove a leading `# Title` line — pages render the title themselves from metadata. */
export const stripLeadingTitle = (markdown: string) => markdown.replace(/^\s*#\s+[^\n]*\n+/, '');
