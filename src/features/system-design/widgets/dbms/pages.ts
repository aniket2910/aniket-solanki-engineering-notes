// A tiny B+ tree to look at, and the page counts for real table sizes.

export const LEAVES = [[3, 7, 11], [15, 18, 22], [26, 31, 35], [40, 44, 49]];
/** The root keeps the first key of every leaf except the first one. */
export const ROOT = LEAVES.slice(1).map((l) => l[0]);
export const KEYS = LEAVES.flat();

/** The leaf where a key must be: count how many root keys are not bigger than it. */
export const leafOf = (key: number) => ROOT.filter((r) => key >= r).length;

export const ROWS_PER_PAGE = 100;
export const KEYS_PER_PAGE = 300;

export const scanPages = (rows: number) => Math.ceil(rows / ROWS_PER_PAGE);
/** Levels of the tree, plus one page of the table for the row itself. */
export function indexPages(rows: number) {
  let levels = 1;
  for (let reach = KEYS_PER_PAGE; reach < rows; reach *= KEYS_PER_PAGE) levels++;
  return levels + 1;
}
