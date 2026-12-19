import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "find-peak-element",
  pattern: "Binary search on the slope",
  topics: ["Array", "Binary Search"],
  companies: ["Meta", "Google", "Amazon", "Microsoft", "Bloomberg", "Uber", "Apple"],
  gist: "Binary search doesn't need a sorted array — it needs a rule that says which half surely has an answer. Walk uphill.",
  statement: `A **peak** is a value bigger than the values right next to it. The ends count too: imagine −∞ just outside the array on both sides.

Return the index of **any** peak in \`nums\`, in **O(log n)** time.`,
  constraints: ["1 ≤ nums.length ≤ 1000", "-2³¹ ≤ nums[i] ≤ 2³¹ − 1", "nums[i] ≠ nums[i + 1] for all valid i"],
  examples: [
    { input: "nums = [1, 2, 3, 1]", output: "2", explain: "3 is a peak." },
    { input: "nums = [1, 2, 1, 3, 5, 6, 4]", output: "1 or 5", explain: "Both 2 (index 1) and 6 (index 5) are peaks." },
  ],
  predict: [
    { input: "nums = [1, 2, 3, 4]", output: "3", why: "Strictly increasing: the last element beats its −∞ right neighbour." },
    { input: "nums = [5, 4, 3]", output: "0", why: "The first element beats −∞ on its left." },
    { input: "nums = [1, 2, 1, 3, 5, 6, 4], first mid = 3 (value 3)", output: "nums[3] < nums[4], so go right → finds index 5", why: "Going uphill to the right always reaches a peak, because the right edge is −∞." },
  ],
  edgeCases: ["Single element (index 0)", "Strictly increasing (last index)", "Strictly decreasing (index 0)", "Several peaks — any is accepted", "Values at the 32-bit extremes"],
  hints: [
    "Stand at index mid and look at nums[mid + 1]. If it's bigger, walk right and keep climbing. Can you fall off the end without passing a peak?",
    "Since nums[n] = −∞, a climb to the right must stop at a peak somewhere in [mid + 1, n − 1]. So when nums[mid] < nums[mid + 1], a peak exists to the right.",
    "lo = 0, hi = n − 1, while lo < hi: if nums[mid] < nums[mid + 1], lo = mid + 1; else hi = mid. Return lo.",
  ],
  approaches: [
    {
      name: "Linear scan for the first descent",
      idea: "Walk from the left; the first index i with nums[i] > nums[i + 1] is a peak (everything before it was rising). If there's no descent, the last index is a peak.",
      complexity: { time: "O(n)", space: "O(1)", why: "At most one pass over the array." },
      code: `function findPeakElement(nums: number[]): number {
  for (let i = 0; i < nums.length - 1; i++) if (nums[i] > nums[i + 1]) return i;
  return nums.length - 1;
}`,
    },
    {
      name: "Binary search uphill",
      idea: "Compare nums[mid] with nums[mid + 1]. If the slope rises to the right, a peak is guaranteed in (mid, hi], because climbing must stop before the −∞ edge. Otherwise mid itself or something to its left is a peak. Keep the half that is guaranteed to contain one.",
      complexity: { time: "O(log n)", space: "O(1)", why: "The window halves each step; mid + 1 is always in range because mid < hi." },
      code: `function findPeakElement(nums: number[]): number {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] < nums[mid + 1]) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}`,
    },
  ],
  complexityTalk: `This is the problem that breaks the idea that binary search needs sorted input. What it needs is **a test that tells you which half is guaranteed to contain an answer**. Here: "rising at mid → a peak exists to the right", because with −∞ beyond the end, climbing can't go on forever.

It finds **a** peak, not the highest — finding the global maximum is Ω(n), since any unread element could be larger.

The \`lo < hi\` form guarantees mid < hi, so \`nums[mid + 1]\` is always a valid read. The "no two neighbours equal" constraint matters: on a plateau the slope gives no direction, and the worst case becomes O(n).`,
  interview: {
    script: `"Binary search works here even though the array isn't sorted, because I can always tell which half has a peak. At mid I compare with the next element. If nums[mid + 1] is bigger, the slope rises to the right, and since the value past the end is minus infinity, climbing right has to stop at a peak — so a peak exists in mid + 1 to hi, and lo becomes mid + 1. Otherwise mid is at least as high as its right neighbour, so mid or something left of it is a peak, and hi becomes mid. When lo meets hi, that index is a peak. O(log n) time, O(1) space. It finds a peak, not the global max — that would need O(n)."`,
    keywords: [
      { term: "Local vs global maximum", meaning: "Any peak is allowed, which is why O(log n) is possible." },
      { term: "Follow the slope", meaning: "Move toward the larger neighbour; a peak must exist that way." },
      { term: "Guaranteed half", meaning: "Binary search keeps the half that must contain an answer, sorted or not." },
    ],
    bonus: ["Explain why −∞ boundaries make the climb argument work.", "Say why the global max can't be found in O(log n).", "Point out mid + 1 is always in range with lo < hi."],
    mistakes: ["Comparing with nums[mid − 1] and reading index −1", "Using `while (lo <= hi)` with hi = mid (infinite loop)", "Looking for the global maximum", "Checking both neighbours with many branches instead of one comparison"],
    followUps: [
      { q: "Peak in a mountain array (exactly one peak)?", a: "Same code; the single peak is the only answer." },
      { q: "Find a peak in a 2D grid?", a: "Binary search on columns: find the max in the middle column, compare with its left/right neighbours, move toward the larger. O(m log n)." },
      { q: "What if adjacent values can be equal?", a: "A plateau gives no direction, so the worst case becomes O(n) (e.g. all equal except one bump)." },
    ],
  },
  starter: `function findPeakElement(nums: number[]): number {

}`,
};

export default note;
