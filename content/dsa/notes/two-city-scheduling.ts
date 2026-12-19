import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "two-city-scheduling",
  pattern: "Greedy: sort by the cost difference",
  topics: ["Array", "Greedy", "Sorting"],
  companies: ["Bloomberg", "Amazon", "Google", "Meta", "Microsoft"],
  gist: "Everyone flies somewhere; what matters is how much each person saves by going to A instead of B. Send the n people with the biggest savings to A.",
  statement: `There are \`2n\` people to send to two cities, **\`n\` to each**. Sending person \`i\` costs \`costs[i][0]\` for city A or \`costs[i][1]\` for city B.

What is the **lowest total cost**?`,
  constraints: ["2 · n == costs.length", "2 ≤ costs.length ≤ 100", "costs.length is even", "1 ≤ aCostᵢ, bCostᵢ ≤ 1000"],
  examples: [
    { input: "costs = [[10, 20], [30, 200], [400, 50], [30, 20]]", output: "110", explain: "People 0 and 1 go to A (10 + 30), people 2 and 3 go to B (50 + 20)." },
    { input: "costs = [[259, 770], [448, 54], [926, 667], [184, 139], [840, 118], [577, 469]]", output: "1859" },
  ],
  predict: [
    { input: "costs = [[1, 2], [3, 4]]", output: "5", why: "Both differences are −1, so either split costs 1 + 4 = 2 + 3 = 5." },
    { input: "costs = [[5, 100], [6, 100]]", output: "105", why: "Both prefer A, but only one can go: send the one who saves more (5 vs 100) to A." },
    { input: "Is \"send everyone to their cheaper city\" correct?", output: "No", why: "It can put more than n people in one city." },
  ],
  edgeCases: ["Everyone prefers the same city", "Equal costs for some people (difference 0)", "Smallest input: two people", "Ties in the difference (any order is fine)"],
  hints: [
    "Imagine first sending everyone to B. Moving one person from B to A changes the total by how much?",
    "Moving person i to A changes the total by aᵢ − bᵢ. You must move exactly n people. Which n?",
    "Sort by a − b ascending. The first n go to A, the rest to B. Sum accordingly.",
  ],
  approaches: [
    {
      name: "DP over people and A-count",
      idea: "dp[i][j] = minimum cost for the first i people with exactly j of them in A. Person i either goes to A (from dp[i − 1][j − 1]) or to B (from dp[i − 1][j], valid while i − j ≤ n). The answer is dp[2n][n]. Correct without needing a greedy proof, but quadratic.",
      complexity: { time: "O(n²)", space: "O(n²)", why: "2n people × (n + 1) A-counts, O(1) per cell." },
      code: `function twoCitySchedCost(costs: number[][]): number {
  const total = costs.length;
  const n = total / 2;
  const dp: number[][] = Array.from({ length: total + 1 }, () => new Array<number>(n + 1).fill(Infinity));
  dp[0][0] = 0;
  for (let i = 1; i <= total; i++) {
    const [a, b] = costs[i - 1];
    for (let j = 0; j <= Math.min(i, n); j++) {
      if (i - j <= n && dp[i - 1][j] !== Infinity) dp[i][j] = dp[i - 1][j] + b;
      if (j > 0) dp[i][j] = Math.min(dp[i][j], dp[i - 1][j - 1] + a);
    }
  }
  return dp[total][n];
}`,
    },
    {
      name: "Sort by aCost − bCost",
      idea: "Start from \"everyone to B\". Sending person i to A instead adds aᵢ − bᵢ (negative means it saves money). Exactly n people must switch, so choose the n smallest differences: sort by a − b, send the first half to A and the second half to B.",
      complexity: { time: "O(n log n)", space: "O(n)", why: "One sort of 2n pairs (a copy, to leave the input alone), then one pass." },
      code: `function twoCitySchedCost(costs: number[][]): number {
  const sorted = [...costs].sort((x, y) => x[0] - x[1] - (y[0] - y[1]));
  const n = sorted.length / 2;
  let total = 0;
  for (let i = 0; i < sorted.length; i++) total += i < n ? sorted[i][0] : sorted[i][1];
  return total;
}`,
    },
  ],
  complexityTalk: `With at most 100 people even the DP is instant, so this problem is about **justifying the greedy**, not speed. The exchange argument: suppose an optimal answer sends p to A and q to B with (a_p − b_p) > (a_q − b_q). Swapping them changes the cost by (a_q − b_q) − (a_p − b_p) < 0, so it wasn't optimal. Hence the optimal answer sends the n smallest differences to A.

The trap is the obvious greedy — send each person to their cheaper city — which ignores the "exactly n each" constraint. Saying why that fails is as valuable as the correct answer. Quickselect on the differences gets O(n) average if pushed.`,
  interview: {
    script: `"Think of it as: everyone starts in B, and I must move exactly n people to A. Moving person i changes the cost by a_i minus b_i. To minimise the total I move the n people with the smallest differences — the ones who save the most, or lose the least, by going to A. So I sort by a minus b, send the first half to A and the second half to B. An exchange argument proves it: if someone with a bigger difference went to A while someone with a smaller one went to B, swapping them lowers the cost. Sorting is O(n log n). The naive 'everyone picks their cheaper city' fails because it can overfill one city."`,
    keywords: [
      { term: "Relative cost (a − b)", meaning: "What matters is the saving, not the absolute price." },
      { term: "Exchange argument", meaning: "Swapping an out-of-order pair never hurts, so the sorted choice is optimal." },
      { term: "Balanced constraint", meaning: "Exactly n per city — why per-person greedy fails." },
    ],
    bonus: ["State the exchange argument in one sentence.", "Offer the DP as the safe fallback that needs no proof.", "Mention quickselect for O(n) average."],
    mistakes: ["Sending each person to their cheaper city", "Sorting by aCost alone", "Sorting the caller's array in place without saying so", "Using n = costs.length instead of costs.length / 2"],
    followUps: [
      { q: "Three cities with n each?", a: "The single-difference sort no longer works. Use DP over (person, count in A, count in B) or min-cost flow." },
      { q: "Unbalanced: k people to A and the rest to B?", a: "Same sort by a − b; the first k go to A." },
    ],
  },
  starter: `function twoCitySchedCost(costs: number[][]): number {

}`,
  tests: [
    { args: [[[10, 20], [30, 200], [400, 50], [30, 20]]], expected: 110 },
    { args: [[[259, 770], [448, 54], [926, 667], [184, 139], [840, 118], [577, 469]]], expected: 1859 },
    { args: [[[515, 563], [451, 713], [537, 709], [343, 819], [855, 779], [457, 60], [650, 359], [631, 42]]], expected: 3086 },
    { args: [[[1, 2], [3, 4]]], expected: 5, label: "Ties in difference" },
    { args: [[[5, 100], [6, 100]]], expected: 105, label: "Both prefer the same city" },
  ],
};

export default note;
