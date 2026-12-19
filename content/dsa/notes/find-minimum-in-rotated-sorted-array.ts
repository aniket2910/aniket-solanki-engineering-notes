import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "find-minimum-in-rotated-sorted-array",
  pattern: "Binary search: compare mid with hi",
  topics: ["Array", "Binary Search"],
  companies: ["Amazon", "Microsoft", "Meta", "Google", "Bloomberg", "Goldman Sachs", "Adobe"],
  gist: "The minimum is where the drop is; nums[mid] > nums[hi] says the drop is to the right of mid.",
  statement: `Take a sorted array with no repeats, cut it somewhere, and swap the two parts: \`[1, 3, 5, 8]\` may become \`[5, 8, 1, 3]\`. It may also be left as it was.

Given such an array \`nums\`, return its **smallest** value in **O(log n)** time.`,
  constraints: ["1 ≤ n ≤ 5000", "-5000 ≤ nums[i] ≤ 5000", "All values are unique", "nums is sorted and rotated between 1 and n times"],
  examples: [
    { input: "nums = [3, 4, 5, 1, 2]", output: "1" },
    { input: "nums = [4, 5, 6, 7, 0, 1, 2]", output: "0" },
    { input: "nums = [11, 13, 15, 17]", output: "11", explain: "Rotated n times — back to sorted." },
  ],
  predict: [
    { input: "nums = [2, 1]", output: "1", why: "mid = 0: nums[0] = 2 > nums[1] = 1, so lo = 1." },
    { input: "nums = [1, 2, 3]", output: "1", why: "nums[mid] < nums[hi] every time, so hi keeps moving left to 0." },
    { input: "Why compare with nums[hi] and not nums[lo]?", output: "nums[mid] > nums[lo] holds for both [3,4,5,1,2] and [1,2,3,4,5]", why: "Comparing with lo can't tell 'not rotated' from 'drop on the right'; comparing with hi always can." },
  ],
  edgeCases: ["Not rotated (or rotated n times)", "Single element", "Two elements", "Minimum at the last index", "Negative numbers"],
  hints: [
    "In a rotated sorted array, the minimum sits right after the only 'drop'. If you look at nums[mid] and nums[hi], what does nums[mid] > nums[hi] tell you?",
    "If nums[mid] > nums[hi], the drop is between mid and hi, so the minimum is strictly right of mid. Otherwise mid..hi is sorted and the minimum is mid or to its left.",
    "lo = 0, hi = n − 1, while lo < hi: if nums[mid] > nums[hi] lo = mid + 1, else hi = mid. Return nums[lo].",
  ],
  approaches: [
    {
      name: "Linear scan",
      idea: "Take the minimum of all elements, or find the first index where nums[i] < nums[i − 1]. O(n), which breaks the requirement.",
      complexity: { time: "O(n)", space: "O(1)", why: "Reads every element in the worst case." },
      code: `function findMin(nums: number[]): number {
  let min = nums[0];
  for (const x of nums) if (x < min) min = x;
  return min;
}`,
    },
    {
      name: "Binary search against the right end",
      idea: "Keep [lo, hi] containing the minimum. If nums[mid] > nums[hi], the right part has the drop, so the minimum is in [mid + 1, hi]. Otherwise [mid, hi] is sorted, so the minimum is in [lo, mid] — mid itself may be it. Stop when lo === hi.",
      complexity: { time: "O(log n)", space: "O(1)", why: "The window halves each step." },
      code: `function findMin(nums: number[]): number {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] > nums[hi]) lo = mid + 1;
    else hi = mid;
  }
  return nums[lo];
}`,
    },
  ],
  complexityTalk: `O(log n) because the window halves every step. This is the **first-true** template again: the predicate "nums[i] ≤ nums[n − 1]" is false for the left run and true from the minimum onward, and you're looking for the first index where it's true.

**Why compare with hi, not lo:** \`nums[mid] > nums[lo]\` is true both for an unrotated array (min on the left) and for a rotated one with the drop on the right. Comparing with hi has no such ambiguity. Comparing with lo can work, but needs a separate "already sorted" check.

**Duplicates (Find Minimum II):** when nums[mid] === nums[hi], you can't tell which side has the drop, but you can safely do \`hi−−\` (the value at hi has a copy at mid). Worst case O(n).

The minimum's index is the **rotation count** — a common follow-up.`,
  interview: {
    script: `"The minimum sits right after the one place where the array drops. I binary search with lo and hi, comparing nums at mid with nums at hi. If mid is bigger than hi, the drop is somewhere between them, so the minimum is strictly right of mid: lo becomes mid plus 1. Otherwise the stretch from mid to hi is sorted, so the minimum is mid or something to its left: hi becomes mid, keeping mid as a candidate. I loop while lo is less than hi, and when they meet, that's the minimum. O(log n) time, O(1) space. I compare with hi rather than lo because comparing with lo can't tell a non-rotated array apart from a rotated one."`,
    keywords: [
      { term: "Inflection point / drop", meaning: "The one index where a value is smaller than its predecessor; the minimum." },
      { term: "Compare with hi", meaning: "Unambiguous test for which side contains the drop." },
      { term: "hi = mid", meaning: "mid might be the minimum, so it stays in range." },
      { term: "Rotation count", meaning: "Equals the index of the minimum." },
    ],
    bonus: ["Explain why comparing with hi beats comparing with lo.", "Mention the duplicates variant and its O(n) worst case.", "Note that the minimum's index is the rotation count."],
    mistakes: ["hi = mid − 1 (can skip the minimum)", "Comparing with nums[lo] and failing on unrotated input", "while (lo <= hi) with hi = mid (infinite loop)", "Returning lo instead of nums[lo]"],
    followUps: [
      { q: "With duplicates?", a: "If nums[mid] === nums[hi], do hi−−; otherwise the same logic. Worst case O(n), e.g. [1,1,1,0,1]." },
      { q: "Find the maximum instead?", a: "The maximum sits just before the minimum: nums[(minIndex − 1 + n) % n]." },
      { q: "Search for a target in the rotated array?", a: "Either find the minimum and binary search the correct run, or do the one-pass 'which half is sorted' search." },
    ],
  },
  starter: `function findMin(nums: number[]): number {

}`,
  tests: [
    { args: [[3, 4, 5, 1, 2]], expected: 1 },
    { args: [[4, 5, 6, 7, 0, 1, 2]], expected: 0 },
    { args: [[11, 13, 15, 17]], expected: 11, label: "Not rotated" },
    { args: [[2, 1]], expected: 1, label: "Two elements" },
    { args: [[7]], expected: 7, label: "Single element" },
    { args: [[2, 3, 4, 5, 1]], expected: 1, label: "Minimum at the end" },
  ],
};

export default note;
