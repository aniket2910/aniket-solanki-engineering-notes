// The DSA track's content and its URLs, in one place for every DSA screen.

export { allItems, concepts, findItem, notes, pageId, sectionConcepts, sheet } from '@content/dsa/index.ts';
export type { SheetItem, SheetSection } from '@content/dsa/index.ts';

export const dsaPath = {
  home: '/read/dsa',
  cheatsheet: '/read/dsa/cheatsheet',
  problem: (slug: string) => `/read/dsa/${slug}`,
  concept: (slug: string) => `/read/dsa/concept/${slug}`,
};

/** Where to practise a problem outside the app. */
export const practiceSite = (link: string) => (link.includes('leetcode') ? 'LeetCode' : 'NamasteDev');
