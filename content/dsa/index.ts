// DSA track: the sheet (roadmap) joined with the revision pages written so far.

import type { ConceptNote, ProblemNote } from "../types.ts";
import { sheet, type SheetItem, type SheetSection } from "./sheet.ts";
import whyDsa from "./concepts/why-dsa.ts";
import timeComplexity from "./concepts/time-complexity.ts";
import spaceComplexity from "./concepts/space-complexity.ts";
import complexityInInterviews from "./concepts/complexity-in-interviews.ts";
import arrays from "./concepts/arrays.ts";
import linkedLists from "./concepts/linked-lists.ts";
import strings from "./concepts/strings.ts";
import stacksAndQueues from "./concepts/stacks-and-queues.ts";
import binarySearch from "./concepts/binary-search.ts";
import twoPointersSlidingWindow from "./concepts/two-pointers-sliding-window.ts";
import binaryTrees from "./concepts/binary-trees.ts";
import binarySearchTrees from "./concepts/binary-search-trees.ts";
import heaps from "./concepts/heaps.ts";
import backtracking from "./concepts/backtracking.ts";
import greedy from "./concepts/greedy.ts";
import dynamicProgramming from "./concepts/dynamic-programming.ts";
import graphs from "./concepts/graphs.ts";

export { sheet };
export type { SheetItem, SheetSection };

// Adding a file to notes/ is all it takes for a problem to go live.
const modules = import.meta.glob<{ default: ProblemNote }>("./notes/*.ts", { eager: true });
export const notes: Record<string, ProblemNote> = Object.fromEntries(
  Object.values(modules).map((m) => [m.default.slug, m.default]),
);

/** Concept pages, read before a section's problems, keyed by section number. */
export const sectionConcepts: Record<number, ConceptNote[]> = {
  1: [whyDsa, timeComplexity, spaceComplexity, complexityInInterviews],
  2: [arrays],
  3: [linkedLists],
  4: [strings],
  5: [stacksAndQueues],
  6: [binarySearch],
  7: [twoPointersSlidingWindow],
  8: [binaryTrees],
  9: [binarySearchTrees],
  10: [heaps],
  11: [backtracking],
  12: [greedy],
  13: [dynamicProgramming],
  14: [graphs],
};

export const concepts: Record<string, ConceptNote> = Object.fromEntries(
  Object.values(sectionConcepts)
    .flat()
    .map((c) => [c.slug, c]),
);

export const allItems: (SheetItem & { section: SheetSection })[] = sheet.flatMap((s) =>
  s.items.map((i) => ({ ...i, section: s })),
);

export function findItem(slug: string) {
  return allItems.find((i) => i.slug === slug);
}

export const pageId = {
  problem: (slug: string) => `dsa:${slug}`,
  concept: (slug: string) => `dsa:concept:${slug}`,
};
