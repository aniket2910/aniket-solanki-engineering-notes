import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "dynamic-programming",
  title: "Dynamic programming: state, transition, base case",
  why: "All nineteen problems in this section are one of four shapes: a line, a knapsack, an interval, or a grid. Name the shape and the state, and the code follows from the recurrence.",
  minutes: 12,
  sections: [
    {
      heading: "What DP is, and when it applies",
      body: `Dynamic programming is **recursion that never solves the same subproblem twice**. It applies when a problem has two properties:

- **Optimal substructure:** the answer for a big input is built from answers for smaller inputs (ways(n) from ways(n − 1) and ways(n − 2)).
- **Overlapping subproblems:** plain recursion asks for the same smaller input many times. Climbing Stairs at n = 45 makes over a billion calls for only 45 distinct questions.

If the subproblems don't overlap (merge sort's halves are disjoint), it's divide and conquer, and caching buys nothing.

**The test to say out loud:** "Draw the recursion tree. Do the same arguments appear in more than one place?" If yes, cache them.`,
    },
    {
      heading: "The three things to write down first",
      body: `Before any code, write these three lines. Interviewers grade them more than the loop.

1. **State:** what one cell means, in words. "dp[i] = fewest coins to make amount i." "dp[i][j] = is s[i..j] a palindrome."
2. **Transition:** how a cell is built from smaller cells. Usually "look at the last choice": the last step, the last coin, the last house, the first cut.
3. **Base case:** the smallest cells, filled by hand. dp[0] = 1 for "ways to make nothing", dp[0] = 0 for "cost of nothing", Infinity for "not reachable yet".

Then the **answer** (dp[n], max of dp, dp[0][n]) and the **fill order** (every cell must be computed after the cells it reads).

| Problem | State | Transition |
| :--- | :--- | :--- |
| Climbing Stairs | ways to reach step i | dp[i − 1] + dp[i − 2] |
| House Robber | best loot from houses 0..i | max(dp[i − 1], dp[i − 2] + nums[i]) |
| Coin Change | fewest coins for amount a | 1 + min dp[a − c] |
| Word Break | can the first i chars be split | some dp[j] && s[j..i) is a word |
| LIS | longest run ending at i | 1 + max dp[j] for nums[j] < nums[i] |
| Unique Paths | paths into cell (r, c) | top + left |
| Cut a Stick | cheapest cost for piece (i, j) | length + min dp[i][k] + dp[k][j] |`,
    },
    {
      heading: "From recursion to a loop: the four steps",
      body: `Every page in this section goes through the same four versions. Learn the conversion once.

1. **Plain recursion.** Write the recurrence as a function. Correct, exponential.
2. **Memoization (top-down).** Add a cache keyed on the arguments. Same code, now O(states × work per state). Easiest to get right because the recursion decides the order.
3. **Tabulation (bottom-up).** Replace the function with an array and a loop. You must choose the fill order yourself: smaller subproblems first. No recursion stack, so no stack overflow.
4. **Space optimisation.** Look at which cells the transition reads. If it reads only the last one or two (Fibonacci-like), keep two variables. If it reads only the previous row (grids, knapsack), keep one row.

\`\`\`ts
// 1. recursion
const ways = (n: number): number => (n <= 2 ? n : ways(n - 1) + ways(n - 2));

// 2. memoization
const memo: number[] = [];
const waysM = (n: number): number => (n <= 2 ? n : (memo[n] ??= waysM(n - 1) + waysM(n - 2)));

// 3. tabulation
const dp = [0, 1, 2];
for (let i = 3; i <= n; i++) dp[i] = dp[i - 1] + dp[i - 2];

// 4. two variables
let a = 1, b = 2;
for (let i = 3; i <= n; i++) [a, b] = [b, a + b];
\`\`\`

**Complexity is always (number of states) × (work per state).** Count both out loud.`,
    },
    {
      heading: "Shape 1 — 1D linear DP",
      body: `The state is one index along an array or string, and each cell reads a few cells just before it.

- **Climbing Stairs, Min Cost Climbing Stairs, Decode Ways:** dp[i] from dp[i − 1] and dp[i − 2]. Decode Ways adds a validity check on each step.
- **House Robber, House Robber II:** take or skip. Taking i means reading dp[i − 2]. The circle in II is removed by solving two lines.
- **Maximum Subarray, Maximum Product Subarray:** the state is "best **ending exactly at** i". That framing turns contiguous-subarray problems linear. Product needs both max and min because a negative flips them.
- **Word Break, LIS:** dp[i] reads **any** earlier j, so the transition is a loop: O(n²) unless something smarter (a word-length bound, binary search on tails) cuts it down.

Almost all of these compress to O(1) or O(n) space because the look-back is short.`,
    },
    {
      heading: "Shape 2 — Knapsack: 0/1 vs unbounded",
      body: `Items, each with a size, and a capacity. The state is "capacity used" (an amount, a target sum). The difference between the two kinds is one loop direction.

\`\`\`ts
// 0/1 knapsack: each item at most once — sweep capacity DOWN
for (const x of items) for (let c = cap; c >= x; c--) dp[c] ||= dp[c - x];

// unbounded knapsack: reuse allowed — sweep capacity UP
for (const x of items) for (let c = x; c <= cap; c++) dp[c] += dp[c - x];
\`\`\`

Sweeping **down** means dp[c − x] still holds the value from before this item, so the item is counted once. Sweeping **up** means dp[c − x] may already include this item, so it can repeat.

- **Partition Equal Subset Sum:** 0/1, boolean, target = total / 2.
- **Coin Change:** unbounded, min coins (Infinity sentinel).
- **Coin Change II:** unbounded, count combinations. Items (coins) on the **outer** loop counts each multiset once; capacity on the outer loop would count orderings (Combination Sum IV).

These run in O(items × capacity): **pseudo-polynomial**, fast only because the numbers are small.`,
    },
    {
      heading: "Shape 3 — Interval DP",
      body: `The state is a range [i, j] of the input, and a range is solved from strictly smaller ranges inside it.

- **Palindromic Substrings, Longest Palindromic Substring:** dp[i][j] = s[i] === s[j] && dp[i + 1][j − 1]. Expanding from each of the 2n − 1 centres is the same recurrence with no table.
- **Minimum Cost to Cut a Stick:** dp[i][j] = (piece length) + min over the first cut k of dp[i][k] + dp[k][j]. The same shape as Matrix Chain Multiplication and Burst Balloons.

**Fill order is the trap.** A plain i-ascending, j-ascending loop reads cells that aren't ready. Fill by **increasing length (gap = j − i)**, or with i descending and j ascending. Typical cost: O(n²) states × O(n) split points = O(n³).`,
    },
    {
      heading: "Shape 4 — Grid DP and other states",
      body: `**Grid DP (Unique Paths):** each cell is reached from a fixed set of neighbours (top, left). Fill row by row and keep one row: row[c] += row[c − 1].

**When DP collapses to greedy (Jump Game I and II):** if the DP table can be summarised by one number — "the farthest index reachable so far" — the O(n²) DP becomes an O(n) scan. Say why it's safe: reachable indexes always form a contiguous prefix.

**When the state should be flipped (Super Egg Drop):** "fewest drops for n floors" needs a min-max over every floor. "Most floors covered by m drops" is a plain sum: f(m, k) = f(m − 1, k − 1) + f(m − 1, k) + 1. If a recurrence is awkward, try swapping which quantity is the answer and which is the index.`,
    },
    {
      heading: "How to approach a new DP problem in the room",
      body: `1. **Brute force first, as recursion.** "At each step I choose X or Y." Say its exponential cost.
2. **Find the repeated arguments.** Those arguments are the state. Fewer arguments is better: drop anything that can be derived.
3. **Memoize.** State the new complexity: states × work per state.
4. **Convert to a table** if asked, naming the fill order.
5. **Shrink the table** by looking at what the transition reads.
6. **Test the base cases out loud:** n = 0, n = 1, an unreachable target, an all-negative array.

If greedy looks tempting, try to break it with a small counterexample first (Coin Change [1, 3, 4] → 6, House Robber [2, 1, 1, 2]). Showing the counterexample is the strongest argument for DP.`,
    },
  ],
  keywords: [
    { term: "Optimal substructure", meaning: "The answer is built from answers to smaller versions." },
    { term: "Overlapping subproblems", meaning: "Plain recursion recomputes the same states." },
    { term: "Memoization", meaning: "Top-down: recursion plus a cache." },
    { term: "Tabulation", meaning: "Bottom-up: fill a table in dependency order." },
    { term: "State / transition / base case", meaning: "What a cell means, how it's built, where it starts." },
    { term: "0/1 vs unbounded knapsack", meaning: "Capacity loop down vs up." },
    { term: "Interval DP", meaning: "State is a range; fill by increasing length." },
    { term: "Pseudo-polynomial", meaning: "Polynomial in a numeric value, not the input size." },
  ],
  bonus: [
    "Write the state definition in words before any code.",
    "Give a greedy counterexample to justify DP.",
    "Say the complexity as states × transition cost.",
    "Offer the space-optimised version and name exactly which cells the transition reads.",
    "Mention the stack-depth risk of memoized recursion on large n, and that tabulation avoids it.",
  ],
  questions: [
    { q: "Memoization or tabulation — which is better?", a: "Same complexity. Memoization is easier to derive and only visits reachable states. Tabulation avoids recursion depth limits and makes space optimisation possible because the fill order is explicit." },
    { q: "How do you know a problem is DP and not greedy?", a: "Look for a small counterexample where the locally best choice is globally wrong. If there is one, and subproblems overlap, it's DP. If an exchange argument proves the greedy choice is always safe, greedy wins." },
    { q: "Why does the 0/1 knapsack loop go downward?", a: "So dp[c − x] still holds the value from before the current item. Going upward would let the item be added again in the same pass, which is the unbounded knapsack." },
    { q: "Why does Coin Change II loop coins on the outside?", a: "Fixing the coin order means each combination is built in only one order. Looping amounts on the outside counts 1+2 and 2+1 separately — that's counting permutations." },
    { q: "What fill order does interval DP need?", a: "Shorter intervals before longer ones: iterate by gap = j − i, or i from right to left with j from i to the right. Each cell then reads only finished cells." },
    { q: "How do you reconstruct the actual choice, not just the value?", a: "Store which option won at each cell (a parent pointer or the chosen split), then walk back from the answer cell." },
  ],
  recap: [
    "DP = recursion + cache; needs optimal substructure and overlapping subproblems.",
    "Write state, transition, base case, answer, fill order — in that order.",
    "Recursion → memoization → tabulation → keep only the cells the transition reads.",
    "Shapes: 1D line (look back 1–2 or any j), knapsack (down = 0/1, up = unbounded), interval (fill by length), grid (one row).",
    "Complexity = number of states × work per state.",
  ],
};

export default note;
