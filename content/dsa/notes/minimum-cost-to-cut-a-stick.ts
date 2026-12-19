import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "minimum-cost-to-cut-a-stick",
  pattern: "Interval DP (choose the first split)",
  topics: ["Array", "Dynamic Programming", "Sorting"],
  companies: ["Google", "Amazon", "Microsoft", "Meta", "Uber"],
  gist: "Add the stick's ends to the sorted cuts. dp[i][j] = cheapest way to make every cut strictly between cut i and cut j = (length of that piece) + min over the first cut k of dp[i][k] + dp[k][j].",
  statement: `A wooden stick has length \`n\`, marked at positions \`0..n\`. You must make cuts at every position in \`cuts\`, in any order you choose.

Each cut costs the **current length** of the piece being cut. Return the **minimum total cost**.`,
  constraints: ["2 ≤ n ≤ 10⁶", "1 ≤ cuts.length ≤ min(n − 1, 100)", "1 ≤ cuts[i] ≤ n − 1", "All cuts are distinct"],
  examples: [
    { input: "n = 7, cuts = [1, 3, 4, 5]", output: "16", explain: "Order 3, 5, 1, 4 costs 7 + 4 + 3 + 2 = 16. The given order 1, 3, 4, 5 costs 7 + 6 + 4 + 3 = 20." },
    { input: "n = 9, cuts = [5, 6, 1, 4, 2]", output: "22" },
  ],
  predict: [
    { input: "n = 5, cuts = [2]", output: "5", why: "One cut on the whole stick costs its full length." },
    { input: "n = 10, cuts = [5, 2]", output: "15", why: "Cut 5 (10) then 2 (5) = 15; cut 2 first costs 10 + 8 = 18." },
    { input: "n = 4, cuts = [1, 2, 3]", output: "8", why: "Cut 2 first (4), then 1 and 3 on pieces of 2 each (2 + 2)." },
  ],
  edgeCases: ["One cut → n", "Cuts given unsorted (sort first)", "n huge but few cuts (state must be over cuts, not positions)", "Cuts adjacent to each other"],
  hints: [
    "The order of cuts matters, and trying every order is (m)!. Think about a single piece of the stick: which cut inside it happens first?",
    "Whatever cut k happens first inside a piece, it costs the piece's length and leaves two independent pieces. Index the state by cut positions, not by n (n is up to 10⁶).",
    "Sort cuts, add 0 and n: c = [0, …cuts, n]. dp[i][j] = 0 if j = i + 1, else c[j] − c[i] + min over i < k < j of dp[i][k] + dp[k][j]. Fill by increasing gap j − i. Answer dp[0][m + 1].",
  ],
  approaches: [
    {
      name: "Recursion over pieces",
      idea: "solve(i, j) = cheapest cost to make every cut strictly inside the piece c[i]..c[j]. Try each inner cut first; it costs the piece length plus both halves. Exponential: the same pieces are solved repeatedly.",
      complexity: { time: "Exponential", space: "O(m)", why: "Each piece branches into every inner cut; overlapping pieces are recomputed." },
      code: `function minCost(n: number, cuts: number[]): number {
  const c = [0, ...[...cuts].sort((a, b) => a - b), n];
  const solve = (i: number, j: number): number => {
    if (j - i < 2) return 0;
    let best = Infinity;
    for (let k = i + 1; k < j; k++) best = Math.min(best, solve(i, k) + solve(k, j));
    return best + c[j] - c[i];
  };
  return solve(0, c.length - 1);
}`,
    },
    {
      name: "Memoization",
      idea: "Only (m + 2)² pieces exist. Cache solve(i, j).",
      complexity: { time: "O(m³)", space: "O(m²)", why: "m² states × O(m) choices of the first cut." },
      code: `function minCost(n: number, cuts: number[]): number {
  const c = [0, ...[...cuts].sort((a, b) => a - b), n];
  const size = c.length;
  const memo = Array.from({ length: size }, () => new Array<number>(size).fill(-1));
  const solve = (i: number, j: number): number => {
    if (j - i < 2) return 0;
    if (memo[i][j] !== -1) return memo[i][j];
    let best = Infinity;
    for (let k = i + 1; k < j; k++) best = Math.min(best, solve(i, k) + solve(k, j));
    return (memo[i][j] = best + c[j] - c[i]);
  };
  return solve(0, size - 1);
}`,
    },
    {
      name: "Interval DP, bottom-up by gap",
      idea: "dp[i][j] depends only on strictly smaller pieces, so fill by increasing gap = j − i. Gap 1 (no cut inside) is 0. The answer is the whole stick dp[0][m + 1].",
      complexity: { time: "O(m³)", space: "O(m²)", why: "About m³ / 6 (i, k, j) triples; m ≤ 100 so ≈ 1.7 × 10⁵." },
      code: `function minCost(n: number, cuts: number[]): number {
  const c = [0, ...[...cuts].sort((a, b) => a - b), n];
  const size = c.length;
  const dp = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  for (let gap = 2; gap < size; gap++) {
    for (let i = 0; i + gap < size; i++) {
      const j = i + gap;
      let best = Infinity;
      for (let k = i + 1; k < j; k++) best = Math.min(best, dp[i][k] + dp[k][j]);
      dp[i][j] = best + c[j] - c[i];
    }
  }
  return dp[0][size - 1];
}`,
    },
  ],
  complexityTalk: `The trap is indexing by position: a dp over [0, n] with n = 10⁶ would be 10¹² cells. Indexing by **cut index** gives (m + 2)² ≈ 10⁴ states and O(m³) ≈ 10⁶ work.

This is the classic **interval DP** shape — same as Matrix Chain Multiplication and Burst Balloons: the state is a range, the choice is a split point inside it, and the cost of the range is paid once on top of the two sub-ranges. The fill order must process **shorter intervals first** (by gap), which is what interviewers check in the bottom-up version.

Knuth's optimisation can bring it to O(m²) because the optimal split point is monotone, but that is beyond what is normally expected.`,
  interview: {
    script: `"Trying every order is m factorial. Instead, look at one piece of the stick: whichever cut inside it happens first costs the piece's length and splits it into two independent pieces. So I sort the cuts and add 0 and n as boundaries. dp[i][j] is the minimum cost to make all cuts strictly between boundary i and boundary j. It's c[j] − c[i] plus the min over first cut k of dp[i][k] + dp[k][j]. Pieces with no cut inside cost 0. I fill by increasing gap so smaller intervals are ready. I index by cuts, not by n, since n is up to a million. O(m³) time, O(m²) space."`,
    keywords: [
      { term: "Interval DP", meaning: "State is a range; choose a split point inside it." },
      { term: "Sentinel boundaries", meaning: "Add 0 and n so every piece is between two indexes." },
      { term: "Fill by gap", meaning: "Shorter intervals before longer ones." },
      { term: "Matrix chain family", meaning: "Same recurrence as MCM and Burst Balloons." },
    ],
    bonus: ["Point out the state is over cut indexes, not stick positions.", "Relate it to Matrix Chain Multiplication.", "Mention Knuth's optimisation to O(m²)."],
    mistakes: ["Forgetting to sort the cuts", "DP over stick positions (10⁶ × 10⁶)", "Filling i and j in plain ascending order (dp[k][j] not ready)", "Thinking of the cut as the last one instead of the first, then miscounting the cost"],
    followUps: [
      { q: "Burst Balloons?", a: "Pick the LAST balloon k to burst in (i, j): dp[i][j] = max(dp[i][k] + dp[k][j] + v[i]·v[k]·v[j]). Same interval DP, padded with 1s at the ends." },
      { q: "Matrix Chain Multiplication?", a: "dp[i][j] = min over k of dp[i][k] + dp[k + 1][j] + dims[i]·dims[k + 1]·dims[j + 1]. Same shape, different split cost." },
      { q: "Return the cut order?", a: "Store the best k for each (i, j), then recurse: print k, then the order for (i, k) and (k, j)." },
    ],
  },
  starter: `function minCost(n: number, cuts: number[]): number {

}`,
  tests: [
    { args: [7, [1, 3, 4, 5]], expected: 16 },
    { args: [9, [5, 6, 1, 4, 2]], expected: 22, label: "Unsorted cuts" },
    { args: [5, [2]], expected: 5, label: "One cut" },
    { args: [10, [5, 2]], expected: 15 },
    { args: [4, [1, 2, 3]], expected: 8, label: "Every position cut" },
    { args: [1000000, [500000]], expected: 1000000, label: "Huge n, one cut" },
  ],
};

export default note;
