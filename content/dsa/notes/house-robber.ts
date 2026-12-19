import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "house-robber",
  pattern: "1D linear DP (take or skip)",
  topics: ["Array", "Dynamic Programming"],
  companies: ["Amazon", "Google", "Microsoft", "Cisco", "Adobe", "Apple", "Bloomberg", "LinkedIn"],
  gist: "At each house choose: skip it (keep the best so far) or rob it (its money plus the best from two houses back). dp[i] = max(dp[i − 1], dp[i − 2] + nums[i]).",
  statement: `Houses along a street hold \`nums[i]\` money each. Robbing **two adjacent houses** triggers the alarm.

Return the **maximum amount** you can rob without robbing two neighbours.`,
  constraints: ["1 ≤ nums.length ≤ 100", "0 ≤ nums[i] ≤ 400"],
  examples: [
    { input: "nums = [1, 2, 3, 1]", output: "4", explain: "Rob houses 0 and 2: 1 + 3." },
    { input: "nums = [2, 7, 9, 3, 1]", output: "12", explain: "Rob houses 0, 2 and 4: 2 + 9 + 1." },
  ],
  predict: [
    { input: "nums = [2, 1, 1, 2]", output: "4", why: "Houses 0 and 3. Skipping two houses in a row is allowed, so a pure odd/even split (3 each) is not the answer." },
    { input: "nums = [5]", output: "5", why: "One house: rob it." },
    { input: "nums = [1, 10, 1]", output: "10", why: "The middle house alone beats both ends together (2)." },
  ],
  edgeCases: ["One house", "Two houses → the larger", "Skipping two in a row is sometimes best", "Zeros in the array"],
  hints: [
    "Look at the last house. Either it is robbed or it is not. What does each case leave you with?",
    "If you rob house i, you cannot rob i − 1, so add nums[i] to the best answer for houses 0..i − 2. If you skip it, the answer is the best for 0..i − 1.",
    "dp[i] = max(dp[i − 1], dp[i − 2] + nums[i]). Only two previous values are used, so keep `prev2`, `prev1`.",
  ],
  approaches: [
    {
      name: "Plain recursion",
      idea: "best(i) = max(best(i − 1), best(i − 2) + nums[i]) over houses 0..i. Exponential: the same suffixes are solved repeatedly.",
      complexity: { time: "O(2ⁿ)", space: "O(n)", why: "Two calls per level, depth n." },
      code: `function rob(nums: number[]): number {
  const best = (i: number): number => {
    if (i < 0) return 0;
    return Math.max(best(i - 1), best(i - 2) + nums[i]);
  };
  return best(nums.length - 1);
}`,
    },
    {
      name: "Memoization",
      idea: "Cache best(i). Each index is solved once.",
      complexity: { time: "O(n)", space: "O(n)", why: "n states, O(1) work each, memo plus stack." },
      code: `function rob(nums: number[]): number {
  const memo = new Array<number>(nums.length).fill(-1);
  const best = (i: number): number => {
    if (i < 0) return 0;
    if (memo[i] !== -1) return memo[i];
    return (memo[i] = Math.max(best(i - 1), best(i - 2) + nums[i]));
  };
  return best(nums.length - 1);
}`,
    },
    {
      name: "Tabulation",
      idea: "dp[i + 1] = best for the first i + 1 houses, with dp[0] = 0 (no houses). Shifting by one avoids negative indexes.",
      complexity: { time: "O(n)", space: "O(n)", why: "One loop, table of n + 1." },
      code: `function rob(nums: number[]): number {
  const dp = new Array<number>(nums.length + 1).fill(0);
  dp[1] = nums[0];
  for (let i = 1; i < nums.length; i++) dp[i + 1] = Math.max(dp[i], dp[i - 1] + nums[i]);
  return dp[nums.length];
}`,
    },
    {
      name: "Two rolling variables",
      idea: "Keep `prev1` (best up to the previous house) and `prev2` (best up to two houses back). For each house, the new best is max(prev1, prev2 + money).",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass, two numbers." },
      code: `function rob(nums: number[]): number {
  let prev2 = 0; // best up to i - 2
  let prev1 = 0; // best up to i - 1
  for (const money of nums) {
    const cur = Math.max(prev1, prev2 + money);
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
    },
  ],
  complexityTalk: `The brute force over all non-adjacent subsets is exponential (Fibonacci-many subsets). DP gives n states × O(1) transition = **O(n) time**, and since the transition reads only two earlier states, **O(1) space**.

What the interviewer probes: the **take/skip** decision and its exclusion rule (taking i forbids i − 1). Greedy fails (taking the largest house first, or all even indexes): [2, 1, 1, 2] breaks the odd/even split. Showing a counterexample for greedy is the strongest way to justify DP.`,
  interview: {
    script: `"At each house I have two choices. Skip it, and the best is whatever I had up to the previous house. Rob it, and I can't have robbed the previous one, so it's this house's money plus the best up to two houses back. So dp[i] = max(dp[i − 1], dp[i − 2] + nums[i]). Greedy like odd versus even indexes fails on [2, 1, 1, 2]. The transition reads only the last two values, so I keep two variables: one pass, O(n) time, O(1) space."`,
    keywords: [
      { term: "Take or skip", meaning: "The binary choice at every index." },
      { term: "Non-adjacent constraint", meaning: "Taking i means reading from i − 2, not i − 1." },
      { term: "Optimal substructure", meaning: "The best for 0..i uses the best for shorter prefixes." },
      { term: "O(1) space DP", meaning: "Two rolling values." },
    ],
    bonus: ["Give the [2, 1, 1, 2] counterexample to odd/even greedy.", "Mention House Robber II (circle) and III (tree) as the follow-up family.", "Explain how to reconstruct which houses were robbed."],
    mistakes: ["Assuming the answer alternates strictly (odd vs even)", "Reading nums[1] when there is one house", "Initialising prev with nums[0] and then adding it again"],
    followUps: [
      { q: "Houses are in a circle (first and last are neighbours)?", a: "Run the linear solution twice — on nums[0..n − 2] and nums[1..n − 1] — and take the max. That is House Robber II." },
      { q: "Houses form a binary tree?", a: "Post-order DFS returning a pair (robThis, skipThis): robThis = val + skip(left) + skip(right); skipThis = max of each child's pair. House Robber III." },
      { q: "Which houses were robbed?", a: "Fill the dp table, then walk back: if dp[i] === dp[i − 1], house i was skipped; otherwise it was robbed and jump to i − 2." },
    ],
  },
  starter: `function rob(nums: number[]): number {

}`,
  tests: [
    { args: [[1, 2, 3, 1]], expected: 4 },
    { args: [[2, 7, 9, 3, 1]], expected: 12 },
    { args: [[2, 1, 1, 2]], expected: 4, label: "Skip two in a row" },
    { args: [[5]], expected: 5, label: "Single house" },
    { args: [[1, 10, 1]], expected: 10 },
    { args: [[0, 0, 0]], expected: 0, label: "All zeros" },
  ],
};

export default note;
