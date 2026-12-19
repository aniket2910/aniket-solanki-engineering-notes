import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "combination-sum",
  pattern: "Backtracking with reuse: recurse on i, not i + 1",
  topics: ["Array", "Backtracking"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Uber", "Airbnb", "Bloomberg", "Adobe"],
  gist: "Unlimited reuse of each candidate: stay on the same index after picking it, and stop as soon as the remaining target goes negative.",
  statement: `\`candidates\` holds **different** positive numbers. Find every way to reach \`target\` by adding them, where a number may be **reused as often as you want**.

Only the amounts of each number matter, not their order: \`2 + 3\` and \`3 + 2\` are one answer.`,
  constraints: ["1 ≤ candidates.length ≤ 30", "2 ≤ candidates[i] ≤ 40", "All elements of candidates are distinct", "1 ≤ target ≤ 40"],
  examples: [
    { input: "candidates = [2, 3, 6, 7], target = 7", output: "[[2, 2, 3], [7]]", explain: "2 + 2 + 3 = 7 and 7 = 7. [2, 3, 2] is the same combination as [2, 2, 3]." },
    { input: "candidates = [2, 3, 5], target = 8", output: "[[2, 2, 2, 2], [2, 3, 3], [3, 5]]" },
  ],
  predict: [
    { input: "candidates = [2], target = 1", output: "[]", why: "Every candidate is bigger than the target." },
    { input: "candidates = [1], target = 2", output: "[[1, 1]]", why: "Reuse is allowed: 1 + 1." },
    { input: "candidates = [8], target = 8", output: "[[8]]", why: "A single candidate equal to the target." },
  ],
  edgeCases: ["No combination possible → []", "Target equals one candidate", "Smallest candidate reused many times (deepest recursion)", "Recursing on i + 1 (forbids reuse) or 0 (creates reordered duplicates)"],
  hints: [
    "Draw the tree for target 7 with [2, 3]. What stops [2, 3, 2] and [3, 2, 2] both appearing?",
    "Pick candidates in non-decreasing index order. After picking candidates[i], the next pick may be candidates[i] again — so recurse from i, not i + 1.",
    "`backtrack(start, remaining)`: if remaining is 0 record a copy; loop i from start; sort first and `break` once candidates[i] > remaining; push, recurse with (i, remaining − candidates[i]), pop.",
  ],
  approaches: [
    {
      name: "Try any candidate at every step, dedupe",
      idea: "At every step try all candidates (loop from 0), and when the sum hits the target store the sorted combination under a string key. Order-only duplicates like [2, 3, 2] and [3, 2, 2] are generated and then thrown away, so the tree is much larger than needed.",
      complexity: { time: "O(n^(T/m) · T)", space: "O(T/m) extra", why: "T = target, m = smallest candidate. The tree has branching n and depth up to T/m, and every ordering of each answer is visited." },
      code: `function combinationSum(candidates: number[], target: number): number[][] {
  const seen = new Map<string, number[]>();
  const path: number[] = [];
  function dfs(remaining: number): void {
    if (remaining === 0) {
      const combo = [...path].sort((a, b) => a - b);
      seen.set(combo.join(","), combo);
      return;
    }
    for (const c of candidates) {
      if (c > remaining) continue;
      path.push(c);
      dfs(remaining - c);
      path.pop();
    }
  }
  dfs(target);
  return [...seen.values()];
}`,
    },
    {
      name: "Backtracking from index i, sorted with break",
      idea: "Keep picks in non-decreasing index order: a call with `start` only considers candidates[start..]. After picking candidates[i], recurse with i (not i + 1) so it can be picked again. Sorting first lets the loop `break` as soon as a candidate exceeds the remaining target, since every later one is bigger too.",
      complexity: { time: "O(n^(T/m) · T/m)", space: "O(T/m) extra", why: "Same worst-case bound — the tree can be exponential — but each combination is produced once and branches over the target are cut. Depth is at most T/m." },
      code: `function combinationSum(candidates: number[], target: number): number[][] {
  const sorted = [...candidates].sort((a, b) => a - b);
  const result: number[][] = [];
  const path: number[] = [];
  function backtrack(start: number, remaining: number): void {
    if (remaining === 0) {
      result.push([...path]);
      return;
    }
    for (let i = start; i < sorted.length; i++) {
      if (sorted[i] > remaining) break;
      path.push(sorted[i]);
      backtrack(i, remaining - sorted[i]);
      path.pop();
    }
  }
  backtrack(0, target);
  return result;
}`,
    },
  ],
  complexityTalk: `There is no neat closed form: the number of answers itself grows exponentially with target / smallest candidate. The usual bound to quote is **O(n^(T/m))** where T is the target and m the smallest candidate, because the tree's depth is at most T/m and each node branches up to n ways.

What the interviewer is really checking is the **one-character difference** between this and the rest of the family:
- recurse on \`i\` → reuse allowed (this problem),
- recurse on \`i + 1\` → each element once (Combination Sum II, III),
- loop from \`start\` (not 0) → no reordered duplicates.

The sort-and-break is the pruning. It doesn't change the worst-case bound, but it removes every branch whose next pick would overshoot.`,
  interview: {
    script: `"I'll backtrack, tracking the remaining target. To avoid reordered duplicates like [2, 3, 2] and [3, 2, 2], I only pick candidates in index order: each call loops from a start index. Because a number can be reused, after picking candidates[i] I recurse with i itself, not i plus 1. When remaining hits 0 I record a copy. I sort first, so once a candidate is larger than the remaining target I can break out of the loop — everything after it is larger too. The worst case is exponential, roughly n to the power target over smallest candidate, and the extra space is the recursion depth, at most target over smallest candidate."`,
    keywords: [
      { term: "Unbounded choice", meaning: "Each candidate can be used again: recurse on i." },
      { term: "Remaining target", meaning: "Pass target − sum down instead of recomputing sums." },
      { term: "Sort + break pruning", meaning: "Once one candidate overshoots, all later ones do." },
      { term: "Index order", meaning: "start index prevents permutations of the same combination." },
    ],
    bonus: ["Contrast i, i + 1 and 0 as the recursion start and what each means.", "Mention that counting the combinations (not listing them) is the unbounded knapsack / Coin Change II DP in O(n · T).", "Say the depth bound T/m out loud."],
    mistakes: ["Recursing with i + 1 (no reuse)", "Looping from 0 at every level (duplicate orderings)", "`continue` instead of `break` without sorting — fine, but `break` on unsorted input loses answers", "Not copying the path"],
    followUps: [
      { q: "How many combinations, not the list?", a: "Coin Change II: dp[s] += dp[s − c] for each coin c in the outer loop and sum s in the inner loop. O(n · T)." },
      { q: "Each candidate used at most once, with duplicates in the input?", a: "Combination Sum II: sort, recurse on i + 1, and skip equal siblings with i > start && c[i] === c[i − 1]." },
      { q: "Fewest numbers that reach the target?", a: "Coin Change: BFS over remaining sums, or dp[s] = 1 + min(dp[s − c])." },
    ],
  },
  starter: `function combinationSum(candidates: number[], target: number): number[][] {

}`,
  tests: [
    { args: [[2, 3, 6, 7], 7], expected: [[2, 2, 3], [7]] },
    { args: [[2, 3, 5], 8], expected: [[2, 2, 2, 2], [2, 3, 3], [3, 5]] },
    { args: [[2], 1], expected: [], label: "No combination" },
    { args: [[1], 2], expected: [[1, 1]], label: "Reuse one number" },
    { args: [[8], 8], expected: [[8]], label: "Single candidate equals target" },
    { args: [[7, 3, 2], 7], expected: [[2, 2, 3], [7]], label: "Unsorted candidates" },
  ],
};

export default note;
