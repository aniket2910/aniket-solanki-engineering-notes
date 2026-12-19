import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "candy",
  pattern: "Greedy in two passes: satisfy left neighbours, then right neighbours",
  topics: ["Array", "Greedy"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg", "Uber", "Adobe"],
  gist: "Each child's candy must beat a lower-rated left neighbour and a lower-rated right neighbour. Solve each side in its own pass and take the max.",
  statement: `A row of children each has a score in \`ratings\`. You hand out candies under two rules:

- Nobody goes without: **one candy at least** per child.
- Between two children standing side by side, the one with the **higher score** must get **more**.

What is the **smallest total** that satisfies both?`,
  constraints: ["n == ratings.length", "1 ≤ n ≤ 2 · 10⁴", "0 ≤ ratings[i] ≤ 2 · 10⁴"],
  examples: [
    { input: "ratings = [1, 0, 2]", output: "5", explain: "Give 2, 1, 2." },
    { input: "ratings = [1, 2, 2]", output: "4", explain: "Give 1, 2, 1. Equal neighbours have no constraint between them." },
  ],
  predict: [
    { input: "ratings = [1]", output: "1", why: "One child, one candy." },
    { input: "ratings = [1, 3, 2, 2, 1]", output: "7", why: "1, 2, 1, 2, 1. The equal pair breaks the chain." },
    { input: "ratings = [1, 2, 87, 87, 87, 2, 1]", output: "13", why: "1, 2, 3, 1, 3, 2, 1." },
  ],
  edgeCases: ["Single child", "Equal neighbours (no constraint)", "Strictly decreasing ratings (n + … + 1)", "A peak with a long slope on each side (take the max of both)"],
  hints: [
    "Handle only the left-neighbour rule first. One pass, left to right.",
    "Now handle only the right-neighbour rule, right to left. How do you combine the two answers for each child?",
    "left[i] = ratings[i] > ratings[i−1] ? left[i−1] + 1 : 1. Then from the right: if ratings[i] > ratings[i+1], candy[i] = max(candy[i], candy[i+1] + 1). Sum.",
  ],
  approaches: [
    {
      name: "Relax until stable",
      idea: "Give everyone 1 candy. Repeatedly sweep the line: whenever a child has a higher rating than a neighbour but not more candy, raise them to neighbour + 1. Stop when a sweep changes nothing. Correct, but a long decreasing run needs many sweeps.",
      complexity: { time: "O(n²)", space: "O(n)", why: "Each sweep is O(n), and a strictly decreasing line needs up to n sweeps." },
      code: `function candy(ratings: number[]): number {
  const n = ratings.length;
  const candies = new Array<number>(n).fill(1);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) {
      if (i > 0 && ratings[i] > ratings[i - 1] && candies[i] <= candies[i - 1]) {
        candies[i] = candies[i - 1] + 1;
        changed = true;
      }
      if (i < n - 1 && ratings[i] > ratings[i + 1] && candies[i] <= candies[i + 1]) {
        candies[i] = candies[i + 1] + 1;
        changed = true;
      }
    }
  }
  return candies.reduce((a, b) => a + b, 0);
}`,
    },
    {
      name: "Two passes",
      idea: "Left to right: a child rated higher than the left neighbour gets left + 1, otherwise 1. That satisfies every left rule with the fewest candies. Right to left: a child rated higher than the right neighbour needs at least right + 1, so take the max with what they already have. The max keeps both rules satisfied, and nobody gets more than one of the rules demands.",
      complexity: { time: "O(n)", space: "O(n)", why: "Two linear passes and one candy array." },
      code: `function candy(ratings: number[]): number {
  const n = ratings.length;
  const candies = new Array<number>(n).fill(1);
  for (let i = 1; i < n; i++) {
    if (ratings[i] > ratings[i - 1]) candies[i] = candies[i - 1] + 1;
  }
  for (let i = n - 2; i >= 0; i--) {
    if (ratings[i] > ratings[i + 1]) candies[i] = Math.max(candies[i], candies[i + 1] + 1);
  }
  return candies.reduce((a, b) => a + b, 0);
}`,
    },
  ],
  complexityTalk: `The relaxation is O(n²) on a decreasing line (2 × 10⁴ children → 4 × 10⁸ steps). Two passes are O(n) time, O(n) space.

Why two passes are enough: the left pass computes the **minimum** each child needs to satisfy the left rule alone; the right pass computes the same for the right rule. Each child needs the max of the two, and the max satisfies both rules because both passes only ever look at neighbours' minimal values.

There's an **O(1)-space** single-pass version that counts lengths of increasing and decreasing slopes and adds arithmetic series, adjusting the peak when the down-slope is longer than the up-slope. Mention it; it's rarely required to code.`,
  interview: {
    script: `"Each child has two constraints, one per neighbour, and they're independent, so I handle them separately. Everyone starts with 1. Left to right, if a child's rating beats the left neighbour, they get left neighbour plus 1. Right to left, if a child's rating beats the right neighbour, they need at least right neighbour plus 1, so I take the max with what they already have. The max satisfies both rules and is the minimum that does. Then I sum. Two passes, O(n) time, O(n) space; there's an O(1)-space slope-counting version too. Equal neighbours have no constraint, which is why [1, 2, 2] gives 1, 2, 1."`,
    keywords: [
      { term: "Two-pass greedy", meaning: "One pass per direction, combine with max." },
      { term: "Local constraints", meaning: "Only neighbours matter; each side is solved separately." },
      { term: "Peak", meaning: "Gets max(up-slope length, down-slope length) + 1." },
      { term: "Slope counting", meaning: "O(1)-space version using arithmetic series." },
    ],
    bonus: ["Explain why max (not sum) combines the passes.", "Mention the O(1)-space slope version.", "Call out that equal ratings carry no constraint."],
    mistakes: ["Overwriting instead of taking the max in the second pass", "Giving equal neighbours equal candy (allowed but not required — leads to over-counting)", "Only one pass (misses decreasing runs)"],
    followUps: [
      { q: "Children stand in a circle?", a: "Break the circle at a local minimum (a child no greater than both neighbours) — it can safely get 1 — then run the line version from there." },
      { q: "O(1) extra space?", a: "Track the current up-slope and down-slope lengths; add 1 + 2 + … for each slope and correct the peak with max(up, down)." },
    ],
  },
  starter: `function candy(ratings: number[]): number {

}`,
  tests: [
    { args: [[1, 0, 2]], expected: 5 },
    { args: [[1, 2, 2]], expected: 4, label: "Equal neighbours" },
    { args: [[1]], expected: 1, label: "Single child" },
    { args: [[1, 3, 2, 2, 1]], expected: 7 },
    { args: [[1, 2, 87, 87, 87, 2, 1]], expected: 13 },
    { args: [[5, 4, 3, 2, 1]], expected: 15, label: "Strictly decreasing" },
  ],
};

export default note;
