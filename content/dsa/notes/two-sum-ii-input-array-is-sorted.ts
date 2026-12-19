import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "two-sum-ii-input-array-is-sorted",
  pattern: "Opposite-end two pointers",
  topics: ["Array", "Two Pointers", "Binary Search"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Apple", "Bloomberg", "Adobe"],
  gist: "Sorted input means a too-small sum can only grow by moving left right, and a too-big sum only shrinks by moving right left.",
  statement: `\`numbers\` is sorted, and exactly one pair in it adds up to \`target\`. Return the two positions, **counting from 1**, smaller one first.

The pair must be two different positions, and only **constant extra space** is allowed.`,
  constraints: ["2 ≤ numbers.length ≤ 3 × 10⁴", "-1000 ≤ numbers[i] ≤ 1000", "numbers is sorted non-decreasing", "-1000 ≤ target ≤ 1000", "Exactly one solution"],
  examples: [
    { input: "numbers = [2, 7, 11, 15], target = 9", output: "[1, 2]", explain: "2 + 7 = 9, at 1-indexed positions 1 and 2." },
    { input: "numbers = [2, 3, 4], target = 6", output: "[1, 3]" },
  ],
  predict: [
    { input: "numbers = [-1, 0], target = -1", output: "[1, 2]", why: "Two elements, both used." },
    { input: "numbers = [1, 2, 3, 4, 4, 9, 56, 90], target = 8", output: "[4, 5]", why: "The duplicate 4s are two different indices." },
    { input: "numbers = [5, 25, 75], target = 100", output: "[2, 3]", why: "Left moves past 5 because 5 + 75 is too small." },
  ],
  edgeCases: ["Array of length 2", "Duplicate values forming the answer", "Negative numbers", "Answer at both extremes"],
  hints: [
    "The hash map answer from Two Sum works, but uses O(n) space. What does sortedness give you for free?",
    "Compare numbers[0] + numbers[n−1] with target. If the sum is too small, can numbers[0] ever be part of the answer?",
    "l = 0, r = n − 1. While l < r: if the sum equals target return [l + 1, r + 1]; if it is smaller, l++; otherwise r--.",
  ],
  approaches: [
    {
      name: "Binary search the complement",
      idea: "For each i, binary-search numbers[i+1..] for target − numbers[i]. Uses the sortedness, constant space, but O(n log n).",
      complexity: { time: "O(n log n)", space: "O(1)", why: "n binary searches of O(log n) each." },
      code: `function twoSum(numbers: number[], target: number): number[] {
  for (let i = 0; i < numbers.length; i++) {
    const need = target - numbers[i];
    let lo = i + 1;
    let hi = numbers.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (numbers[mid] === need) return [i + 1, mid + 1];
      if (numbers[mid] < need) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return [];
}`,
    },
    {
      name: "Two pointers from both ends",
      idea: "Start with the smallest and the largest. If their sum is too small, the smallest value can't pair with anything (it already has the biggest partner), so drop it: l++. If too big, the largest can't pair with anything, so r--. Each step eliminates one element for good.",
      complexity: { time: "O(n)", space: "O(1)", why: "Each step moves one pointer inward; at most n − 1 steps." },
      code: `function twoSum(numbers: number[], target: number): number[] {
  let l = 0;
  let r = numbers.length - 1;
  while (l < r) {
    const sum = numbers[l] + numbers[r];
    if (sum === target) return [l + 1, r + 1];
    if (sum < target) l++;
    else r--;
  }
  return [];
}`,
    },
  ],
  complexityTalk: `The constraint "constant extra space" rules out the Two Sum hash map. Binary search is a legitimate middle step at O(n log n), and stating it shows the use of sortedness.

The two-pointer proof is the part interviewers probe: when \`numbers[l] + numbers[r] < target\`, \`numbers[l]\` paired with **the largest remaining** value is still too small, so it pairs with nothing and can be discarded. That argument is why no pair is skipped, and it is the same argument behind 3Sum and Container With Most Water.`,
  interview: {
    script: `"Since the array is sorted I can avoid the hash map and use two pointers, one at each end. I look at the sum. If it equals the target, I return both indices plus one, since the answer is 1-indexed. If the sum is too small, the left value is already paired with the biggest value available, so it can't be part of any answer and I move left forward. If it's too big, the right value can't be part of any answer, so I move right back. Every step discards one element, so it's O(n) time and O(1) space."`,
    keywords: [
      { term: "Opposite-end pointers", meaning: "Start at both ends, move inward." },
      { term: "Elimination argument", meaning: "Each move proves one element can't be in the answer." },
      { term: "1-indexed", meaning: "Return l + 1 and r + 1." },
    ],
    bonus: ["Prove why moving a pointer never skips the answer.", "Mention the binary-search O(n log n) alternative.", "Point out that this is the inner loop of 3Sum."],
    mistakes: ["Returning 0-indexed positions", "Using `l <= r` and pairing an element with itself", "Reaching for a hash map despite the O(1) space rule"],
    followUps: [
      { q: "What if there could be no answer?", a: "The loop ends when l meets r; return [-1, -1] or an empty array." },
      { q: "Count all pairs with sum < target?", a: "When numbers[l] + numbers[r] < target, every index in (l, r] pairs with l, so add r − l and move l. O(n)." },
      { q: "Extend to three numbers?", a: "Sort, fix each i, and run this two-pointer loop on the rest: 3Sum in O(n²)." },
    ],
  },
  starter: `function twoSum(numbers: number[], target: number): number[] {

}`,
  tests: [
    { args: [[2, 7, 11, 15], 9], expected: [1, 2] },
    { args: [[2, 3, 4], 6], expected: [1, 3] },
    { args: [[-1, 0], -1], expected: [1, 2], label: "Two elements, negatives" },
    { args: [[1, 2, 3, 4, 4, 9, 56, 90], 8], expected: [4, 5], label: "Duplicate values" },
    { args: [[5, 25, 75], 100], expected: [2, 3], label: "Left pointer must move" },
  ],
};

export default note;
