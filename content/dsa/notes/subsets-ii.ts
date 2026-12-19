import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "subsets-ii",
  pattern: "Backtracking: sort, then skip duplicates at the same depth",
  topics: ["Array", "Backtracking", "Bit Manipulation"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "Apple"],
  gist: "Subsets with repeated values: sort so equal values sit together, then never start two sibling branches with the same value.",
  statement: `List every selection you can make from \`nums\`, from nothing at all to everything. The numbers **may repeat**, but two selections with the same values count once.`,
  constraints: ["1 ≤ nums.length ≤ 10", "-10 ≤ nums[i] ≤ 10"],
  examples: [
    { input: "nums = [1, 2, 2]", output: "[[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]", explain: "Plain Subsets would give [2] and [1, 2] twice each — once per copy of 2." },
    { input: "nums = [0]", output: "[[], [0]]" },
  ],
  predict: [
    { input: "nums = [2, 2, 2]", output: "[[], [2], [2, 2], [2, 2, 2]]", why: "With all-equal values, only the count matters: 0, 1, 2 or 3 twos." },
    { input: "nums = [4, 4, 1]", output: "[[], [1], [1, 4], [1, 4, 4], [4], [4, 4]]", why: "Sort first to [1, 4, 4]; without sorting, [4, 1] and [1, 4] look different to the skip rule." },
    { input: "Number of distinct subsets of [1, 2, 2]?", output: "6", why: "(1 + 1) choices for 1 × (2 + 1) choices for the number of 2s = 6." },
  ],
  edgeCases: ["All elements equal", "No duplicates at all (same as Subsets)", "Unsorted input — the skip rule needs equal values adjacent", "Skipping with `i > 0` instead of `i > start` (loses [2, 2])"],
  hints: [
    "Run plain Subsets on [1, 2, 2]. Which branches produce the repeated subsets?",
    "After sorting, two branches at the same level that start with the same value produce the same subsets. Only the first of them is needed.",
    "Sort. In the loop of `backtrack(start)`, `if (i > start && nums[i] === nums[i − 1]) continue;` — equal values may be taken deeper, but not as siblings.",
  ],
  approaches: [
    {
      name: "All subsets, dedupe with a Set",
      idea: "Sort, generate all 2ⁿ subsets, and keep each one only the first time its string key (e.g. \"1,2\") appears. Sorting first makes equal subsets produce the same key. Correct, but it still builds every duplicate before throwing it away.",
      complexity: { time: "O(n · 2ⁿ)", space: "O(n · 2ⁿ)", why: "2ⁿ subsets built and stringified, plus the Set of keys." },
      code: `function subsetsWithDup(nums: number[]): number[][] {
  const sorted = [...nums].sort((a, b) => a - b);
  const seen = new Set<string>();
  const result: number[][] = [];
  for (let mask = 0; mask < 1 << sorted.length; mask++) {
    const subset: number[] = [];
    for (let j = 0; j < sorted.length; j++) if (mask & (1 << j)) subset.push(sorted[j]);
    const key = subset.join(",");
    if (!seen.has(key)) {
      seen.add(key);
      result.push(subset);
    }
  }
  return result;
}`,
    },
    {
      name: "Sort and skip duplicate siblings",
      idea: "Sort so equal values are adjacent. In the Subsets template, the loop at one level picks the first element of the rest of the subset. If nums[i] equals nums[i − 1] and i > start, the branch from i would repeat the branch from i − 1, so skip it. Duplicates are never generated.",
      complexity: { time: "O(n · 2ⁿ)", space: "O(n) extra", why: "Worst case (all distinct) is plain Subsets. Each distinct subset is built once and copied in O(n). Sorting is O(n log n)." },
      code: `function subsetsWithDup(nums: number[]): number[][] {
  const sorted = [...nums].sort((a, b) => a - b);
  const result: number[][] = [];
  const path: number[] = [];
  function backtrack(start: number): void {
    result.push([...path]);
    for (let i = start; i < sorted.length; i++) {
      if (i > start && sorted[i] === sorted[i - 1]) continue;
      path.push(sorted[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return result;
}`,
    },
  ],
  complexityTalk: `The worst case is still all distinct values, so O(n · 2ⁿ). The difference between the two approaches is **where** duplicates are handled: the Set version generates them and filters, the skip version never generates them. With many repeats (e.g. ten 2s), the skip version does 11 subsets of work while the Set version still does 1024.

The interviewer is probing the exact skip condition. \`i > start\` (not \`i > 0\`) is the line that matters: it allows a second 2 **deeper** in the path ([2, 2]) but not as a **sibling** of the first 2 at the same level.`,
  interview: {
    script: `"This is Subsets, plus duplicate handling. I sort first so equal values are next to each other. Then I use the same backtracking: record a copy of the path on entry, loop i from start, push, recurse with i plus 1, pop. The one new line is: if i is greater than start and nums[i] equals nums[i minus 1], skip. At a given level, starting a branch with the second 2 would just repeat what the first 2's branch already produced. But i greater than start still lets [2, 2] form, because the second 2 is picked one level deeper. Time O(n times 2 to the n), extra space O(n)."`,
    keywords: [
      { term: "Sort to group duplicates", meaning: "Equal values become adjacent, so one comparison detects them." },
      { term: "Same-level (sibling) skip", meaning: "i > start && nums[i] === nums[i − 1] → continue." },
      { term: "Depth vs breadth duplicates", meaning: "Repeats are allowed down the path, not across siblings." },
    ],
    bonus: ["Explain i > start vs i > 0 with the [2, 2] example.", "Mention the counting view: for a value with count c, choose 0..c copies.", "Note that the same skip appears in Combination Sum II and Permutations II."],
    mistakes: ["Forgetting to sort", "Skipping with `i > 0` (drops [2, 2])", "Deduplicating with a Set of unsorted arrays (\"2,1\" ≠ \"1,2\")", "Mutating the caller's array with an in-place sort without saying so"],
    followUps: [
      { q: "Iterative version?", a: "Cascading Subsets, but when nums[i] equals nums[i − 1], only extend the subsets added in the previous step (not all of them)." },
      { q: "Why does sorting matter for the skip?", a: "The skip only compares neighbours. Unsorted, two equal values can be apart, and their branches still produce the same subsets." },
    ],
  },
  starter: `function subsetsWithDup(nums: number[]): number[][] {

}`,
  tests: [
    { args: [[1, 2, 2]], expected: [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]] },
    { args: [[0]], expected: [[], [0]], label: "Single element" },
    { args: [[2, 2, 2]], expected: [[], [2], [2, 2], [2, 2, 2]], label: "All equal" },
    { args: [[4, 4, 1]], expected: [[], [1], [1, 4], [1, 4, 4], [4], [4, 4]], label: "Unsorted input" },
    { args: [[1, 2]], expected: [[], [1], [2], [1, 2]], label: "No duplicates" },
  ],
};

export default note;
