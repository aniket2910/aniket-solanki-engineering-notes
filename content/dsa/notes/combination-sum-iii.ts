import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "combination-sum-iii",
  pattern: "Backtracking over 1–9 with two limits: count and sum",
  topics: ["Array", "Backtracking"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg"],
  gist: "Choose exactly k distinct digits from 1–9 that add up to n. Combinations plus a running sum, pruned on both.",
  statement: `Choose exactly \`k\` **different** digits from \`1\` to \`9\` so that they add up to \`n\`. Return every such choice, each one listed once.`,
  constraints: ["2 ≤ k ≤ 9", "1 ≤ n ≤ 60"],
  examples: [
    { input: "k = 3, n = 7", output: "[[1, 2, 4]]", explain: "1 + 2 + 4 = 7. No other three distinct digits add to 7." },
    { input: "k = 3, n = 9", output: "[[1, 2, 6], [1, 3, 5], [2, 3, 4]]" },
  ],
  predict: [
    { input: "k = 4, n = 1", output: "[]", why: "The smallest four distinct digits sum to 1 + 2 + 3 + 4 = 10 > 1." },
    { input: "k = 2, n = 18", output: "[]", why: "The largest pair is 8 + 9 = 17." },
    { input: "k = 9, n = 45", output: "[[1, 2, 3, 4, 5, 6, 7, 8, 9]]", why: "All nine digits sum to 45." },
  ],
  edgeCases: ["n too small for k distinct digits", "n too large (above the top-k sum)", "k = 9 (only one candidate set)", "Recording a path with the right sum but the wrong count"],
  hints: [
    "There are only 9 digits, so at most 2⁹ = 512 subsets. Even trying them all is fast — but write the backtracking version.",
    "It's Combinations(9, k) with a running sum. When can you stop a branch early?",
    "`backtrack(start, remaining)`: if path.length === k, record when remaining === 0 and return. Loop d from start to 9; break when d > remaining; push, recurse with (d + 1, remaining − d), pop.",
  ],
  approaches: [
    {
      name: "All 512 subsets of 1–9",
      idea: "Every subset of {1..9} is a 9-bit mask. Keep the masks with exactly k bits set whose digits add up to n. Only 512 masks, so this is fast in practice.",
      complexity: { time: "O(9 · 2⁹)", space: "O(k) per answer", why: "512 masks, 9 bits checked each. Constant, but it doesn't generalise if the digit range grows." },
      code: `function combinationSum3(k: number, n: number): number[][] {
  const result: number[][] = [];
  for (let mask = 0; mask < 1 << 9; mask++) {
    const combo: number[] = [];
    let sum = 0;
    for (let d = 1; d <= 9; d++) {
      if (mask & (1 << (d - 1))) {
        combo.push(d);
        sum += d;
      }
    }
    if (combo.length === k && sum === n) result.push(combo);
  }
  return result;
}`,
    },
    {
      name: "Backtracking with count and sum pruning",
      idea: "Pick digits in increasing order from `start`. Stop a branch when it already has k digits (record it only if the remaining sum is 0). Break the loop once a digit exceeds the remaining sum, since all later digits are bigger.",
      complexity: { time: "O(k · C(9, k))", space: "O(k) extra", why: "At most C(9, k) leaves of depth k; pruning removes most of them. Recursion depth is k." },
      code: `function combinationSum3(k: number, n: number): number[][] {
  const result: number[][] = [];
  const path: number[] = [];
  function backtrack(start: number, remaining: number): void {
    if (path.length === k) {
      if (remaining === 0) result.push([...path]);
      return;
    }
    for (let d = start; d <= 9; d++) {
      if (d > remaining) break;
      path.push(d);
      backtrack(d + 1, remaining - d);
      path.pop();
    }
  }
  backtrack(1, n);
  return result;
}`,
    },
  ],
  complexityTalk: `Both versions are effectively constant time: C(9, k) is at most 126. The interviewer isn't measuring speed here; they want to see that you recognise **Combinations + a target sum** and prune on both limits.

A sharper prune is possible with the arithmetic-series bounds: the smallest sum of r more digits starting at d is d + (d+1) + … , and the largest uses 9, 8, …. Cutting when the remaining sum is outside that range removes every dead branch. Worth mentioning, not needed to pass.`,
  interview: {
    script: `"It's Combinations of k from 1 to 9 with a sum constraint. I backtrack with a start digit and the remaining sum. Digits are picked in increasing order, so each combination appears once and each digit at most once — I recurse with d plus 1. When the path has k digits I record it only if the remaining sum is zero, and return either way. In the loop, once d is larger than the remaining sum I break, because all later digits are larger too. The search space is at most C(9, k), so it's effectively constant; extra space is O(k)."`,
    keywords: [
      { term: "Two constraints", meaning: "Exactly k digits and exactly sum n — prune on both." },
      { term: "C(9, k)", meaning: "The size of the whole search space." },
      { term: "Increasing digits", meaning: "Start from d + 1: distinct digits, no reordered duplicates." },
    ],
    bonus: ["Mention the 512-mask brute force as a valid alternative given the tiny range.", "Mention min/max arithmetic-series pruning.", "Handle impossible inputs (n > 45 or n < k(k+1)/2) up front."],
    mistakes: ["Recording when remaining is 0 but the length isn't k", "Not returning at length k (paths grow past k)", "Starting digits at 0", "Recursing with d instead of d + 1 (reuses digits)"],
    followUps: [
      { q: "Digits can repeat?", a: "Recurse with d instead of d + 1 — it becomes Combination Sum over [1..9] with a length limit." },
      { q: "Quick impossibility check?", a: "n must lie between 1 + … + k = k(k+1)/2 and 9 + 8 + … + (10 − k) = k(19 − k)/2." },
    ],
  },
  starter: `function combinationSum3(k: number, n: number): number[][] {

}`,
  tests: [
    { args: [3, 7], expected: [[1, 2, 4]] },
    { args: [3, 9], expected: [[1, 2, 6], [1, 3, 5], [2, 3, 4]] },
    { args: [4, 1], expected: [], label: "Sum too small" },
    { args: [2, 18], expected: [], label: "Sum too large" },
    { args: [9, 45], expected: [[1, 2, 3, 4, 5, 6, 7, 8, 9]], label: "All nine digits" },
  ],
};

export default note;
