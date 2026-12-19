import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "non-overlapping-intervals",
  pattern: "Interval scheduling: sort by end, keep the earliest finisher",
  topics: ["Array", "Dynamic Programming", "Greedy", "Sorting", "Intervals"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "Apple"],
  gist: "Removing the fewest intervals = keeping the most non-overlapping ones. Always keep the interval that ends first; it leaves the most room for the rest.",
  statement: `\`intervals\` is a list of \`[start, end]\` ranges, some of which overlap. What is the **smallest number you must delete** so that no two of the rest overlap?

Sharing just an end point, like \`[1, 2]\` and \`[2, 3]\`, is not an overlap.`,
  constraints: ["1 ≤ intervals.length ≤ 10⁵", "intervals[i].length == 2", "-5 · 10⁴ ≤ startᵢ < endᵢ ≤ 5 · 10⁴"],
  examples: [
    { input: "intervals = [[1, 2], [2, 3], [3, 4], [1, 3]]", output: "1", explain: "Remove [1, 3]; the rest only touch." },
    { input: "intervals = [[1, 2], [1, 2], [1, 2]]", output: "2", explain: "Keep one copy." },
  ],
  predict: [
    { input: "intervals = [[1, 2], [2, 3]]", output: "0", why: "Touching isn't overlapping here." },
    { input: "intervals = [[1, 100], [11, 22], [1, 11], [2, 12]]", output: "2", why: "Keep [1, 11] and [11, 22]; remove [1, 100] and [2, 12]." },
    { input: "Sort by start and keep the earliest starter — correct?", output: "No", why: "[1, 100] starts first but blocks everything." },
  ],
  edgeCases: ["Single interval → 0", "Duplicates", "Touching endpoints (not overlapping)", "Negative coordinates", "One long interval covering many short ones"],
  hints: [
    "Flip it: what's the maximum number of intervals you can keep with no overlaps?",
    "Among the intervals you could pick next, which one leaves the most room for the rest?",
    "Sort by end. Keep a running `lastEnd`. If start ≥ lastEnd, keep it and set lastEnd = end; otherwise count a removal.",
  ],
  approaches: [
    {
      name: "DP: longest chain of non-overlapping intervals",
      idea: "Sort by start. dp[i] = the most intervals that can be kept ending with interval i = 1 + max dp[j] over j < i with end[j] ≤ start[i]. The answer is n − max(dp). Correct without a greedy proof, but quadratic.",
      complexity: { time: "O(n²)", space: "O(n)", why: "Each interval checks every earlier one." },
      code: `function eraseOverlapIntervals(intervals: number[][]): number {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const n = sorted.length;
  const dp = new Array<number>(n).fill(1);
  let best = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (sorted[j][1] <= sorted[i][0]) dp[i] = Math.max(dp[i], dp[j] + 1);
    }
    best = Math.max(best, dp[i]);
  }
  return n - best;
}`,
    },
    {
      name: "Greedy: sort by end",
      idea: "Sort by end time. Keep the first interval, remember its end. For each next interval: if it starts at or after the last kept end, keep it and move lastEnd; otherwise it overlaps, so remove it. Keeping the earliest-ending interval never hurts, because it leaves the most room for later ones.",
      complexity: { time: "O(n log n)", space: "O(n)", why: "Sorting (a copy) dominates; the scan is O(n)." },
      code: `function eraseOverlapIntervals(intervals: number[][]): number {
  const sorted = [...intervals].sort((a, b) => a[1] - b[1]);
  let removed = 0;
  let lastEnd = -Infinity;
  for (const [start, end] of sorted) {
    if (start >= lastEnd) lastEnd = end;
    else removed++;
  }
  return removed;
}`,
    },
  ],
  complexityTalk: `With 10⁵ intervals, the O(n²) DP does 5 × 10⁹ steps — too slow. The greedy is O(n log n).

This is the classic **activity selection** problem. Exchange argument: take any optimal set of kept intervals and let x be its first one. The interval g that ends earliest overall ends no later than x, so replacing x with g keeps the set valid and the same size. Repeat for the rest. Hence picking the earliest finisher each time is optimal.

The interviewer is checking that you sort by **end**, not start, and can say why. Sorting by start also works if, on overlap, you keep the interval with the smaller end — mention it as the equivalent variant.`,
  interview: {
    script: `"Minimising removals is the same as maximising the intervals I keep, which is the activity selection problem. I sort by end time and keep a lastEnd. For each interval, if it starts at or after lastEnd it fits, so I keep it and update lastEnd; otherwise it overlaps something I kept and I count it as removed. Picking the earliest finisher is safe by an exchange argument: in any optimal answer, swapping its first interval for the earliest-ending one keeps it valid and the same size, and it leaves the most room for the rest. O(n log n) for the sort, O(n) for the scan."`,
    keywords: [
      { term: "Activity selection", meaning: "Max non-overlapping intervals: earliest end first." },
      { term: "Sort by end", meaning: "The key choice — not by start, not by length." },
      { term: "Exchange argument", meaning: "Swap in the earliest finisher without losing optimality." },
      { term: "Complement", meaning: "Removed = n − kept." },
    ],
    bonus: ["Explain why sorting by start (alone) or by length fails, with a counterexample.", "Mention the start-sorted variant that keeps the smaller end on conflict.", "Connect to Minimum Arrows to Burst Balloons (same greedy, touching counts as overlap)."],
    mistakes: ["Sorting by start and keeping the first", "Using > instead of ≥ (touching intervals counted as overlap)", "Initialising lastEnd to 0 when coordinates can be negative"],
    followUps: [
      { q: "Minimum arrows to burst balloons?", a: "Same greedy by end; an arrow at lastEnd bursts every balloon starting ≤ lastEnd. Count new arrows when start > lastEnd." },
      { q: "Weighted intervals (maximise total weight)?", a: "Greedy fails. Sort by end, dp[i] = max(dp[i − 1], w[i] + dp[p(i)]) with p(i) found by binary search. O(n log n)." },
    ],
  },
  starter: `function eraseOverlapIntervals(intervals: number[][]): number {

}`,
  tests: [
    { args: [[[1, 2], [2, 3], [3, 4], [1, 3]]], expected: 1 },
    { args: [[[1, 2], [1, 2], [1, 2]]], expected: 2, label: "Duplicates" },
    { args: [[[1, 2], [2, 3]]], expected: 0, label: "Touching endpoints" },
    { args: [[[1, 100], [11, 22], [1, 11], [2, 12]]], expected: 2, label: "Long interval" },
    { args: [[[0, 2], [1, 3], [2, 4], [3, 5], [4, 6]]], expected: 2 },
    { args: [[[-5, -1]]], expected: 0, label: "Single negative interval" },
  ],
};

export default note;
