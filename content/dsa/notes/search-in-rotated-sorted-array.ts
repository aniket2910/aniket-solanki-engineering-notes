import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "search-in-rotated-sorted-array",
  pattern: "Binary search: one half is always sorted",
  topics: ["Array", "Binary Search"],
  companies: ["Amazon", "Meta", "Microsoft", "Google", "LinkedIn", "Bloomberg", "Apple", "Uber", "Adobe"],
  gist: "Cut a rotated array anywhere and at least one side is still sorted — use that side's range to decide where the target can be.",
  statement: `A sorted array with no repeats may have been cut once and its two parts swapped: \`[1, 3, 5, 8]\` may arrive as \`[5, 8, 1, 3]\`.

Find the position of \`target\` in such an array, or \`-1\` if it is missing, in **O(log n)** time.`,
  constraints: ["1 ≤ nums.length ≤ 5000", "-10⁴ ≤ nums[i], target ≤ 10⁴", "All values are unique", "nums is an ascending array, possibly rotated"],
  examples: [
    { input: "nums = [4, 5, 6, 7, 0, 1, 2], target = 0", output: "4" },
    { input: "nums = [4, 5, 6, 7, 0, 1, 2], target = 3", output: "-1" },
    { input: "nums = [1], target = 0", output: "-1" },
  ],
  predict: [
    { input: "nums = [4, 5, 6, 7, 0, 1, 2], lo = 0, hi = 6 — first mid", output: "mid = 3 (value 7); left half [4..7] is sorted", why: "nums[lo] = 4 ≤ nums[mid] = 7." },
    { input: "nums = [3, 1], target = 1", output: "1", why: "mid = 0. nums[lo] ≤ nums[mid] (3 ≤ 3), so the left half [3] is 'sorted'; 1 isn't in [3, 3], so go right. The `<=` matters when lo = mid." },
    { input: "nums = [5, 1, 3], target = 5", output: "0", why: "mid = 1 (value 1). Left side 5 > 1 isn't sorted, so the right half [1..3] is; 5 isn't in it, so go left." },
  ],
  edgeCases: ["Not rotated at all", "Rotated by n − 1", "Two elements", "Target at the pivot", "Target absent"],
  hints: [
    "Pick any middle index in a rotated sorted array. Look at the two halves — can both of them contain the 'drop'?",
    "The drop is in at most one half, so the other half is fully sorted. For a sorted half, you can check in O(1) whether the target is inside its range.",
    "If nums[lo] ≤ nums[mid], the left half is sorted: go left if nums[lo] ≤ target < nums[mid], else right. Otherwise the right half is sorted: go right if nums[mid] < target ≤ nums[hi], else left.",
  ],
  approaches: [
    {
      name: "Linear scan",
      idea: "Check every index. Correct, ignores the structure, fails the O(log n) requirement.",
      complexity: { time: "O(n)", space: "O(1)", why: "Up to n comparisons." },
      code: `function search(nums: number[], target: number): number {
  return nums.indexOf(target);
}`,
    },
    {
      name: "Find the pivot, then binary search one side",
      idea: "First binary search for the index of the minimum (the rotation point). The array is then two sorted runs: [0, pivot − 1] and [pivot, n − 1]. Pick the run whose range contains the target and do an ordinary binary search there.",
      complexity: { time: "O(log n)", space: "O(1)", why: "Two binary searches, each O(log n)." },
      code: `function search(nums: number[], target: number): number {
  const n = nums.length;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] > nums[hi]) lo = mid + 1;
    else hi = mid;
  }
  const pivot = lo;
  [lo, hi] = target >= nums[pivot] && target <= nums[n - 1] ? [pivot, n - 1] : [0, pivot - 1];
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
    },
    {
      name: "One-pass modified binary search",
      idea: "At every mid, one of the halves [lo, mid] or [mid, hi] is sorted (compare nums[lo] with nums[mid]). If the target falls inside the sorted half's range, search there; otherwise it can only be in the other half.",
      complexity: { time: "O(log n)", space: "O(1)", why: "One halving per iteration, constant work per step." },
      code: `function search(nums: number[], target: number): number {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}`,
    },
  ],
  complexityTalk: `O(log n) is required, so the linear scan is out. Both binary-search versions are O(log n); the one-pass version is the expected answer, and the pivot-first version is a perfectly good way to explain it if the one-pass logic feels slippery under pressure.

**Why one half is always sorted:** a rotated array has at most one "drop" (where a value is followed by a smaller one). Splitting at mid puts that drop in at most one half.

**Why \`nums[lo] <= nums[mid]\` uses \`<=\`:** when lo === mid (two elements left), the left half is just one element and counts as sorted. With \`<\` the code would mislabel it and go the wrong way on inputs like [3, 1].

**Duplicates change everything:** with repeats (Search in Rotated Sorted Array II), nums[lo] === nums[mid] === nums[hi] tells you nothing, so you shrink lo++ / hi−−, and the worst case becomes O(n).`,
  interview: {
    script: `"The array is sorted but rotated, so there's at most one drop. If I split at mid, the drop is in at most one half, which means the other half is fully sorted. I check which: if nums at lo is at most nums at mid, the left half is sorted. Then I ask whether the target lies within that sorted half's range — lo value up to mid value. If yes I search there, otherwise it must be in the other half. Symmetric logic if the right half is the sorted one. Every step discards half, so O(log n) time and O(1) space. With duplicates this breaks down: equal ends hide which side is sorted, so I'd shrink the ends and accept O(n) worst case."`,
    keywords: [
      { term: "Rotation point / pivot", meaning: "The index of the minimum; where the drop is." },
      { term: "Sorted half", meaning: "At least one of [lo, mid] or [mid, hi] has no drop." },
      { term: "Range check", meaning: "Target lies in a sorted half iff it's between that half's endpoints." },
    ],
    bonus: ["Explain why one half is always sorted.", "Justify `<=` in nums[lo] <= nums[mid] with a two-element case.", "Mention the pivot-first two-search approach and the duplicates variant."],
    mistakes: ["`<` instead of `<=` when deciding which half is sorted", "Inclusive/exclusive mix-ups in the range check (target < nums[mid] vs ≤)", "Assuming the rotated half is the one to search", "Ignoring the non-rotated case"],
    followUps: [
      { q: "With duplicates allowed?", a: "If nums[lo] === nums[mid] === nums[hi], you can't tell which half is sorted: lo++ and hi−−. Worst case O(n) (e.g. [1,1,1,1,0,1,1])." },
      { q: "Find the minimum of a rotated array?", a: "Compare nums[mid] with nums[hi]: greater → min is right of mid; otherwise min is at mid or left. Loop while lo < hi, hi = mid." },
      { q: "How many times was it rotated?", a: "The index of the minimum element is the rotation count." },
    ],
  },
  starter: `function search(nums: number[], target: number): number {

}`,
  tests: [
    { args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
    { args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1, label: "Absent" },
    { args: [[1], 0], expected: -1, label: "Single element, absent" },
    { args: [[3, 1], 1], expected: 1, label: "Two elements" },
    { args: [[5, 1, 3], 5], expected: 0 },
    { args: [[1, 2, 3, 4, 5], 4], expected: 3, label: "Not rotated" },
  ],
};

export default note;
