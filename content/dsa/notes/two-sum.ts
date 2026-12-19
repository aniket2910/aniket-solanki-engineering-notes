import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "two-sum",
  pattern: "Hash map of complements",
  topics: ["Array", "Hash Table"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Apple", "Bloomberg", "Adobe", "Uber", "Goldman Sachs"],
  gist: "For each number, the partner it needs is target − num. Remember what has been seen so the partner lookup is O(1).",
  statement: `Two of the numbers in \`nums\` add up to \`target\`. Return **where they are**: their two indices, in any order.

There is always exactly one such pair, and it uses two different positions.`,
  constraints: ["2 ≤ nums.length ≤ 10⁴", "-10⁹ ≤ nums[i], target ≤ 10⁹", "Exactly one valid answer exists"],
  examples: [
    { input: "nums = [2, 7, 11, 15], target = 9", output: "[0, 1]", explain: "2 + 7 = 9." },
    { input: "nums = [3, 2, 4], target = 6", output: "[1, 2]", explain: "Not [0, 0]: index 0 cannot be used twice." },
  ],
  predict: [
    { input: "nums = [3, 3], target = 6", output: "[0, 1]", why: "Duplicates are fine as long as they are different indices." },
    { input: "nums = [-1, -2, -3, -4, -5], target = -8", output: "[2, 4]", why: "Negatives work the same way: -3 + -5 = -8." },
    { input: "nums = [0, 4, 3, 0], target = 0", output: "[0, 3]", why: "The complement of 0 is 0, found at a later index." },
  ],
  edgeCases: ["Duplicate values forming the pair", "target − num equals num itself (must be a different index)", "Negative numbers and zero", "Pair at the very end of the array"],
  hints: [
    "For a fixed nums[i], exactly one other value can complete the pair. Which value?",
    "Checking whether that value exists by scanning is O(n). Which structure answers \"have I seen x, and where?\" in O(1)?",
    "Walk left to right with a map value → index. For each num, if target − num is already in the map, return [map.get(target − num), i]; otherwise store num → i.",
  ],
  approaches: [
    {
      name: "Check every pair",
      idea: "Two nested loops try every i < j and return the first pair that sums to target. Simple and correct, but quadratic.",
      complexity: { time: "O(n²)", space: "O(1)", why: "n(n−1)/2 pairs in the worst case." },
      code: `function twoSum(nums: number[], target: number): number[] {
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++) if (nums[i] + nums[j] === target) return [i, j];
  return [];
}`,
    },
    {
      name: "Sort a copy, then two pointers",
      idea: "Sort (value, index) pairs, then move pointers inward from both ends: a sum that is too small moves the left pointer right, too big moves the right pointer left. Works, but sorting costs O(n log n) and the original indices must be carried along.",
      complexity: { time: "O(n log n)", space: "O(n)", why: "Sorting dominates; the indexed copy is O(n)." },
      code: `function twoSum(nums: number[], target: number): number[] {
  const idx = nums.map((_, i) => i).sort((a, b) => nums[a] - nums[b]);
  let l = 0;
  let r = idx.length - 1;
  while (l < r) {
    const sum = nums[idx[l]] + nums[idx[r]];
    if (sum === target) return [idx[l], idx[r]];
    if (sum < target) l++;
    else r--;
  }
  return [];
}`,
    },
    {
      name: "One-pass hash map",
      idea: "Walk the array once. Before storing nums[i], ask the map whether its complement target − nums[i] was seen earlier. Checking before storing is what stops an element pairing with itself.",
      complexity: { time: "O(n)", space: "O(n)", why: "One pass; each map get/set is O(1) on average; the map holds up to n entries." },
      code: `function twoSum(nums: number[], target: number): number[] {
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need)!, i];
    seen.set(nums[i], i);
  }
  return [];
}`,
    },
  ],
  complexityTalk: `With n = 10⁴ the O(n²) loop is 5 × 10⁷ additions: it passes here, but the interviewer wants the O(n) answer, and it is the template for dozens of later problems.

The trade is **time for space**: an O(n) map buys O(1) lookups. Sorting with two pointers keeps O(n log n) time and is the right tool only when the array is already sorted (that is Two Sum II).

Hash maps are O(1) **average**; with adversarial keys they can degrade, which is worth one sentence if asked.`,
  interview: {
    script: `"For each number, the only value that completes the pair is target minus that number, so the question becomes: have I seen that complement before? I walk the array once with a map from value to index. At each index I first check whether the complement is in the map; if it is, I return its index and the current one. Otherwise I store the current value. Checking before inserting means a number can't pair with itself, and duplicates like [3, 3] still work because the first 3 is stored before the second is checked. That's O(n) time and O(n) space. If the array were sorted, I'd use two pointers instead for O(1) space."`,
    keywords: [
      { term: "Complement", meaning: "target − nums[i], the one value that finishes the pair." },
      { term: "Time–space trade-off", meaning: "Spend O(n) memory on a map to drop O(n²) to O(n)." },
      { term: "Check before insert", meaning: "Prevents using the same index twice." },
    ],
    bonus: ["Mention that the sorted version (Two Sum II) uses two pointers with O(1) space.", "Explain why [3, 3] works with check-before-insert.", "Note hash map O(1) is average-case."],
    mistakes: ["Inserting before checking, so 3 + 3 = 6 pairs index 0 with itself", "Returning values instead of indices", "Sorting the array and losing the original indices", "Using `if (map.get(need))` — index 0 is falsy"],
    followUps: [
      { q: "What if the array is sorted?", a: "Two pointers from both ends: move left if the sum is small, right if it is big. O(n) time, O(1) space." },
      { q: "Return all unique pairs?", a: "Sort, then two pointers, skipping duplicate values after each match. That is the inner loop of 3Sum." },
      { q: "Too big for memory / streamed?", a: "Design-wise: keep a frequency map of seen values (Two Sum III, add/find); or sort externally and two-pointer the files." },
    ],
  },
  starter: `function twoSum(nums: number[], target: number): number[] {

}`,
  tests: [
    { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
    { args: [[3, 2, 4], 6], expected: [1, 2], label: "Don't reuse index 0" },
    { args: [[3, 3], 6], expected: [0, 1], label: "Duplicate pair" },
    { args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4], label: "Negatives" },
    { args: [[0, 4, 3, 0], 0], expected: [0, 3], label: "Zero complement (index 0 is falsy)" },
  ],
};

export default note;
