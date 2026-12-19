import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "unique-paths",
  pattern: "2D grid DP → one row",
  topics: ["Math", "Dynamic Programming", "Combinatorics"],
  companies: ["Google", "Amazon", "Meta", "Microsoft", "Bloomberg", "Apple", "Uber", "Goldman Sachs"],
  gist: "Every cell is reached from above or from the left, so paths(r, c) = paths(r − 1, c) + paths(r, c − 1). One row of memory is enough; the closed form is C(m + n − 2, m − 1).",
  statement: `A robot starts at the top-left of an \`m × n\` grid and wants to reach the bottom-right. It can only move **right** or **down**.

Return the number of **unique paths**.`,
  constraints: ["1 ≤ m, n ≤ 100", "The answer is at most 2 × 10⁹"],
  examples: [
    { input: "m = 3, n = 7", output: "28" },
    { input: "m = 3, n = 2", output: "3", explain: "Right→Down→Down, Down→Down→Right, Down→Right→Down." },
  ],
  predict: [
    { input: "m = 1, n = 5", output: "1", why: "A single row: only right moves." },
    { input: "m = 2, n = 2", output: "2", why: "Right-then-down or down-then-right." },
    { input: "m = 3, n = 3", output: "6", why: "C(4, 2): choose which 2 of 4 moves are downs." },
  ],
  edgeCases: ["m = 1 or n = 1 → 1", "1 × 1 grid → 1 (already there)", "Large grid where the answer nears 2 × 10⁹"],
  hints: [
    "To arrive at a cell, where could the robot have just been?",
    "paths(r, c) = paths(r − 1, c) + paths(r, c − 1). The first row and first column have exactly one path each.",
    "Fill row by row. Each row only needs the row above, and row[c] += row[c − 1] updates it in place. Or: the path is m − 1 downs and n − 1 rights in some order, so C(m + n − 2, m − 1).",
  ],
  approaches: [
    {
      name: "Plain recursion",
      idea: "paths(r, c) = paths(r − 1, c) + paths(r, c − 1), with 1 on the top row and left column. Exponential because cells are recomputed.",
      complexity: { time: "O(2^(m+n))", space: "O(m + n)", why: "Two calls per cell; recursion depth m + n." },
      code: `function uniquePaths(m: number, n: number): number {
  const paths = (r: number, c: number): number => {
    if (r === 0 || c === 0) return 1;
    return paths(r - 1, c) + paths(r, c - 1);
  };
  return paths(m - 1, n - 1);
}`,
    },
    {
      name: "Memoization",
      idea: "Cache paths(r, c) in an m × n table.",
      complexity: { time: "O(m · n)", space: "O(m · n)", why: "One computation per cell." },
      code: `function uniquePaths(m: number, n: number): number {
  const memo = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  const paths = (r: number, c: number): number => {
    if (r === 0 || c === 0) return 1;
    if (memo[r][c]) return memo[r][c];
    return (memo[r][c] = paths(r - 1, c) + paths(r, c - 1));
  };
  return paths(m - 1, n - 1);
}`,
    },
    {
      name: "2D tabulation",
      idea: "Fill the grid top-left to bottom-right; first row and column are 1s.",
      complexity: { time: "O(m · n)", space: "O(m · n)", why: "Every cell once." },
      code: `function uniquePaths(m: number, n: number): number {
  const dp = Array.from({ length: m }, () => new Array<number>(n).fill(1));
  for (let r = 1; r < m; r++)
    for (let c = 1; c < n; c++) dp[r][c] = dp[r - 1][c] + dp[r][c - 1];
  return dp[m - 1][n - 1];
}`,
    },
    {
      name: "One rolling row",
      idea: "Before the update, row[c] holds the value from the row above; row[c − 1] is already the current row's left neighbour. So row[c] += row[c − 1] is the full transition.",
      complexity: { time: "O(m · n)", space: "O(n)", why: "Same work; one row of n numbers." },
      code: `function uniquePaths(m: number, n: number): number {
  const row = new Array<number>(n).fill(1);
  for (let r = 1; r < m; r++)
    for (let c = 1; c < n; c++) row[c] += row[c - 1];
  return row[n - 1];
}`,
    },
  ],
  complexityTalk: `m, n ≤ 100 → at most 10⁴ cells, trivial for DP; plain recursion would be astronomically slow. The row trick takes space from O(m · n) to O(n) (or O(min(m, n)) by swapping).

The **combinatorial** answer is O(min(m, n)): every path is exactly m − 1 downs and n − 1 rights, so the count is C(m + n − 2, m − 1). Compute it with a running product (multiply then divide each step, which stays an integer) to avoid factorial overflow. Interviewers like hearing both, and prefer the DP when obstacles are added.`,
  interview: {
    script: `"Every cell is entered from the cell above or the cell to the left, so paths(r, c) = paths(r − 1, c) + paths(r, c − 1), with the first row and column all 1. I fill it bottom-up. Each row only depends on the row above, so I keep one array: for each new row, row[c] += row[c − 1], since row[c] still holds the value from above. O(m · n) time, O(n) space. There's also a closed form — the path is m − 1 downs and n − 1 rights in any order — so it's C(m + n − 2, m − 1)."`,
    keywords: [
      { term: "Grid DP", meaning: "Each cell from its top and left neighbours." },
      { term: "Rolling row", meaning: "Keep one row; update in place left to right." },
      { term: "Binomial coefficient", meaning: "C(m + n − 2, m − 1) choices of where the downs go." },
    ],
    bonus: ["Give the closed form and compute it without factorial overflow.", "Use the smaller dimension for the row.", "Mention Unique Paths II (obstacles) as the reason DP still matters."],
    mistakes: ["Initialising the first row/column to 0", "Off-by-one: the target is (m − 1, n − 1)", "Computing factorials directly (overflow)"],
    followUps: [
      { q: "Some cells are obstacles (Unique Paths II)?", a: "Same DP, set paths = 0 on an obstacle cell; the first row/column becomes 0 after the first obstacle." },
      { q: "Minimum path sum with cell weights?", a: "dp[r][c] = grid[r][c] + min(dp[r − 1][c], dp[r][c − 1]); same rolling row." },
      { q: "Compute C(m + n − 2, m − 1) safely?", a: "result = 1; for i in 1..k: result = result · (N − k + i) / i. Each prefix is an exact integer." },
    ],
  },
  starter: `function uniquePaths(m: number, n: number): number {

}`,
  tests: [
    { args: [3, 7], expected: 28 },
    { args: [3, 2], expected: 3 },
    { args: [1, 5], expected: 1, label: "Single row" },
    { args: [1, 1], expected: 1, label: "1 × 1 grid" },
    { args: [3, 3], expected: 6 },
    { args: [10, 10], expected: 48620 },
  ],
};

export default note;
