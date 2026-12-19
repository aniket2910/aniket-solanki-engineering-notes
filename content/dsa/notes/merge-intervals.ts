import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "merge-intervals",
  pattern: "Intervals: sort by start, sweep and extend the last",
  topics: ["Array", "Sorting", "Intervals"],
  companies: ["Meta", "Google", "Amazon", "Microsoft", "Bloomberg", "Apple", "Salesforce", "Uber"],
  gist: "After sorting by start, an interval either overlaps the last merged one (extend its end) or starts a new block.",
  statement: `\`intervals\` is a list of \`[start, end]\` ranges in any order. Combine all ranges that overlap, and return the smallest list of separate ranges that covers the same ground.`,
  constraints: ["1 ≤ intervals.length ≤ 10⁴", "intervals[i].length == 2", "0 ≤ startᵢ ≤ endᵢ ≤ 10⁴"],
  examples: [
    { input: "intervals = [[1, 3], [2, 6], [8, 10], [15, 18]]", output: "[[1, 6], [8, 10], [15, 18]]", explain: "[1, 3] and [2, 6] overlap." },
    { input: "intervals = [[1, 4], [4, 5]]", output: "[[1, 5]]", explain: "Touching at 4 counts as overlapping." },
  ],
  predict: [
    { input: "intervals = [[1, 4], [2, 3]]", output: "[[1, 4]]", why: "[2, 3] is inside [1, 4]; the end must be max(4, 3), not 3." },
    { input: "intervals = [[1, 4], [0, 4]]", output: "[[0, 4]]", why: "Unsorted input — sort first, or [0, 4] looks separate." },
    { input: "intervals = [[5, 6]]", output: "[[5, 6]]", why: "Nothing to merge." },
  ],
  edgeCases: ["Single interval", "Unsorted input", "Nested intervals (keep the max end)", "Touching endpoints", "Everything merges into one"],
  hints: [
    "Two intervals overlap when one starts before the other ends. Which order makes that easy to check?",
    "After sorting by start, an interval can only overlap the most recently merged interval.",
    "Sort by start. For each [s, e]: if s ≤ last end, last end = max(last end, e); else push [s, e].",
  ],
  approaches: [
    {
      name: "Merge pairs until nothing changes",
      idea: "Repeatedly scan all pairs; whenever two intervals overlap, replace them with their union and start over. Stop when a full scan makes no merge. Needs no sorting insight, but each restart rescans all pairs.",
      complexity: { time: "O(n³)", space: "O(n)", why: "Up to n merges, each found by an O(n²) pair scan." },
      code: `function merge(intervals: number[][]): number[][] {
  const list = intervals.map(([s, e]) => [s, e]);
  let changed = true;
  while (changed) {
    changed = false;
    outer: for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (list[i][0] <= list[j][1] && list[j][0] <= list[i][1]) {
          list[i] = [Math.min(list[i][0], list[j][0]), Math.max(list[i][1], list[j][1])];
          list.splice(j, 1);
          changed = true;
          break outer;
        }
      }
    }
  }
  return list.sort((a, b) => a[0] - b[0]);
}`,
    },
    {
      name: "Sort by start, sweep",
      idea: "Sort by start. Walk the intervals keeping the merged list. If the current interval starts at or before the last merged interval's end, they overlap: extend that end to the max of the two. Otherwise there's a gap, so start a new merged interval.",
      complexity: { time: "O(n log n)", space: "O(n)", why: "Sorting dominates; the sweep is O(n). The output (and the sort's copy) is O(n)." },
      code: `function merge(intervals: number[][]): number[][] {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: number[][] = [];
  for (const [s, e] of sorted) {
    const last = merged[merged.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else merged.push([s, e]);
  }
  return merged;
}`,
    },
  ],
  complexityTalk: `Sorting is the whole trick: once intervals are ordered by start, an interval can only overlap the **last** merged interval (anything earlier ends before that one started or was already absorbed). The sweep is O(n), so the total is O(n log n), bounded by the sort.

Interviewers probe two details: \`Math.max\` on the end (nested intervals like [1, 4] and [2, 3]), and whether touching endpoints count as overlapping (here they do: \`s ≤ last end\`). Ask about the second one if the statement doesn't say.

If the coordinates are small integers, a counting / sweep-line approach over the range works in O(n + range) without sorting.`,
  interview: {
    script: `"I sort the intervals by start. After that, an interval can only overlap the last interval I've merged, because everything before it ends earlier. So I sweep: if the current interval's start is at or before the last merged end, they overlap and I set the last end to the max of the two ends — max matters for nested intervals. Otherwise there's a gap, and I push the current interval as a new block. Sorting is O(n log n), the sweep is O(n), and the output is O(n) space. I'm treating touching intervals like [1, 4] and [4, 5] as overlapping, which matches the examples."`,
    keywords: [
      { term: "Sort by start", meaning: "Overlaps can then only involve the last merged interval." },
      { term: "Sweep", meaning: "One left-to-right pass over sorted events." },
      { term: "max(end)", meaning: "Handles nested intervals." },
      { term: "Closed vs half-open", meaning: "Whether touching endpoints overlap." },
    ],
    bonus: ["Clarify touching-endpoint semantics up front.", "Copy before sorting so the caller's array isn't reordered.", "Mention the sweep-line/difference-array approach for small coordinate ranges."],
    mistakes: ["Forgetting to sort", "Setting last end = e instead of max (breaks nested intervals)", "Sorting with the default comparator (string order)", "Using < instead of ≤ for touching intervals"],
    followUps: [
      { q: "Intervals arrive as a stream?", a: "Keep them in an ordered map / balanced BST by start; each new interval merges with its neighbours in O(log n)." },
      { q: "Minimum meeting rooms?", a: "Sort starts and ends separately and sweep, or use a min-heap of end times: the max number of simultaneous intervals." },
      { q: "Total covered length?", a: "Merge, then sum end − start over the merged list." },
    ],
  },
  starter: `function merge(intervals: number[][]): number[][] {

}`,
  tests: [
    { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
    { args: [[[1, 4], [4, 5]]], expected: [[1, 5]], label: "Touching endpoints" },
    { args: [[[1, 4], [0, 4]]], expected: [[0, 4]], label: "Unsorted input" },
    { args: [[[1, 4], [2, 3]]], expected: [[1, 4]], label: "Nested interval" },
    { args: [[[5, 6]]], expected: [[5, 6]], label: "Single interval" },
    { args: [[[2, 3], [4, 5], [6, 7], [1, 10]]], expected: [[1, 10]], label: "One covers all" },
  ],
};

export default note;
