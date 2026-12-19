// The interview question banks under content/questions/<subject>/, bundled at build time.

import { parseSection, type Section } from './parse';

export interface Subject {
  id: string;
  title: string;
  lead: string;
  sections: Section[];
  count: number;
}

const META: Record<string, { title: string; lead: string; order: number }> = {
  javascript: { title: 'JavaScript', lead: 'The language itself, the browser around it, and the habits that keep it fast and safe.', order: 1 },
  react: { title: 'React', lead: 'How React renders, how hooks work, and how to keep a large app fast.', order: 2 },
  node: { title: 'Node.js', lead: 'The event loop, streams, processes and running Node in production.', order: 3 },
  'design-patterns': { title: 'Design patterns', lead: 'OOP, the principles behind good design, and the patterns interviewers ask about.', order: 4 },
};

const files = import.meta.glob('@content/questions/*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

function build(): Subject[] {
  const by = new Map<string, Section[]>();
  for (const [path, raw] of Object.entries(files)) {
    const id = path.split('/').slice(-2, -1)[0];
    by.set(id, [...(by.get(id) ?? []), parseSection(path, raw)]);
  }
  return [...by]
    .filter(([id]) => META[id])
    .map(([id, sections]) => {
      const sorted = sections.sort((a, b) => a.order - b.order);
      return { id, ...META[id], sections: sorted, count: sorted.reduce((n, s) => n + s.questions.length, 0) };
    })
    .sort((a, b) => META[a.id].order - META[b.id].order);
}

export const subjects = build();
export const subjectOf = (id: string) => subjects.find((s) => s.id === id);
export const questionPath = (subject: string, section?: string, q?: string) => `/read/${subject}${section ? `/${section}` : ''}${q ? `?q=${q}` : ''}`;
