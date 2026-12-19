import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "single-element-in-a-sorted-array",
  pattern: "Binary search on pair parity",
  topics: ["Array", "Binary Search"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg", "Apple", "Adobe"],
  gist: "Before the single element, pairs start at even indexes; after it, at odd ones. Binary search for where the pattern breaks.",
  statement: `In a sorted array every value comes as a **pair**, apart from one that stands alone. Find the loner in **O(log n)** time and **O(1)** space.`,
  constraints: ["1 ≤ nums.length ≤ 10⁵", "0 ≤ nums[i] ≤ 10⁵", "nums is sorted; exactly one value appears once"],
  examples: [
    { input: "nums = [1, 1, 2, 3, 3, 4, 4, 8, 8]", output: "2" },
    { input: "nums = [3, 3, 7, 7, 10, 11, 11]", output: "10" },
  ],
  predict: [
    { input: "nums = [1, 1, 2, 2, 3]", output: "3", why: "The single element can be last. Every pair before it starts at an even index." },
    { input: "nums = [1, 2, 2]", output: "1", why: "At index 0: its partner (index 1) differs, so the break is at 0." },
    { input: "Pairs in [1, 1, 2, 3, 3, 4, 4] by start index", output: "(0,1) then (3,4), (5,6)", why: "Before 2, pairs start even; after it, odd. The single element is where the shift happens." },
  ],
  edgeCases: ["Single-element array", "Single element first", "Single element last", "Length is always odd"],
  hints: [
    "XOR of everything gives the answer in O(n). What does the sortedness add? Look at the indexes where each pair starts, before and after the single element.",
    "Left of the single element, nums[2k] === nums[2k + 1]. Right of it, that equality fails. That's a false/true boundary over even indexes.",
    "Binary search over even indexes: make mid even (mid −= mid % 2). If nums[mid] === nums[mid + 1], the single is to the right: lo = mid + 2. Else hi = mid. Return nums[lo].",
  ],
  approaches: [
    {
      name: "XOR everything",
      idea: "x ^ x = 0 and x ^ 0 = x, so XOR-ing the whole array cancels every pair and leaves the single value. O(n), and it ignores the sortedness entirely.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass over n elements." },
      code: `function singleNonDuplicate(nums: number[]): number {
  let x = 0;
  for (const v of nums) x ^= v;
  return x;
}`,
    },
    {
      name: "Binary search over even indexes",
      idea: "Every pair before the single element starts at an even index; the single element shifts every later pair to start at an odd index. So for even i, 'nums[i] !== nums[i + 1]' is false before the single element and true from it onward. Binary search for the first even index where it's true.",
      complexity: { time: "O(log n)", space: "O(1)", why: "The window of even indexes halves each step." },
      code: `function singleNonDuplicate(nums: number[]): number {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    let mid = lo + Math.floor((hi - lo) / 2);
    if (mid % 2 === 1) mid--;
    if (nums[mid] === nums[mid + 1]) lo = mid + 2;
    else hi = mid;
  }
  return nums[lo];
}`,
    },
  ],
  complexityTalk: `XOR is O(n) and is the answer for the *unsorted* version (Single Number). The sorted version asks for O(log n), and the only way to get it is to find something monotonic.

That something is **index parity**: pairs are aligned (start at even indexes) before the single element and misaligned after. Checking alignment at an even mid tells you which side the single element is on.

**Why lo, hi stay even:** lo starts at 0 and only moves by +2 from an even mid; hi = n − 1 is even (odd length) and only ever becomes an even mid. So the loop ends on an even index, which is where the single element must sit.

A neat alternative: compare nums[mid] with nums[mid ^ 1] — \`mid ^ 1\` is mid's partner (mid + 1 if even, mid − 1 if odd), so no parity fix-up is needed.`,
  interview: {
    script: `"XOR would solve it in O(n), but sorted input with an O(log n) requirement means binary search. The monotonic property is pair alignment: before the single element, every pair starts at an even index; the single element shifts everything after it, so pairs start at odd indexes. So at an even mid, if nums[mid] equals nums[mid + 1], the pairs are still aligned and the single element is to the right — lo becomes mid plus 2. Otherwise the break has already happened, so the single element is at mid or to its left — hi becomes mid. I force mid to be even before checking. When lo meets hi, that's the single element. O(log n) time, O(1) space."`,
    keywords: [
      { term: "Pair alignment / parity", meaning: "Pairs start at even indexes until the single element." },
      { term: "Even mid", meaning: "Normalise mid so it's the first of a would-be pair." },
      { term: "mid ^ 1", meaning: "Partner index trick: 4 ↔ 5, 7 ↔ 6." },
    ],
    bonus: ["Start with XOR, then say why it doesn't meet O(log n).", "Explain why lo and hi stay even.", "Offer the mid ^ 1 trick."],
    mistakes: ["Forgetting to make mid even (wrong comparisons)", "lo = mid + 1 instead of + 2 (lands on an odd index)", "hi = mid − 1 (can skip the answer)", "Comparing with nums[mid − 1] at mid = 0"],
    followUps: [
      { q: "Unsorted array, every element twice except one?", a: "Single Number: XOR everything. O(n), O(1)." },
      { q: "Every element three times except one?", a: "Single Number II: count bits mod 3 at each position, or the ones/twos bitmask trick. O(n), O(1)." },
      { q: "Two elements appear once?", a: "Single Number III: XOR all to get a ^ b, split numbers by its lowest set bit, XOR each group." },
    ],
  },
  starter: `function singleNonDuplicate(nums: number[]): number {

}`,
  tests: [
    { args: [[1, 1, 2, 3, 3, 4, 4, 8, 8]], expected: 2 },
    { args: [[3, 3, 7, 7, 10, 11, 11]], expected: 10 },
    { args: [[1, 1, 2, 2, 3]], expected: 3, label: "Single element last" },
    { args: [[1, 2, 2]], expected: 1, label: "Single element first" },
    { args: [[5]], expected: 5, label: "Only one element" },
  ],
};

export default note;
