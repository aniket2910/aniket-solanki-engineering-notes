import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "insert-interval",
  pattern: "Intervals: before, overlapping, after — one pass",
  topics: ["Array", "Intervals"],
  companies: ["Google", "Meta", "Amazon", "LinkedIn", "Microsoft", "Bloomberg", "Uber"],
  gist: "The list is already sorted and non-overlapping, so the new interval only touches one contiguous block. Copy what's before, absorb what overlaps, copy what's after.",
  statement: `\`intervals\` is a list of \`[start, end]\` ranges, ordered by start, and no two of them overlap. Add \`newInterval\` and return the list so that it is **still ordered and free of overlaps**. Ranges that now touch or overlap become one.`,
  constraints: ["0 ≤ intervals.length ≤ 10⁴", "intervals[i].length == 2", "0 ≤ startᵢ ≤ endᵢ ≤ 10⁵", "intervals is sorted by startᵢ in ascending order", "newInterval.length == 2", "0 ≤ start ≤ end ≤ 10⁵"],
  examples: [
    { input: "intervals = [[1, 3], [6, 9]], newInterval = [2, 5]", output: "[[1, 5], [6, 9]]" },
    { input: "intervals = [[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], newInterval = [4, 8]", output: "[[1, 2], [3, 10], [12, 16]]", explain: "[4, 8] overlaps [3, 5], [6, 7] and [8, 10]; together they become [3, 10]." },
  ],
  predict: [
    { input: "intervals = [], newInterval = [5, 7]", output: "[[5, 7]]", why: "Nothing to merge with." },
    { input: "intervals = [[1, 5]], newInterval = [6, 8]", output: "[[1, 5], [6, 8]]", why: "5 < 6: no overlap, goes after." },
    { input: "intervals = [[1, 5]], newInterval = [2, 3]", output: "[[1, 5]]", why: "Fully contained — the merged interval is unchanged." },
  ],
  edgeCases: ["Empty list", "New interval goes before everything", "New interval goes after everything", "Touching endpoints ([1, 5] and [5, 7] overlap)", "New interval covers every existing one"],
  hints: [
    "The intervals are sorted and disjoint. Which existing intervals can the new one possibly touch?",
    "Three groups: those that end before the new one starts, those that overlap it, and those that start after it ends.",
    "Push all with end < newStart. Then while start ≤ newEnd, grow newInterval to [min starts, max ends]. Push it. Push the rest.",
  ],
  approaches: [
    {
      name: "Append, sort, merge",
      idea: "Add the new interval to the list, sort by start, and run the standard Merge Intervals sweep. Correct and short, but it throws away the fact that the input was already sorted.",
      complexity: { time: "O(n log n)", space: "O(n)", why: "The sort dominates; the sweep is O(n)." },
      code: `function insert(intervals: number[][], newInterval: number[]): number[][] {
  const all = [...intervals, newInterval].sort((a, b) => a[0] - b[0]);
  const merged: number[][] = [];
  for (const [s, e] of all) {
    const last = merged[merged.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else merged.push([s, e]);
  }
  return merged;
}`,
    },
    {
      name: "One pass in three phases",
      idea: "Walk the sorted list once. Phase 1: copy intervals that end before the new one starts. Phase 2: while an interval starts at or before the new one's end, they overlap — widen the new interval to cover it. Push the widened interval. Phase 3: copy the rest.",
      complexity: { time: "O(n)", space: "O(n)", why: "Each interval is looked at once; the output holds up to n + 1 intervals." },
      code: `function insert(intervals: number[][], newInterval: number[]): number[][] {
  const result: number[][] = [];
  let [start, end] = newInterval;
  let i = 0;
  while (i < intervals.length && intervals[i][1] < start) result.push(intervals[i++]);
  while (i < intervals.length && intervals[i][0] <= end) {
    start = Math.min(start, intervals[i][0]);
    end = Math.max(end, intervals[i][1]);
    i++;
  }
  result.push([start, end]);
  while (i < intervals.length) result.push(intervals[i++]);
  return result;
}`,
    },
  ],
  complexityTalk: `The input is **already sorted**, and the interviewer wants you to use that: O(n) instead of the O(n log n) re-sort. You can't beat O(n) for the output, since it's a new array of up to n + 1 intervals.

A binary search can find the first and last overlapping intervals in O(log n), but building the result is still O(n), so it only helps if the list is updated in place (e.g. a balanced tree of intervals). Mention it as the answer to "what if inserts happen constantly?"

The comparisons are where bugs hide: phase 1 uses \`end < start\` (strictly before), phase 2 uses \`start ≤ end\` (touching counts as overlapping).`,
  interview: {
    script: `"The intervals are sorted and disjoint, so the new interval can only overlap one contiguous run of them. I walk once in three phases. First I copy every interval that ends before the new one starts. Then, while the current interval starts at or before the new one's end, it overlaps, so I stretch the new interval to the min of the starts and the max of the ends. I push that merged interval, then copy everything left. Each interval is visited once, so O(n) time and O(n) for the output. Appending and re-sorting would work but costs O(n log n) and ignores that the input is sorted."`,
    keywords: [
      { term: "Three phases", meaning: "Before, overlapping, after." },
      { term: "Overlap test", meaning: "a.start ≤ b.end && b.start ≤ a.end." },
      { term: "Use the sortedness", meaning: "O(n) instead of re-sorting." },
    ],
    bonus: ["Mention binary search to locate the overlap block.", "Say which comparisons are strict and why.", "Mention an interval tree / ordered map for many inserts."],
    mistakes: ["Using ≤ in phase 1 (touching intervals not merged)", "Forgetting to push the merged interval when nothing overlaps", "Forgetting the empty-list case", "Mutating the input's inner arrays"],
    followUps: [
      { q: "Many inserts over time?", a: "Keep intervals in a balanced BST / ordered map keyed by start; each insert finds its neighbours in O(log n) and merges a few." },
      { q: "Remove an interval instead?", a: "Remove Interval: for each interval, keep the part before the removed range and the part after it, if non-empty." },
    ],
  },
  starter: `function insert(intervals: number[][], newInterval: number[]): number[][] {

}`,
  tests: [
    { args: [[[1, 3], [6, 9]], [2, 5]], expected: [[1, 5], [6, 9]] },
    { args: [[[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8]], expected: [[1, 2], [3, 10], [12, 16]] },
    { args: [[], [5, 7]], expected: [[5, 7]], label: "Empty list" },
    { args: [[[1, 5]], [6, 8]], expected: [[1, 5], [6, 8]], label: "Goes after" },
    { args: [[[3, 5]], [1, 2]], expected: [[1, 2], [3, 5]], label: "Goes before" },
    { args: [[[1, 5]], [5, 7]], expected: [[1, 7]], label: "Touching endpoints" },
  ],
};

export default note;
