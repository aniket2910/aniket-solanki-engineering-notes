import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "min-cost-climbing-stairs",
  pattern: "1D linear DP (min over two choices)",
  topics: ["Array", "Dynamic Programming"],
  companies: ["Amazon", "Google", "Microsoft", "Adobe", "Bloomberg"],
  gist: "Climbing Stairs with a price on each step: the count becomes a minimum. dp[i] = cost[i] + min(dp[i − 1], dp[i − 2]).",
  statement: `Standing on step \`i\` costs \`cost[i]\`, and from there you go up **one or two** steps. You may begin on step \`0\` or step \`1\`, and you are done once you are **past the last step**.

What is the **cheapest** way up?`,
  constraints: ["2 ≤ cost.length ≤ 1000", "0 ≤ cost[i] ≤ 999"],
  examples: [
    { input: "cost = [10, 15, 20]", output: "15", explain: "Start on step 1, pay 15, jump two steps to the top." },
    { input: "cost = [1, 100, 1, 1, 1, 100, 1, 1, 100, 1]", output: "6", explain: "Step only on the 1s: indices 0, 2, 4, 6, 7, 9." },
  ],
  predict: [
    { input: "cost = [5, 3]", output: "3", why: "Start on step 1, pay 3, jump one step to the top." },
    { input: "cost = [0, 0, 0]", output: "0", why: "Every step is free." },
    { input: "cost = [1, 2, 3, 4]", output: "4", why: "0 → 2 → top costs 1 + 3 = 4; 1 → 3 → top costs 2 + 4 = 6." },
  ],
  edgeCases: ["Two steps → min of the two", "The top is index n, not n − 1 (a classic off-by-one)", "All zeros → 0"],
  hints: [
    "To stand on step i you paid cost[i]. Where could you have come from?",
    "Define dp[i] = cheapest total to stand on step i (cost[i] included). It is cost[i] plus the cheaper of dp[i − 1] and dp[i − 2].",
    "The top is index n and costs nothing, so the answer is min(dp[n − 1], dp[n − 2]). Keep only two running values.",
  ],
  approaches: [
    {
      name: "Plain recursion",
      idea: "minCost(i) = cost of reaching step i = min(minCost(i − 1) + cost[i − 1], minCost(i − 2) + cost[i − 2]), with minCost(0) = minCost(1) = 0. Answer minCost(n). Exponential because it recomputes the same steps.",
      complexity: { time: "O(2ⁿ)", space: "O(n)", why: "Two branches per call, depth n." },
      code: `function minCostClimbingStairs(cost: number[]): number {
  const reach = (i: number): number => {
    if (i <= 1) return 0;
    return Math.min(reach(i - 1) + cost[i - 1], reach(i - 2) + cost[i - 2]);
  };
  return reach(cost.length);
}`,
    },
    {
      name: "Memoization",
      idea: "Cache reach(i) so each index is solved once.",
      complexity: { time: "O(n)", space: "O(n)", why: "n + 1 states, O(1) work each; memo and stack." },
      code: `function minCostClimbingStairs(cost: number[]): number {
  const memo: number[] = [];
  const reach = (i: number): number => {
    if (i <= 1) return 0;
    if (memo[i] !== undefined) return memo[i];
    return (memo[i] = Math.min(reach(i - 1) + cost[i - 1], reach(i - 2) + cost[i - 2]));
  };
  return reach(cost.length);
}`,
    },
    {
      name: "Tabulation",
      idea: "dp[i] = cheapest cost to arrive at step i (before paying for it). dp[0] = dp[1] = 0. Fill up to dp[n].",
      complexity: { time: "O(n)", space: "O(n)", why: "One loop, one table of n + 1." },
      code: `function minCostClimbingStairs(cost: number[]): number {
  const n = cost.length;
  const dp = new Array<number>(n + 1).fill(0);
  for (let i = 2; i <= n; i++) dp[i] = Math.min(dp[i - 1] + cost[i - 1], dp[i - 2] + cost[i - 2]);
  return dp[n];
}`,
    },
    {
      name: "Two rolling variables",
      idea: "dp[i] reads only dp[i − 1] and dp[i − 2]. Keep those two and slide them forward.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass, two numbers of state." },
      code: `function minCostClimbingStairs(cost: number[]): number {
  let twoBack = 0; // cheapest to arrive at i - 2
  let oneBack = 0; // cheapest to arrive at i - 1
  for (let i = 2; i <= cost.length; i++) {
    const cur = Math.min(oneBack + cost[i - 1], twoBack + cost[i - 2]);
    twoBack = oneBack;
    oneBack = cur;
  }
  return oneBack;
}`,
    },
  ],
  complexityTalk: `With n up to 1000, plain recursion (≈ 2¹⁰⁰⁰ calls) never finishes. The same DP fix as Climbing Stairs applies: n states, O(1) transition each, **O(n) time**; and since only two previous states are read, **O(1) space**.

The interviewer is checking that you can turn a **counting** recurrence into an **optimisation** recurrence (sum → min) and that you place the top correctly at index n. Being explicit about what dp[i] means (cost to *arrive at* i vs cost *including* i) avoids the off-by-one.`,
  interview: {
    script: `"Let dp[i] be the cheapest cost to arrive at step i, before paying for it. I can start on 0 or 1 for free, so dp[0] = dp[1] = 0. To arrive at i, I either paid cost[i − 1] and took one step, or paid cost[i − 2] and took two. So dp[i] = min(dp[i − 1] + cost[i − 1], dp[i − 2] + cost[i − 2]). The top is index n, so the answer is dp[n]. Each step reads only two earlier values, so I keep two variables: O(n) time, O(1) space."`,
    keywords: [
      { term: "State definition", meaning: "dp[i] = cheapest cost to arrive at step i." },
      { term: "Transition", meaning: "min of the two ways in." },
      { term: "Base case", meaning: "dp[0] = dp[1] = 0 because both are free starts." },
      { term: "Rolling variables", meaning: "O(1) space because only two states are read." },
    ],
    bonus: ["State the meaning of dp[i] out loud before writing the transition.", "Show both definitions (arrive-at vs include-cost) give the same answer.", "Mention it is the min-cost version of Climbing Stairs."],
    mistakes: ["Returning dp[n − 1] (the top is past the last step)", "Forgetting that starting at index 1 is free", "Using Math.min on undefined cells at i < 2"],
    followUps: [
      { q: "Return the path, not just the cost?", a: "Keep a parent array: parent[i] = i − 1 or i − 2, whichever gave the min. Walk it back from n." },
      { q: "Allow jumps of 1..k steps?", a: "dp[i] = min over j in 1..k of dp[i − j] + cost[i − j]. O(nk), or O(n) with a monotonic deque for the sliding minimum." },
    ],
  },
  starter: `function minCostClimbingStairs(cost: number[]): number {

}`,
  tests: [
    { args: [[10, 15, 20]], expected: 15 },
    { args: [[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]], expected: 6 },
    { args: [[5, 3]], expected: 3, label: "Two steps" },
    { args: [[0, 0, 0]], expected: 0, label: "All free" },
    { args: [[1, 2, 3, 4]], expected: 4 },
  ],
};

export default note;
