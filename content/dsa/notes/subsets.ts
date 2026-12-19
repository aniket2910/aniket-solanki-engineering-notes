import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "subsets",
  pattern: "Backtracking: take it or leave it",
  topics: ["Array", "Backtracking", "Bit Manipulation"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "Apple", "Uber", "Adobe"],
  gist: "Every element is either in the subset or not. Two choices, n times — 2ⁿ subsets — and backtracking walks that decision tree once.",
  statement: `List every selection you can make from \`nums\`, from nothing at all to everything. All the numbers are **different**.`,
  constraints: ["1 ≤ nums.length ≤ 10", "-10 ≤ nums[i] ≤ 10", "All the numbers of nums are unique"],
  examples: [
    { input: "nums = [1, 2, 3]", output: "[[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]]", explain: "2³ = 8 subsets, including the empty one and the whole array." },
    { input: "nums = [0]", output: "[[], [0]]" },
  ],
  predict: [
    { input: "nums = [5, 9]", output: "[[], [5], [9], [5, 9]]", why: "Two elements, two choices each: 4 subsets." },
    { input: "How many subsets for nums.length = 10?", output: "1024", why: "2¹⁰. The output alone is that big, so no algorithm can beat O(2ⁿ)." },
    { input: "nums = [1, 2, 3] — is [2, 1] a different subset from [1, 2]?", output: "No", why: "Subsets ignore order. Building only in index order (start from i + 1) never produces both." },
  ],
  edgeCases: ["Single element → [[], [x]]", "The empty subset must be included", "Negative numbers (no effect on the logic)", "Pushing `path` itself instead of a copy"],
  hints: [
    "For each element there are exactly two options. Draw the decision tree for [1, 2].",
    "If you build subsets in index order — only ever adding elements to the right of the last one picked — no subset is generated twice.",
    "`backtrack(start, path)`: record a copy of `path`, then for i from start to n − 1: push nums[i], recurse with i + 1, pop.",
  ],
  approaches: [
    {
      name: "Cascading (iterative doubling)",
      idea: "Start with [[]]. For each number, copy every subset built so far and append the number to the copy. Each number doubles the list, so after n numbers there are 2ⁿ subsets.",
      complexity: { time: "O(n · 2ⁿ)", space: "O(n · 2ⁿ)", why: "2ⁿ subsets, each copied in up to O(n). The output itself is that size." },
      code: `function subsets(nums: number[]): number[][] {
  const result: number[][] = [[]];
  for (const num of nums) {
    const size = result.length;
    for (let i = 0; i < size; i++) result.push([...result[i], num]);
  }
  return result;
}`,
    },
    {
      name: "Bitmask",
      idea: "Number the subsets 0 … 2ⁿ − 1. Bit j of the mask says whether nums[j] is in that subset. Read each mask and collect the chosen elements.",
      complexity: { time: "O(n · 2ⁿ)", space: "O(n · 2ⁿ)", why: "2ⁿ masks, n bits checked for each." },
      code: `function subsets(nums: number[]): number[][] {
  const n = nums.length;
  const result: number[][] = [];
  for (let mask = 0; mask < 1 << n; mask++) {
    const subset: number[] = [];
    for (let j = 0; j < n; j++) if (mask & (1 << j)) subset.push(nums[j]);
    result.push(subset);
  }
  return result;
}`,
    },
    {
      name: "Backtracking (choose, explore, unchoose)",
      idea: "Every node of the recursion tree is a valid subset, so record a copy of the path on entry. Then try each remaining element to the right of `start`: choose it, recurse from the next index, unchoose it. Starting from i + 1 keeps elements in index order and rules out duplicates like [2, 1].",
      complexity: { time: "O(n · 2ⁿ)", space: "O(n) extra", why: "2ⁿ nodes in the tree, each copied in O(n). The recursion depth and the path are at most n (output not counted)." },
      code: `function subsets(nums: number[]): number[][] {
  const result: number[][] = [];
  const path: number[] = [];
  function backtrack(start: number): void {
    result.push([...path]);
    for (let i = start; i < nums.length; i++) {
      path.push(nums[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return result;
}`,
    },
  ],
  complexityTalk: `There are 2ⁿ subsets and the average one has n/2 elements, so just writing the answer costs O(n · 2ⁿ). Every approach here is optimal; the interviewer is not looking for a faster one. They are checking that you can **justify** the bound from the output size, and that you can write the backtracking template cleanly, because the next six problems in this section are the same template with one change each.

The \`[...path]\` copy is where the n factor comes from. Pushing \`path\` itself is the most common bug: every entry ends up as the same array, empty at the end.`,
  interview: {
    script: `"Each element is either in or out, so there are 2 to the n subsets and the output alone is O(n times 2 to the n). I'll use backtracking. I keep a path and a start index. On entry to each call, the current path is a valid subset, so I push a copy. Then I loop i from start to the end: push nums[i], recurse with i plus 1, and pop it back off. Starting at i plus 1 means elements are only added in index order, so I never generate [2, 1] after [1, 2]. Time O(n times 2 to the n), extra space O(n) for the recursion depth. A bitmask from 0 to 2 to the n minus 1 works too."`,
    keywords: [
      { term: "Power set", meaning: "The set of all subsets: 2ⁿ of them." },
      { term: "Choose / explore / unchoose", meaning: "push, recurse, pop — the backtracking template." },
      { term: "start index", meaning: "Only pick elements to the right, so order-only duplicates never appear." },
      { term: "Output-sensitive bound", meaning: "The answer's size sets the lower bound: O(n · 2ⁿ)." },
    ],
    bonus: ["Give the iterative and bitmask versions as alternatives.", "Point out that every recursion node is an answer here, unlike Combinations where only leaves of size k are.", "Explain why the copy is needed."],
    mistakes: ["Pushing `path` instead of `[...path]`", "Recursing with `start + 1` instead of `i + 1` (generates duplicates)", "Forgetting the empty subset", "Using `1 << n` with n ≥ 31 (overflows in JS bitwise math)"],
    followUps: [
      { q: "What if nums has duplicates?", a: "That's Subsets II: sort, then skip nums[i] when i > start and nums[i] === nums[i − 1]." },
      { q: "Only subsets of size k?", a: "That's Combinations: record the path only when its length is k, and prune when not enough elements remain." },
      { q: "Return the subsets in lexicographic order of indices?", a: "The backtracking version already produces them in that order: [], [1], [1,2], [1,2,3], [1,3], [2], …" },
    ],
  },
  starter: `function subsets(nums: number[]): number[][] {

}`,
  tests: [
    { args: [[1, 2, 3]], expected: [[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]] },
    { args: [[0]], expected: [[], [0]], label: "Single element" },
    { args: [[5, 9]], expected: [[], [5], [9], [5, 9]] },
    { args: [[-1, 4, 7]], expected: [[], [-1], [4], [7], [-1, 4], [-1, 7], [4, 7], [-1, 4, 7]], label: "Negative number" },
  ],
};

export default note;
