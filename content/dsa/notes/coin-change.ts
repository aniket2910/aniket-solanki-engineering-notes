import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "coin-change",
  pattern: "Unbounded knapsack (min coins)",
  topics: ["Array", "Dynamic Programming", "Breadth-First Search"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg", "Apple", "Uber", "Goldman Sachs", "Walmart"],
  gist: "dp[a] = fewest coins that sum to a. For each amount, try every coin as the last one: dp[a] = 1 + min(dp[a − c]). Greedy fails, DP doesn't.",
  statement: `You are given coin denominations \`coins\` and a target \`amount\`. You have an **unlimited supply** of each coin.

Return the **fewest coins** needed to make up \`amount\`, or \`-1\` if it can't be made.`,
  constraints: ["1 ≤ coins.length ≤ 12", "1 ≤ coins[i] ≤ 2³¹ − 1", "0 ≤ amount ≤ 10⁴"],
  examples: [
    { input: "coins = [1, 2, 5], amount = 11", output: "3", explain: "5 + 5 + 1." },
    { input: "coins = [2], amount = 3", output: "-1", explain: "Only even sums are reachable." },
    { input: "coins = [1], amount = 0", output: "0", explain: "Zero coins make zero." },
  ],
  predict: [
    { input: "coins = [1, 3, 4], amount = 6", output: "2", why: "3 + 3. Greedy takes 4 first and ends with 4 + 1 + 1 = 3 coins." },
    { input: "coins = [2, 5], amount = 3", output: "-1", why: "No combination of 2s and 5s sums to 3." },
    { input: "coins = [5], amount = 0", output: "0", why: "amount 0 needs no coins, regardless of denominations." },
  ],
  edgeCases: ["amount = 0 → 0", "Unreachable amount → -1 (not Infinity)", "Coins larger than amount", "Greedy-breaking sets like [1, 3, 4]"],
  hints: [
    "Greedy (largest coin first) fails on coins [1, 3, 4], amount 6. So think about the last coin used instead.",
    "If the last coin is c, the rest is the best way to make amount − c. Try every c and keep the smallest.",
    "dp[0] = 0, others Infinity. For a from 1 to amount, for each coin c ≤ a: dp[a] = min(dp[a], dp[a − c] + 1). Return dp[amount] or -1 if still Infinity.",
  ],
  approaches: [
    {
      name: "Plain recursion",
      idea: "minCoins(a) = 1 + min over coins of minCoins(a − c), with minCoins(0) = 0 and negative amounts impossible. Exponential: each call branches into every coin.",
      complexity: { time: "O(kᵃ) (k coins, a = amount)", space: "O(amount)", why: "k branches per call, depth up to amount / min coin." },
      code: `function coinChange(coins: number[], amount: number): number {
  const solve = (a: number): number => {
    if (a === 0) return 0;
    if (a < 0) return Infinity;
    let best = Infinity;
    for (const c of coins) best = Math.min(best, solve(a - c) + 1);
    return best;
  };
  const ans = solve(amount);
  return ans === Infinity ? -1 : ans;
}`,
    },
    {
      name: "Memoization",
      idea: "Only amount + 1 distinct sub-amounts exist. Cache each.",
      complexity: { time: "O(amount · k)", space: "O(amount)", why: "amount states, k transitions each; memo plus recursion stack." },
      code: `function coinChange(coins: number[], amount: number): number {
  const memo = new Map<number, number>();
  const solve = (a: number): number => {
    if (a === 0) return 0;
    if (a < 0) return Infinity;
    if (memo.has(a)) return memo.get(a)!;
    let best = Infinity;
    for (const c of coins) best = Math.min(best, solve(a - c) + 1);
    memo.set(a, best);
    return best;
  };
  const ans = solve(amount);
  return ans === Infinity ? -1 : ans;
}`,
    },
    {
      name: "Tabulation (1D, unbounded knapsack)",
      idea: "dp[a] = fewest coins for amount a. Fill a = 1..amount; each cell tries every coin as the last one. Already 1D, so this is also the space-optimal form. Unbounded: dp[a − c] may itself use c again.",
      complexity: { time: "O(amount · k)", space: "O(amount)", why: "amount cells × k coins; one array." },
      code: `function coinChange(coins: number[], amount: number): number {
  const dp = new Array<number>(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
    },
  ],
  complexityTalk: `amount ≤ 10⁴ and k ≤ 12, so O(amount · k) ≈ 1.2 × 10⁵ operations — instant. The recursion without memo branches k ways per level and explodes.

The probe is **why greedy fails**: largest-first works for "canonical" systems like real currency, but [1, 3, 4] for 6 gives 4 + 1 + 1 instead of 3 + 3. Once you show that, DP over the amount is the natural fix.

It is an **unbounded knapsack**: the same coin may be reused, which is why dp[a] reads dp[a − c] from the same row. A **BFS** over amounts (each edge = one coin) gives the same O(amount · k) and finds the minimum in layer order — a good alternative to mention.`,
  interview: {
    script: `"Greedy breaks — coins 1, 3, 4 for amount 6 gives three coins instead of two. So I define dp[a] as the fewest coins to make a. The last coin is some c, leaving a − c, so dp[a] = 1 + min over coins of dp[a − c]. dp[0] = 0 and everything else starts at Infinity, meaning unreachable. I fill a from 1 up to amount, and at the end return dp[amount], or -1 if it's still Infinity. That's O(amount × number of coins) time and O(amount) space. It's the unbounded knapsack, since a coin can be reused."`,
    keywords: [
      { term: "Unbounded knapsack", meaning: "Items (coins) can be used any number of times." },
      { term: "Infinity sentinel", meaning: "Marks unreachable amounts; convert to -1 at the end." },
      { term: "Greedy counterexample", meaning: "[1, 3, 4], amount 6." },
      { term: "BFS alternative", meaning: "Amounts are nodes, coins are edges; shortest path = fewest coins." },
    ],
    bonus: ["Give the greedy counterexample unprompted.", "Mention BFS as an equivalent shortest-path view.", "Contrast with Coin Change II (count ways, loop order matters)."],
    mistakes: ["Initialising dp with 0 instead of Infinity (min always stays 0)", "Returning Infinity instead of -1", "Using amount + 1 as sentinel and forgetting to compare against it at the end", "Using greedy"],
    followUps: [
      { q: "Count the number of combinations instead?", a: "Coin Change II: dp[a] += dp[a − c], with coins in the outer loop so each combination is counted once." },
      { q: "Each coin can be used at most once?", a: "0/1 knapsack: iterate a from amount down to c for each coin so a coin is not reused in the same pass." },
      { q: "Return the actual coins?", a: "Store which coin last improved dp[a]; walk back from amount subtracting that coin." },
    ],
  },
  starter: `function coinChange(coins: number[], amount: number): number {

}`,
  tests: [
    { args: [[1, 2, 5], 11], expected: 3 },
    { args: [[2], 3], expected: -1, label: "Unreachable" },
    { args: [[1], 0], expected: 0, label: "Amount zero" },
    { args: [[1, 3, 4], 6], expected: 2, label: "Greedy fails" },
    { args: [[2, 5, 10, 1], 27], expected: 4 },
    { args: [[3, 7], 20], expected: 4, label: "No coin of 1" },
  ],
};

export default note;
