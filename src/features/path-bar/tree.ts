// The whole app as a tree of pages. New notes, subjects and systems join it by themselves.

import { chapterPath, chapters } from '@/features/ai-engineer/chapters';
import { topics } from '@/features/content/topics';
import { allItems, dsaPath, sectionConcepts, sheet } from '@/features/dsa/data';
import { planPath } from '@/features/plan/paths';
import { playgroundPath, problems } from '@/features/playground/problems';
import { questionPath, subjects } from '@/features/questions/bank';
import { content } from '@/features/system-design/content/repository';
import type { PathNode } from './path';

const SD = '/read/system-design';

/** A problem can be in two sections of the sheet. It is listed once, in the first. */
const sheetProblems = allItems.filter((item, i) => allItems.findIndex((x) => x.slug === item.slug) === i);

const dsa: PathNode[] = [
  { label: 'Cheat sheet', to: dsaPath.cheatsheet },
  ...sheet.flatMap((s) => [
    ...(sectionConcepts[s.num] ?? []).map((c) => ({ label: `Concept: ${c.title}`, to: dsaPath.concept(c.slug), group: s.title })),
    ...sheetProblems.filter((p) => p.section.num === s.num).map((p) => ({ label: p.title, to: dsaPath.problem(p.slug), group: s.title })),
  ]),
];

const systemDesign: PathNode[] = [
  { label: 'Fundamentals', to: `${SD}/fundamentals`, children: content.fundamentals.map((f) => ({ label: f.title, to: `${SD}/fundamentals/${f.slug}`, group: f.category })) },
  { label: 'Systems', to: `${SD}/systems`, children: content.systems.filter((s) => s.meta.status !== 'planned').map(({ meta }) => ({ label: meta.title.split(' (')[0], to: `${SD}/systems/${meta.slug}` })) },
  { label: 'Playground', to: playgroundPath.home, children: problems.map((p) => ({ label: p.title, to: playgroundPath.problem(p.slug) })) },
  { label: 'Interview playbook', to: `${SD}/playbook` },
  { label: 'Drill', to: `${SD}/drill` },
  { label: 'Practice canvas', to: `${SD}/canvas` },
];

const sections: Record<string, PathNode[]> = {
  dsa,
  'system-design': systemDesign,
  'ai-engineer': chapters.map((c) => ({ label: c.title, to: chapterPath(c.slug) })),
  ...Object.fromEntries(subjects.map((s) => [s.id, s.sections.map((sec) => ({ label: sec.title, to: questionPath(s.id, sec.slug) }))])),
};

export const tree: PathNode[] = [
  { label: 'Read', to: '/read', children: topics.filter((t) => t.status === 'live').map((t) => ({ label: t.title, to: `/read/${t.id}`, children: sections[t.id] })) },
  {
    label: 'Plan',
    to: planPath.home,
    children: [
      { label: 'Level check', to: planPath.levels },
      { label: 'Setup', to: planPath.setup },
      { label: 'Tests', to: planPath.tests, match: '/plan/test' },
      { label: 'Study session', match: '/plan/session' },
    ],
  },
];
