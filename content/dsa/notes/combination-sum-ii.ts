import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "combination-sum-ii",
  pattern: "Backtracking: use once, skip equal siblings, break on overshoot",
  topics: ["Array", "Backtracking"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "LinkedIn"],
  gist: "Combination Sum with each element used at most once and repeated values in the input — the Subsets II skip plus the Combination Sum prune.",
  statement: `\`candidates\` is a list of numbers that **may repeat**. Find every group of them that adds up to \`target\`, using each list entry **once at most**.

Two groups with the same values count as one, so report it a single time.`,
  constraints: ["1 ≤ candidates.length ≤ 100", "1 ≤ candidates[i] ≤ 50", "1 ≤ target ≤ 30"],
  examples: [
    { input: "candidates = [10, 1, 2, 7, 6, 1, 5], target = 8", output: "[[1, 1, 6], [1, 2, 5], [1, 7], [2, 6]]", explain: "The two 1s may both be used in [1, 1, 6], but [1, 7] must appear only once even though there are two 1s to start it." },
    { input: "candidates = [2, 5, 2, 1, 2], target = 5", output: "[[1, 2, 2], [5]]" },
  ],
  predict: [
    { input: "candidates = [1, 1, 1], target = 2", output: "[[1, 1]]", why: "Three ways to pick two 1s, but they are the same combination." },
    { input: "candidates = [3], target = 2", output: "[]", why: "The only candidate overshoots." },
    { input: "candidates = [2, 2], target = 2", output: "[[2]]", why: "Two copies of 2 can start the combination; the sibling skip keeps only one." },
  ],
  edgeCases: ["Many copies of the same value", "No combination → []", "Candidates larger than the target (pruned by the break)", "Skip condition written as i > 0 (drops [1, 1, 6])"],
  hints: [
    "This is Combination Sum, but each element is used at most once. Which index do you recurse with?",
    "Duplicates in the input produce duplicate answers. You saw the fix in Subsets II.",
    "Sort. Loop i from start: `if (i > start && c[i] === c[i − 1]) continue; if (c[i] > remaining) break;` then push, recurse with (i + 1, remaining − c[i]), pop.",
  ],
  approaches: [
    {
      name: "Include/exclude every element, dedupe with a Set",
      idea: "Sort, then for each element either take it or skip it. Whenever the sum hits the target, store the combination under its string key so repeats collapse. Correct, but with many duplicates (e.g. many 1s) the same combination is built a huge number of times.",
      complexity: { time: "O(n · 2ⁿ)", space: "O(n · 2ⁿ)", why: "Up to 2ⁿ include/exclude paths (cut only by the sum), and the Set can hold many keys." },
      code: `function combinationSum2(candidates: number[], target: number): number[][] {
  const sorted = [...candidates].sort((a, b) => a - b);
  const seen = new Map<string, number[]>();
  const path: number[] = [];
  function dfs(i: number, remaining: number): void {
    if (remaining === 0) {
      seen.set(path.join(","), [...path]);
      return;
    }
    if (i === sorted.length || sorted[i] > remaining) return;
    path.push(sorted[i]);
    dfs(i + 1, remaining - sorted[i]);
    path.pop();
    dfs(i + 1, remaining);
  }
  dfs(0, target);
  return [...seen.values()];
}`,
    },
    {
      name: "Sort, skip equal siblings, break on overshoot",
      idea: "Sort so equal values are adjacent. Each level chooses the next element of the combination from index `start` on. Skip c[i] when i > start and it equals c[i − 1]: that sibling would repeat the previous branch. Break once c[i] > remaining. Recurse with i + 1 because each element is used once.",
      complexity: { time: "O(n · 2ⁿ)", space: "O(n) extra", why: "Worst case still exponential, but every distinct combination is built exactly once; sorting is O(n log n). Depth is at most n." },
      code: `function combinationSum2(candidates: number[], target: number): number[][] {
  const sorted = [...candidates].sort((a, b) => a - b);
  const result: number[][] = [];
  const path: number[] = [];
  function backtrack(start: number, remaining: number): void {
    if (remaining === 0) {
      result.push([...path]);
      return;
    }
    for (let i = start; i < sorted.length; i++) {
      if (i > start && sorted[i] === sorted[i - 1]) continue;
      if (sorted[i] > remaining) break;
      path.push(sorted[i]);
      backtrack(i + 1, remaining - sorted[i]);
      path.pop();
    }
  }
  backtrack(0, target);
  return result;
}`,
    },
  ],
  complexityTalk: `The worst-case bound is O(n · 2ⁿ) for both, since in theory any subset might hit the target. In practice the target (≤ 30) keeps the tree small, and the real difference is **duplicate work**: with candidates = [1 × 100] and target 30, the Set version walks an astronomically large include/exclude tree, while the skip version walks a single chain.

The two lines that carry the problem:
- \`if (i > start && c[i] === c[i − 1]) continue;\` — no duplicate combinations,
- \`if (c[i] > remaining) break;\` — no overshooting branches (valid only because the array is sorted).`,
  interview: {
    script: `"Same skeleton as Combination Sum, with two changes. Each element is used at most once, so I recurse with i plus 1. And the input has duplicates, so I sort and, inside the loop, skip c[i] when i is greater than start and c[i] equals c[i minus 1]. That stops two sibling branches from starting with the same value, while still letting [1, 1, 6] use both 1s at different depths. Because the array is sorted, once c[i] exceeds the remaining target I break. When remaining hits zero I record a copy. Worst case is exponential; extra space is O(n) for the path and recursion."`,
    keywords: [
      { term: "Use once", meaning: "Recurse with i + 1." },
      { term: "Sibling skip", meaning: "i > start && c[i] === c[i − 1] → continue." },
      { term: "Sorted break", meaning: "First overshoot ends the loop: later values are bigger." },
      { term: "Multiset combination", meaning: "Values repeat in the input but not across answers." },
    ],
    bonus: ["Name the three family members and their one-line differences.", "Explain why the break needs sorting.", "Walk through [1, 1, 6] to show why the skip is i > start, not i > 0."],
    mistakes: ["Recursing with i (reuses elements)", "Skip condition i > 0", "Forgetting to sort", "Deduplicating at the end with a Set and calling it optimal"],
    followUps: [
      { q: "Count the combinations instead?", a: "0/1 knapsack counting over distinct values with their counts: for each value with count c, add 0..c copies. O(distinct · T · c)." },
      { q: "What if values can be negative?", a: "The break no longer works (a later negative can bring the sum back), and the answer can be infinite with reuse. Remove the prune and bound the search by length." },
    ],
  },
  starter: `function combinationSum2(candidates: number[], target: number): number[][] {

}`,
  tests: [
    { args: [[10, 1, 2, 7, 6, 1, 5], 8], expected: [[1, 1, 6], [1, 2, 5], [1, 7], [2, 6]] },
    { args: [[2, 5, 2, 1, 2], 5], expected: [[1, 2, 2], [5]] },
    { args: [[1, 1, 1], 2], expected: [[1, 1]], label: "All equal" },
    { args: [[3], 2], expected: [], label: "No combination" },
    { args: [[2, 2], 2], expected: [[2]], label: "Duplicate first pick" },
  ],
};

export default note;
