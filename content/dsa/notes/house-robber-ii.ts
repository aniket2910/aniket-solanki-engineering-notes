import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "house-robber-ii",
  pattern: "1D linear DP, split a circle into two lines",
  topics: ["Array", "Dynamic Programming"],
  companies: ["Amazon", "Google", "Microsoft", "Adobe", "Bloomberg", "Apple"],
  gist: "In a circle the first and last houses can't both be robbed, so solve two straight streets — one without the last house, one without the first — and take the better.",
  statement: `Houses are arranged in a **circle**, so the first and last house are neighbours. \`nums[i]\` is the money in house \`i\`. Robbing two adjacent houses triggers the alarm.

Return the **maximum amount** you can rob.`,
  constraints: ["1 ≤ nums.length ≤ 100", "0 ≤ nums[i] ≤ 1000"],
  examples: [
    { input: "nums = [2, 3, 2]", output: "3", explain: "Houses 0 and 2 are neighbours in the circle, so rob only house 1." },
    { input: "nums = [1, 2, 3, 1]", output: "4", explain: "Houses 0 and 2." },
  ],
  predict: [
    { input: "nums = [1, 2, 3]", output: "3", why: "Any two houses in a 3-circle are neighbours; take the single largest." },
    { input: "nums = [7]", output: "7", why: "One house has no neighbours. Both sub-ranges would be empty, so this needs a special case." },
    { input: "nums = [200, 3, 140, 20, 10]", output: "340", why: "Without the last house: 200 + 140 = 340. That beats any choice including house 4." },
  ],
  edgeCases: ["One house (both slices would be empty)", "Two houses → the larger", "Three houses → the largest single house"],
  hints: [
    "The circle adds exactly one extra rule compared to House Robber. Which pair of houses does it affect?",
    "House 0 and house n − 1 can't both be robbed. So at least one of them is left out. What if you just removed it?",
    "Answer = max(robLine(nums[0..n − 2]), robLine(nums[1..n − 1])), with a special case for n = 1. robLine is the two-variable House Robber.",
  ],
  approaches: [
    {
      name: "Recursion with a 'first house taken' flag",
      idea: "Recurse over indexes as in House Robber, but remember whether house 0 was robbed; if it was, house n − 1 is off limits. Exponential without caching.",
      complexity: { time: "O(2ⁿ)", space: "O(n)", why: "Two choices per house, depth n." },
      code: `function rob(nums: number[]): number {
  const n = nums.length;
  if (n === 1) return nums[0];
  const best = (i: number, firstTaken: boolean): number => {
    if (i >= n) return 0;
    if (i === n - 1 && firstTaken) return 0;
    return Math.max(best(i + 1, firstTaken), nums[i] + best(i + 2, firstTaken || i === 0));
  };
  return best(0, false);
}`,
    },
    {
      name: "Memoization",
      idea: "Same recursion, cached on (i, firstTaken): 2n states.",
      complexity: { time: "O(n)", space: "O(n)", why: "2n states, O(1) work each." },
      code: `function rob(nums: number[]): number {
  const n = nums.length;
  if (n === 1) return nums[0];
  const memo = [new Array<number>(n).fill(-1), new Array<number>(n).fill(-1)];
  const best = (i: number, ft: number): number => {
    if (i >= n) return 0;
    if (i === n - 1 && ft) return 0;
    if (memo[ft][i] !== -1) return memo[ft][i];
    return (memo[ft][i] = Math.max(best(i + 1, ft), nums[i] + best(i + 2, i === 0 ? 1 : ft)));
  };
  return best(0, 0);
}`,
    },
    {
      name: "Two linear passes",
      idea: "At least one of the first and last houses is skipped. So the answer is the better of House Robber on nums[0..n − 2] and on nums[1..n − 1]. Each pass is the two-variable linear DP.",
      complexity: { time: "O(n)", space: "O(1)", why: "Two passes of n − 1 houses each; two variables per pass." },
      code: `function rob(nums: number[]): number {
  const n = nums.length;
  if (n === 1) return nums[0];
  const line = (lo: number, hi: number): number => {
    let prev2 = 0;
    let prev1 = 0;
    for (let i = lo; i <= hi; i++) {
      const cur = Math.max(prev1, prev2 + nums[i]);
      prev2 = prev1;
      prev1 = cur;
    }
    return prev1;
  };
  return Math.max(line(0, n - 2), line(1, n - 1));
}`,
    },
  ],
  complexityTalk: `Still **O(n) time and O(1) space** — the circle only doubles the constant. The interviewer is testing **problem reduction**: recognising that a new constraint (the wrap-around edge) can be removed by splitting into cases you already know how to solve, instead of inventing a new DP.

Why the split is complete: any valid robbery skips house 0 or skips house n − 1 (or both). The first slice covers every plan that skips n − 1, the second every plan that skips 0, so their max covers everything.`,
  interview: {
    script: `"This is House Robber with one extra edge: the first and last houses are neighbours. In any valid plan, at least one of them is skipped. So I solve the linear problem twice — once on houses 0 to n − 2, once on houses 1 to n − 1 — and take the max. Each linear pass is the take-or-skip DP with two rolling variables. One house is a special case because both slices would be empty. O(n) time, O(1) space."`,
    keywords: [
      { term: "Break the cycle", meaning: "Remove one endpoint to turn the circle into a line." },
      { term: "Case split", meaning: "Exclude first, exclude last; max covers every valid plan." },
      { term: "Reduction", meaning: "Reuse the House Robber solution unchanged." },
    ],
    bonus: ["Argue why the two cases cover every plan.", "Reuse a helper with index bounds instead of slicing arrays (no copies)."],
    mistakes: ["Forgetting n = 1 (both slices empty → returns 0)", "Running only one slice", "Excluding both ends in a single pass (misses plans that use one end)"],
    followUps: [
      { q: "Houses on a tree?", a: "House Robber III: DFS returns (rob, skip) for each node." },
      { q: "Can't rob within k houses of each other?", a: "dp[i] = max(dp[i − 1], dp[i − k − 1] + nums[i]) on a line; same two-slice trick for a circle only if k = 1." },
    ],
  },
  starter: `function rob(nums: number[]): number {

}`,
  tests: [
    { args: [[2, 3, 2]], expected: 3 },
    { args: [[1, 2, 3, 1]], expected: 4 },
    { args: [[1, 2, 3]], expected: 3 },
    { args: [[7]], expected: 7, label: "Single house" },
    { args: [[200, 3, 140, 20, 10]], expected: 340 },
    { args: [[1, 5]], expected: 5, label: "Two houses" },
  ],
};

export default note;
