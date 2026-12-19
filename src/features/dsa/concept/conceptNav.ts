import type { ConceptNote } from '@content/types.ts';
import { dsaPath, sectionConcepts, sheet } from '../data';

/** Prev/next stay inside the concept's own section; after its last concept come its problems. */
export function conceptNav(c: ConceptNote) {
  const [num, list] = Object.entries(sectionConcepts).find(([, cs]) => cs.includes(c))!;
  const firstProblem = sheet.find((s) => s.num === Number(num))!.items[0];
  const i = list.indexOf(c);
  const prev = list[i - 1];
  const next = list[i + 1];
  return {
    prev: prev && { to: dsaPath.concept(prev.slug), label: prev.title },
    next: next ? { to: dsaPath.concept(next.slug), label: next.title } : { to: dsaPath.problem(firstProblem.slug), label: 'Start the problems' },
  };
}
