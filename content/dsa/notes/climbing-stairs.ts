import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "climbing-stairs",
  pattern: "1D linear DP (Fibonacci)",
  topics: ["Dynamic Programming", "Math", "Memoization"],
  companies: ["Amazon", "Google", "Adobe", "Apple", "Microsoft", "Bloomberg", "Uber"],
  gist: "The last move onto step n came from n − 1 or n − 2, so ways(n) = ways(n − 1) + ways(n − 2). It is Fibonacci, and the problem is a test of spotting that recurrence.",
  statement: `A staircase has \`n\` steps, and you go up **one or two** at a time. How many **different sequences** of moves take you exactly to the top?`,
  constraints: ["1 ≤ n ≤ 45"],
  examples: [
    { input: "n = 2", output: "2", explain: "1 + 1, or 2." },
    { input: "n = 3", output: "3", explain: "1 + 1 + 1, 1 + 2, 2 + 1." },
  ],
  predict: [
    { input: "n = 1", output: "1", why: "One single step. The only base case that is not a sum." },
    { input: "n = 5", output: "8", why: "1, 2, 3, 5, 8: each value is the sum of the two before it." },
    { input: "n = 10", output: "89", why: "Fibonacci shifted by one: ways(n) = F(n + 1)." },
  ],
  edgeCases: ["n = 1 → 1 (no n − 2 to read)", "n = 2 → 2", "n = 45 → 1,836,311,903, still fits in a JS number (and a 32-bit int)"],
  hints: [
    "Think about the very last move. Where could you have been standing just before it?",
    "If you were on step n − 1 or n − 2 just before the end, the ways to reach n are the ways to reach each of those, added together.",
    "ways(1) = 1, ways(2) = 2, ways(n) = ways(n − 1) + ways(n − 2). Only the last two values are ever read, so keep two variables and roll them forward.",
  ],
  approaches: [
    {
      name: "Plain recursion",
      idea: "Write the recurrence directly: ways(n) = ways(n − 1) + ways(n − 2). Correct, but the call tree branches twice per level and recomputes the same steps again and again; ways(3) alone is computed many times when n is large.",
      complexity: { time: "O(2ⁿ) (≈ φⁿ)", space: "O(n)", why: "Two calls per level, depth n. The stack holds one path of length n." },
      code: `function climbStairs(n: number): number {
  if (n <= 2) return n;
  return climbStairs(n - 1) + climbStairs(n - 2);
}`,
    },
    {
      name: "Memoization (top-down)",
      idea: "Same recursion, but store each answer in an array the first time it is computed. Every n is now solved once, so the tree collapses to a line.",
      complexity: { time: "O(n)", space: "O(n)", why: "n distinct states, O(1) work each; memo array plus a recursion stack of depth n." },
      code: `function climbStairs(n: number): number {
  const memo: number[] = [];
  const ways = (i: number): number => {
    if (i <= 2) return i;
    if (memo[i] !== undefined) return memo[i];
    return (memo[i] = ways(i - 1) + ways(i - 2));
  };
  return ways(n);
}`,
    },
    {
      name: "Tabulation (bottom-up)",
      idea: "Fill dp[1..n] from the smallest step up. dp[i] reads dp[i − 1] and dp[i − 2], which are already filled. No recursion, no stack.",
      complexity: { time: "O(n)", space: "O(n)", why: "One loop over n cells." },
      code: `function climbStairs(n: number): number {
  if (n <= 2) return n;
  const dp = new Array<number>(n + 1);
  dp[1] = 1;
  dp[2] = 2;
  for (let i = 3; i <= n; i++) dp[i] = dp[i - 1] + dp[i - 2];
  return dp[n];
}`,
    },
    {
      name: "Two rolling variables",
      idea: "dp[i] only reads the two cells before it, so the array is wasted memory. Keep `prev2` and `prev1` and slide them forward one step at a time.",
      complexity: { time: "O(n)", space: "O(1)", why: "One loop; two numbers of state." },
      code: `function climbStairs(n: number): number {
  if (n <= 2) return n;
  let prev2 = 1; // ways(i - 2)
  let prev1 = 2; // ways(i - 1)
  for (let i = 3; i <= n; i++) {
    const cur = prev1 + prev2;
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
    },
  ],
  complexityTalk: `Plain recursion is O(φⁿ) ≈ O(1.618ⁿ): at n = 45 that is over a billion calls and several seconds. The cause is **overlapping subproblems**: ways(40) is recomputed inside ways(42), ways(41), and so on.

Memoization stores each of the n answers once, so the work drops to O(n). Tabulation does the same in a loop without the recursion stack. Because each state reads only the previous two, the table shrinks to two variables: **O(n) time, O(1) space**.

The probe is whether you can name both DP ingredients: **optimal substructure** (the answer for n is built from answers for smaller n) and **overlapping subproblems** (the same smaller n is needed many times). There is also an O(log n) matrix-power solution, worth mentioning, rarely asked for.`,
  interview: {
    script: `"The last move onto step n is either a 1-step from n − 1 or a 2-step from n − 2, and those two sets of paths don't overlap. So ways(n) = ways(n − 1) + ways(n − 2), with ways(1) = 1 and ways(2) = 2. That's Fibonacci. Plain recursion is exponential because the same steps get recomputed, so I'd memoize it, or better, build it bottom-up. Since each value only needs the previous two, I keep two variables and roll them forward. O(n) time, O(1) space."`,
    keywords: [
      { term: "Recurrence relation", meaning: "ways(n) = ways(n − 1) + ways(n − 2)." },
      { term: "Overlapping subproblems", meaning: "The same smaller n is solved many times by plain recursion." },
      { term: "Memoization", meaning: "Cache each answer the first time; top-down DP." },
      { term: "Tabulation", meaning: "Fill the table from the base cases up; bottom-up DP." },
      { term: "Space optimisation", meaning: "Keep only the states the transition reads (here, two)." },
    ],
    bonus: ["Point out it is Fibonacci shifted by one: ways(n) = F(n + 1).", "Mention the O(log n) matrix exponentiation of [[1,1],[1,0]].", "Explain why the two cases do not double-count: they differ in the last move."],
    mistakes: ["Base case ways(0) handled inconsistently (it is 1 if used, but the problem starts at n = 1)", "Returning the plain recursion as final — it times out near n = 45", "Swapping prev1 and prev2 in the wrong order and losing a value"],
    followUps: [
      { q: "What if you can climb 1, 2 or 3 steps?", a: "ways(n) = ways(n − 1) + ways(n − 2) + ways(n − 3). Keep three variables." },
      { q: "What if the allowed step sizes are a set `steps`?", a: "ways(n) = Σ ways(n − s) for s in steps. O(n · |steps|) — the same shape as Combination Sum IV." },
      { q: "Some steps are broken and cannot be stepped on?", a: "Set ways(i) = 0 for a broken step; the recurrence is otherwise unchanged." },
    ],
  },
  starter: `function climbStairs(n: number): number {

}`,
  tests: [
    { args: [2], expected: 2 },
    { args: [3], expected: 3 },
    { args: [1], expected: 1, label: "Single step" },
    { args: [5], expected: 8 },
    { args: [10], expected: 89 },
    { args: [30], expected: 1346269, label: "Larger n" },
  ],
};

export default note;
