import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "find-k-closest-elements",
  pattern: "Binary search for the window's left edge",
  topics: ["Array", "Two Pointers", "Binary Search", "Sliding Window", "Sorting", "Heap"],
  companies: ["Meta", "Amazon", "Google", "LinkedIn", "Microsoft", "Uber", "Yandex", "Bloomberg"],
  gist: "The answer is a contiguous window of length k — binary search where that window starts, comparing the two elements that compete for it.",
  statement: `From the **sorted** array \`arr\`, pick the \`k\` values that lie nearest to \`x\` and return them in increasing order.

Nearness is the distance \`|a − x|\`. When two values are equally near, the **smaller** one wins.`,
  constraints: ["1 ≤ k ≤ arr.length ≤ 10⁴", "arr is sorted ascending", "-10⁴ ≤ arr[i], x ≤ 10⁴"],
  examples: [
    { input: "arr = [1, 2, 3, 4, 5], k = 4, x = 3", output: "[1, 2, 3, 4]", explain: "1 and 5 are both 2 away; the tie goes to the smaller, 1." },
    { input: "arr = [1, 1, 2, 3, 4, 5], k = 4, x = -1", output: "[1, 1, 2, 3]", explain: "x is left of everything; take the first k." },
  ],
  predict: [
    { input: "arr = [1, 2, 3, 4, 5], k = 4, x = 10", output: "[2, 3, 4, 5]", why: "x is past the end, so the window hugs the right side." },
    { input: "arr = [1, 3], k = 1, x = 2", output: "[1]", why: "Both are 1 away; the tie-break picks the smaller." },
    { input: "Candidate windows start at 0..n − k. For arr = [1,2,3,4,5], k = 4", output: "start 0 → [1..4], start 1 → [2..5]", why: "Compare x − arr[0] = 2 with arr[4] − x = 2: not greater, so stay left (start 0)." },
  ],
  edgeCases: ["x smaller than every element", "x larger than every element", "Ties (go to the smaller value)", "k = arr.length", "Duplicates in arr", "x not in the array"],
  hints: [
    "The k closest elements in a sorted array are always next to each other. So the answer is arr.slice(start, start + k) for some start. What range can start be in?",
    "Compare two windows that differ by one element: the one starting at mid and the one starting at mid + 1. They compete over arr[mid] and arr[mid + k]. Which should be dropped?",
    "Binary search start in [0, n − k]: if x − arr[mid] > arr[mid + k] − x, arr[mid] is farther, so lo = mid + 1; else hi = mid. Return arr.slice(lo, lo + k).",
  ],
  approaches: [
    {
      name: "Sort by distance",
      idea: "Sort a copy by (|a − x|, a), take the first k, and sort those back into ascending order. Easy to get right, but it ignores that the input is already sorted.",
      complexity: { time: "O(n log n)", space: "O(n)", why: "Sorting n elements dominates." },
      code: `function findClosestElements(arr: number[], k: number, x: number): number[] {
  return [...arr]
    .sort((a, b) => Math.abs(a - x) - Math.abs(b - x) || a - b)
    .slice(0, k)
    .sort((a, b) => a - b);
}`,
    },
    {
      name: "Shrink from both ends",
      idea: "Start with the whole array as the window. While it's longer than k, drop whichever end is farther from x (on a tie, drop the right end, because the smaller value wins).",
      complexity: { time: "O(n − k)", space: "O(1) extra", why: "One element is removed per step until k remain." },
      code: `function findClosestElements(arr: number[], k: number, x: number): number[] {
  let lo = 0;
  let hi = arr.length - 1;
  while (hi - lo + 1 > k) {
    if (x - arr[lo] > arr[hi] - x) lo++;
    else hi--;
  }
  return arr.slice(lo, hi + 1);
}`,
    },
    {
      name: "Binary search the window start",
      idea: "The answer is a window of length k starting somewhere in [0, n − k]. For a candidate start mid, compare arr[mid] (in this window, not the next) with arr[mid + k] (in the next window, not this one). If arr[mid] is strictly farther from x, the best window starts later; otherwise it starts at mid or earlier.",
      complexity: { time: "O(log(n − k) + k)", space: "O(1) extra", why: "Binary search over n − k + 1 starts, then copy k elements for the output." },
      code: `function findClosestElements(arr: number[], k: number, x: number): number[] {
  let lo = 0;
  let hi = arr.length - k;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (x - arr[mid] > arr[mid + k] - x) lo = mid + 1;
    else hi = mid;
  }
  return arr.slice(lo, lo + k);
}`,
    },
  ],
  complexityTalk: `Three tiers: sort by distance O(n log n), shrink-from-both-ends O(n − k), binary search O(log(n − k) + k). The output itself is k elements, so O(k) is a floor for producing it — the binary search is optimal.

**Why compare \`x − arr[mid]\` with \`arr[mid + k] − x\` without abs:** this is the subtle point. If x is far right of both, \`x − arr[mid]\` is large and positive and \`arr[mid + k] − x\` negative, so the window correctly moves right. If x is far left, the reverse. Using \`Math.abs\` on both breaks with duplicates (e.g. arr = [1,1,2,2,2,2,2,3,3], k = 3, x = 3): equal distances with different values make the search go the wrong way.

**Ties:** \`>\` (strict) keeps the left window on a tie, which is what "smaller value wins" means.

A max-heap of size k by distance is O(n log k) — a reasonable answer when the input is *not* sorted.`,
  interview: {
    script: `"In a sorted array the k closest elements are contiguous, so the answer is a window of length k, and I just need its starting index, somewhere from 0 to n minus k. I binary search that start. For a candidate mid, the window starting at mid and the one starting at mid plus 1 differ only by arr[mid] and arr[mid + k]. If x minus arr[mid] is greater than arr[mid + k] minus x, arr[mid] is farther away, so the best window starts later: lo becomes mid plus 1. Otherwise hi becomes mid — ties stay left because the smaller value wins. I deliberately don't take absolute values; the signed comparison handles x lying outside the window. Then I return the slice from lo. O(log(n − k) + k) time."`,
    keywords: [
      { term: "Contiguous window", meaning: "The k closest elements in a sorted array are adjacent." },
      { term: "Binary search on the start index", meaning: "Search [0, n − k], not the values." },
      { term: "Signed comparison", meaning: "x − arr[mid] vs arr[mid + k] − x, no abs." },
      { term: "Tie → smaller value", meaning: "Strict `>` keeps the left window on ties." },
    ],
    bonus: ["Show the three tiers and their complexities.", "Explain why abs breaks with duplicates.", "Mention the heap approach for unsorted input."],
    mistakes: ["Using Math.abs in the comparison", "Search range hi = n − 1 instead of n − k (window overruns)", "`>=` instead of `>` (wrong tie-break)", "Returning the elements sorted by distance instead of ascending"],
    followUps: [
      { q: "What if the array isn't sorted?", a: "Max-heap of size k keyed by (distance, value): O(n log k). Or quickselect by distance, O(n) average, then sort the k." },
      { q: "K closest points to the origin?", a: "Max-heap of size k on squared distance, or quickselect. O(n log k) / O(n) average." },
      { q: "Why is the window contiguous?", a: "If some a in the answer were farther from x than a skipped b between a and x, swapping them would give a closer set. So nothing between included elements can be skipped." },
    ],
  },
  starter: `function findClosestElements(arr: number[], k: number, x: number): number[] {

}`,
  tests: [
    { args: [[1, 2, 3, 4, 5], 4, 3], expected: [1, 2, 3, 4], label: "Tie goes to the smaller" },
    { args: [[1, 1, 2, 3, 4, 5], 4, -1], expected: [1, 1, 2, 3], label: "x left of everything" },
    { args: [[1, 2, 3, 4, 5], 4, 10], expected: [2, 3, 4, 5], label: "x right of everything" },
    { args: [[1, 3], 1, 2], expected: [1] },
    { args: [[1, 1, 2, 2, 2, 2, 2, 3, 3], 3, 3], expected: [2, 3, 3], label: "Duplicates" },
    { args: [[0, 0, 1, 2, 3, 3, 4, 7, 7, 8], 3, 5], expected: [3, 3, 4] },
  ],
};

export default note;
