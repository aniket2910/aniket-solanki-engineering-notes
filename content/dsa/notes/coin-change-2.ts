import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "coin-change-2",
  pattern: "Unbounded knapsack (count combinations)",
  topics: ["Array", "Dynamic Programming"],
  companies: ["Amazon", "Google", "Microsoft", "Bloomberg", "Walmart", "Adobe", "Goldman Sachs"],
  gist: "Count combinations, not orderings: loop coins on the outside and amounts on the inside, so each multiset is built in one fixed coin order. dp[a] += dp[a − coin].",
  statement: `You are given coin denominations \`coins\` and a target \`amount\`, with an **unlimited supply** of each coin.

Return the **number of combinations** that make up \`amount\`. Order doesn't matter: \`1 + 2\` and \`2 + 1\` are the same combination. If it can't be made, return \`0\`.`,
  constraints: ["1 ≤ coins.length ≤ 300", "1 ≤ coins[i] ≤ 5000", "All coins are distinct", "0 ≤ amount ≤ 5000"],
  examples: [
    { input: "amount = 5, coins = [1, 2, 5]", output: "4", explain: "5; 2+2+1; 2+1+1+1; 1+1+1+1+1." },
    { input: "amount = 3, coins = [2]", output: "0" },
    { input: "amount = 10, coins = [10]", output: "1" },
  ],
  predict: [
    { input: "amount = 0, coins = [7]", output: "1", why: "The empty combination makes 0." },
    { input: "amount = 3, coins = [1, 2]", output: "2", why: "1+1+1 and 1+2. Looping amounts on the outside would also count 2+1, giving 3." },
    { input: "amount = 4, coins = [3, 5]", output: "0", why: "No combination." },
  ],
  edgeCases: ["amount = 0 → 1", "Unreachable → 0", "Loop order (combinations vs permutations)", "Coins larger than amount"],
  hints: [
    "Counting with dp[a] = Σ dp[a − c] for every coin double-counts 1+2 and 2+1. How can you force one fixed order?",
    "Decide coin by coin: how many of coin 0, then how many of coin 1, and so on. That fixes the order.",
    "dp[0] = 1. for (coin of coins) for (a = coin; a ≤ amount; a++) dp[a] += dp[a − coin]. Outer coins → combinations.",
  ],
  approaches: [
    {
      name: "Recursion: use coin i again, or move on",
      idea: "ways(i, rem): either use coins[i] (stay at i, since it can repeat) or skip to coin i + 1. Never going back to earlier coins means each combination is generated once. Exponential.",
      complexity: { time: "Exponential", space: "O(amount)", why: "Two branches per call; depth up to amount / smallest coin + number of coins." },
      code: `function change(amount: number, coins: number[]): number {
  const ways = (i: number, rem: number): number => {
    if (rem === 0) return 1;
    if (i === coins.length || rem < 0) return 0;
    return ways(i, rem - coins[i]) + ways(i + 1, rem);
  };
  return ways(0, amount);
}`,
    },
    {
      name: "Memoization on (coin, remaining)",
      idea: "Cache ways(i, rem). n × (amount + 1) states.",
      complexity: { time: "O(n · amount)", space: "O(n · amount)", why: "One computation per state, O(1) each." },
      code: `function change(amount: number, coins: number[]): number {
  const memo = Array.from({ length: coins.length }, () => new Array<number>(amount + 1).fill(-1));
  const ways = (i: number, rem: number): number => {
    if (rem === 0) return 1;
    if (i === coins.length || rem < 0) return 0;
    if (memo[i][rem] !== -1) return memo[i][rem];
    return (memo[i][rem] = ways(i, rem - coins[i]) + ways(i + 1, rem));
  };
  return ways(0, amount);
}`,
    },
    {
      name: "1D tabulation, coins outside",
      idea: "dp[a] = combinations for amount a using the coins processed so far. Adding coin c: dp[a] += dp[a − c], iterating a upward so c can be reused (unbounded). Because coins are the outer loop, a combination only ever adds coins in the given order — no duplicates.",
      complexity: { time: "O(n · amount)", space: "O(amount)", why: "n coins × amount cells; one array." },
      code: `function change(amount: number, coins: number[]): number {
  const dp = new Array<number>(amount + 1).fill(0);
  dp[0] = 1;
  for (const coin of coins) {
    for (let a = coin; a <= amount; a++) dp[a] += dp[a - coin];
  }
  return dp[amount];
}`,
    },
  ],
  complexityTalk: `n ≤ 300 and amount ≤ 5000 → 1.5 × 10⁶ updates. Fine.

The whole question is the **loop order**:
- **Coins outer, amount inner** → combinations (each multiset counted once). This problem.
- **Amount outer, coins inner** → permutations (1+2 and 2+1 both counted). That's Combination Sum IV.

And the **direction** of the amount loop: upward → each coin reusable (unbounded); downward → each coin once (0/1). Being able to say both of those crisply is what the interviewer wants.`,
  interview: {
    script: `"I need combinations, so order mustn't matter. dp[a] is the number of ways to make a, with dp[0] = 1 for the empty combination. I loop over coins on the outside, and for each coin I sweep amounts upward and add dp[a − coin] into dp[a]. Coins outside means every combination is built in the same coin order, so 1+2 and 2+1 aren't both counted. Sweeping upward lets the same coin be used again. O(coins × amount) time and O(amount) space."`,
    keywords: [
      { term: "Combinations vs permutations", meaning: "Coins outer vs amount outer." },
      { term: "Unbounded knapsack", meaning: "Upward sweep allows reuse." },
      { term: "dp[0] = 1", meaning: "One way to make zero: choose nothing." },
    ],
    bonus: ["Contrast with Combination Sum IV (permutations) by swapping loops.", "Contrast with Coin Change (min instead of count).", "Mention modulo if the count could overflow."],
    mistakes: ["Amount loop outside (counts orderings)", "dp[0] = 0 (everything stays 0)", "Downward sweep (turns it into each-coin-once)"],
    followUps: [
      { q: "Count ordered sequences (Combination Sum IV)?", a: "Swap the loops: for a in 1..target, for each num ≤ a: dp[a] += dp[a − num]." },
      { q: "Each coin at most once?", a: "Sweep a downward from amount to coin — the 0/1 knapsack." },
      { q: "Minimum coins instead?", a: "Coin Change: dp[a] = min(dp[a − c] + 1)." },
    ],
  },
  starter: `function change(amount: number, coins: number[]): number {

}`,
  tests: [
    { args: [5, [1, 2, 5]], expected: 4 },
    { args: [3, [2]], expected: 0, label: "Unreachable" },
    { args: [10, [10]], expected: 1 },
    { args: [0, [7]], expected: 1, label: "Amount zero" },
    { args: [3, [1, 2]], expected: 2, label: "Order doesn't matter" },
    { args: [12, [1, 2, 5]], expected: 13 },
  ],
};

export default note;
