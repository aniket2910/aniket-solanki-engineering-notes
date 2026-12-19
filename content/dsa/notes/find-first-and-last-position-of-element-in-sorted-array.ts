import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "find-first-and-last-position-of-element-in-sorted-array",
  pattern: "Lower bound + upper bound",
  topics: ["Array", "Binary Search"],
  companies: ["Meta", "Amazon", "Google", "Microsoft", "LinkedIn", "Bloomberg", "Uber", "Apple"],
  gist: "Two binary searches: the first index ≥ target and the first index > target. Stopping at any match isn't enough.",
  statement: `\`nums\` is sorted and may contain repeats. Return the positions where \`target\` **first** and **last** appears as \`[first, last]\`, or \`[-1, -1]\` when it does not appear.

Scanning the whole array is too slow: aim for **O(log n)**.`,
  constraints: ["0 ≤ nums.length ≤ 10⁵", "-10⁹ ≤ nums[i], target ≤ 10⁹", "nums is sorted in non-decreasing order"],
  examples: [
    { input: "nums = [5, 7, 7, 8, 8, 10], target = 8", output: "[3, 4]" },
    { input: "nums = [5, 7, 7, 8, 8, 10], target = 6", output: "[-1, -1]" },
    { input: "nums = [], target = 0", output: "[-1, -1]" },
  ],
  predict: [
    { input: "nums = [2, 2, 2, 2, 2], target = 2", output: "[0, 4]", why: "Finding one 2 and expanding outwards would be O(n) here — exactly the case the two-search version avoids." },
    { input: "lowerBound([5, 7, 7, 8, 8, 10], 6)", output: "1", why: "The first index with a value ≥ 6 is index 1 (value 7) — but nums[1] ≠ 6, so the target is absent." },
    { input: "upperBound([5, 7, 7, 8, 8, 10], 8)", output: "5", why: "The first index with a value > 8. The last 8 is at 5 − 1 = 4." },
  ],
  edgeCases: ["Empty array", "Target smaller than all / larger than all", "Every element equals the target", "Target appears once", "Target at index 0 or n − 1"],
  hints: [
    "Ordinary binary search returns *some* index of the target. If there are 10⁵ copies, walking outwards from it is O(n). What if, after a match, you kept searching?",
    "To find the first occurrence, when nums[mid] equals the target, treat it like 'too big' and keep searching left. The last occurrence is symmetric.",
    "Write lowerBound(x) = first index with nums[i] ≥ x (lo = 0, hi = n, while lo < hi). first = lowerBound(target); if it's n or nums[first] ≠ target, return [-1, -1]; last = lowerBound(target + 1) − 1.",
  ],
  approaches: [
    {
      name: "Linear scan",
      idea: "Walk the array, recording the first and the last index where nums[i] equals the target.",
      complexity: { time: "O(n)", space: "O(1)", why: "Reads every element." },
      code: `function searchRange(nums: number[], target: number): number[] {
  let first = -1;
  let last = -1;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) {
      if (first === -1) first = i;
      last = i;
    }
  }
  return [first, last];
}`,
    },
    {
      name: "Binary search once, expand outwards",
      idea: "Find any index of the target with normal binary search, then walk left and right while the neighbours are equal. Fast when there are few copies, O(n) when the whole array is the target.",
      complexity: { time: "O(log n + k), O(n) worst", space: "O(1)", why: "k = number of copies walked over." },
      code: `function searchRange(nums: number[], target: number): number[] {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) {
      let a = mid;
      let b = mid;
      while (a > 0 && nums[a - 1] === target) a--;
      while (b < nums.length - 1 && nums[b + 1] === target) b++;
      return [a, b];
    }
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return [-1, -1];
}`,
    },
    {
      name: "Two boundary searches",
      idea: "lowerBound(x) finds the first index whose value is ≥ x. The first occurrence is lowerBound(target); the last is lowerBound(target + 1) − 1 (the first index past all the targets, minus one). Check the first one is really the target before trusting either.",
      complexity: { time: "O(log n)", space: "O(1)", why: "Two binary searches, each halving a window of n + 1 positions." },
      code: `function searchRange(nums: number[], target: number): number[] {
  const lowerBound = (x: number): number => {
    let lo = 0;
    let hi = nums.length;
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (nums[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const first = lowerBound(target);
  if (first === nums.length || nums[first] !== target) return [-1, -1];
  return [first, lowerBound(target + 1) - 1];
}`,
    },
  ],
  complexityTalk: `The trap is the middle approach: it *looks* O(log n) but degrades to O(n) when the target fills the array. Interviewers ask this problem precisely to see whether you notice that.

Two boundary searches are 2·log n — still O(log n).

**\`hi = n\`, not n − 1:** the lower bound can be "past the end" (target bigger than everything), so the search space is the n + 1 insertion points 0..n.

**\`target + 1\` trick:** works for integers. For a general comparable type, write a separate upperBound with \`nums[mid] <= x\` as the go-right condition. C++ calls these \`lower_bound\` and \`upper_bound\`; Python calls them \`bisect_left\` and \`bisect_right\`.

**Count of occurrences** falls out for free: upperBound − lowerBound.`,
  interview: {
    script: `"A normal binary search finds some copy of the target, but walking outwards from it is O(n) if the whole array is the target. So I do two boundary searches. I write a lower-bound helper that returns the first index whose value is at least x, with hi starting at n because the answer can be past the end. The first occurrence is lowerBound of target — if that index is n, or the value there isn't the target, the target is absent and I return minus one, minus one. The last occurrence is lowerBound of target plus one, minus one. Two binary searches, so O(log n) time and O(1) space. The count of occurrences would be the difference of the two bounds."`,
    keywords: [
      { term: "Lower bound (bisect_left)", meaning: "First index with value ≥ x." },
      { term: "Upper bound (bisect_right)", meaning: "First index with value > x." },
      { term: "Insertion point", meaning: "The search space is 0..n, so hi starts at n." },
      { term: "O(n) degenerate case", meaning: "Expanding from a match is linear when every element is the target." },
    ],
    bonus: ["Name lower_bound / bisect_left.", "Point out why the expand-outwards approach isn't O(log n).", "Derive the count of occurrences as upper − lower."],
    mistakes: ["Expanding linearly from a match and calling it O(log n)", "hi = n − 1 in lower bound (misses 'past the end')", "Reading nums[first] without checking first < n", "Off-by-one on the last index (forgetting the − 1)"],
    followUps: [
      { q: "Count occurrences of a target in a sorted array?", a: "upperBound(target) − lowerBound(target). O(log n)." },
      { q: "Search Insert Position?", a: "That's exactly lowerBound(target)." },
      { q: "Do it with one binary-search function and a flag?", a: "Search with `nums[mid] === target` recorded as an answer, then go left (first) or right (last) depending on the flag. Same O(log n)." },
    ],
  },
  starter: `function searchRange(nums: number[], target: number): number[] {

}`,
  tests: [
    { args: [[5, 7, 7, 8, 8, 10], 8], expected: [3, 4] },
    { args: [[5, 7, 7, 8, 8, 10], 6], expected: [-1, -1], label: "Absent" },
    { args: [[], 0], expected: [-1, -1], label: "Empty array" },
    { args: [[2, 2, 2, 2, 2], 2], expected: [0, 4], label: "Every element is the target" },
    { args: [[1], 1], expected: [0, 0], label: "Single match" },
    { args: [[1, 2, 3], 4], expected: [-1, -1], label: "Larger than all" },
  ],
};

export default note;
