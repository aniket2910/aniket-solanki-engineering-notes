import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "peak-index-in-a-mountain-array",
  pattern: "Binary search for the first descent",
  topics: ["Array", "Binary Search"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Bloomberg", "Apple"],
  gist: "On a mountain, 'arr[i] > arr[i + 1]' is false then true — the peak is the first index where it turns true.",
  statement: `The numbers in \`arr\` climb strictly up to one highest point and then fall strictly to the end. The highest point is never at either end.

Return its index in **O(log n)** time.`,
  constraints: ["3 ≤ arr.length ≤ 10⁵", "0 ≤ arr[i] ≤ 10⁶", "arr is guaranteed to be a mountain"],
  examples: [
    { input: "arr = [0, 1, 0]", output: "1" },
    { input: "arr = [0, 2, 1, 0]", output: "1" },
    { input: "arr = [0, 10, 5, 2]", output: "1" },
  ],
  predict: [
    { input: "arr = [1, 2, 3, 4, 5, 3]", output: "4", why: "The peak sits one before the end: the first descent is 5 → 3." },
    { input: "Predicate arr[i] > arr[i + 1] on [0, 2, 4, 3, 1]", output: "F, F, T, T", why: "False while climbing, true from the peak onward. The peak is the first true (index 2)." },
    { input: "arr = [3, 5, 3, 2, 0], first mid = 2", output: "arr[2] = 3 > arr[3] = 2 → hi = 2", why: "mid is on the downslope, so the peak is mid or to its left." },
  ],
  edgeCases: ["Peak at index 1", "Peak at index n − 2", "Minimum-length mountain of 3", "Long climb, short descent (and vice versa)"],
  hints: [
    "Compare arr[mid] with arr[mid + 1]. On which side of the peak is mid if arr[mid] < arr[mid + 1]?",
    "If mid is on the upslope, the peak is strictly to the right. If it's on the downslope, the peak is mid or to its left.",
    "lo = 0, hi = n − 1, while lo < hi: arr[mid] < arr[mid + 1] → lo = mid + 1, else hi = mid. Return lo.",
  ],
  approaches: [
    {
      name: "Linear scan for the first descent",
      idea: "Walk from the left; the first i with arr[i] > arr[i + 1] is the peak.",
      complexity: { time: "O(n)", space: "O(1)", why: "Up to n − 1 comparisons." },
      code: `function peakIndexInMountainArray(arr: number[]): number {
  let i = 0;
  while (arr[i] < arr[i + 1]) i++;
  return i;
}`,
    },
    {
      name: "Binary search on the slope",
      idea: "The predicate 'descending at i' is false for the whole climb and true from the peak on. Find its first true: if mid is still climbing, the peak is right of mid; otherwise mid could be the peak, so keep it.",
      complexity: { time: "O(log n)", space: "O(1)", why: "The window halves each step; mid + 1 is in range because mid < hi." },
      code: `function peakIndexInMountainArray(arr: number[]): number {
  let lo = 0;
  let hi = arr.length - 1;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (arr[mid] < arr[mid + 1]) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}`,
    },
  ],
  complexityTalk: `O(log n) from halving; O(1) space. The code is identical to Find Peak Element — the mountain guarantee only means there's exactly one possible answer.

The general lesson is **binary search over a boolean predicate**. Any time a property is false for a prefix and true for the rest, the first-true template finds the boundary in O(log n), whether or not the data itself is sorted.

**Ternary search** also works on a unimodal array (probe at 1/3 and 2/3, drop the lower third), but it needs two comparisons to cut a third of the range. Binary search on the slope cuts half with one comparison — strictly better.`,
  interview: {
    script: `"The array climbs and then falls, so the condition 'arr at i is greater than arr at i plus one' is false along the climb and true from the peak onward. The peak is the first index where it's true, so I binary search for that boundary. At mid, if arr[mid] is less than arr[mid + 1], I'm still climbing and the peak is strictly to the right: lo becomes mid plus 1. Otherwise I'm on the peak or the downslope, so the peak is mid or left of it: hi becomes mid. When lo equals hi, that's the peak. O(log n) time, O(1) space — and since lo < hi, mid plus 1 is always in range."`,
    keywords: [
      { term: "Unimodal array", meaning: "Strictly increases then strictly decreases; one maximum." },
      { term: "First true", meaning: "The peak is the first index where the slope turns down." },
      { term: "Ternary search", meaning: "Works on unimodal functions but costs more comparisons than slope binary search." },
    ],
    bonus: ["Phrase it as a predicate and a boundary.", "Mention it's the same code as Find Peak Element.", "Compare with ternary search."],
    mistakes: ["Reading arr[mid − 1] with mid = 0", "while (lo <= hi) with hi = mid (infinite loop)", "Returning arr[lo] instead of the index", "Checking both neighbours with several branches"],
    followUps: [
      { q: "Find in Mountain Array (search a target)?", a: "Find the peak, then binary search the ascending part; if not found, binary search the descending part with the comparison flipped. 3 × O(log n)." },
      { q: "Longest Mountain in an unsorted array?", a: "One pass counting up-run and down-run lengths; a mountain needs both > 0. O(n)." },
      { q: "Minimum removals to make a mountain array?", a: "LIS from the left and LIS from the right at each index; answer n − max(lis[i] + lds[i] − 1) with both > 1." },
    ],
  },
  starter: `function peakIndexInMountainArray(arr: number[]): number {

}`,
  tests: [
    { args: [[0, 1, 0]], expected: 1, label: "Shortest mountain" },
    { args: [[0, 2, 1, 0]], expected: 1 },
    { args: [[0, 10, 5, 2]], expected: 1 },
    { args: [[1, 2, 3, 4, 5, 3]], expected: 4, label: "Peak at n − 2" },
    { args: [[3, 5, 3, 2, 0]], expected: 1 },
    { args: [[24, 69, 100, 99, 79, 78, 67, 36, 26, 19]], expected: 2 },
  ],
};

export default note;
