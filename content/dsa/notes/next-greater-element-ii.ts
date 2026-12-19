import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "next-greater-element-ii",
  pattern: "Monotonic stack over two passes (i % n)",
  topics: ["Array", "Stack", "Monotonic Stack"],
  companies: ["Amazon", "Google", "Microsoft", "Bloomberg", "Meta", "Adobe"],
  gist: "A circular array is the array twice in a row — walk 2n indexes with i % n and the same monotonic stack does the rest.",
  statement: `\`nums\` is a **ring**: after the last element comes the first one again. For every element, walk forward until you meet a bigger value and record it. Record \`-1\` if a full round finds nothing bigger.`,
  constraints: ["1 ≤ nums.length ≤ 10⁴", "-10⁹ ≤ nums[i] ≤ 10⁹", "Values may repeat"],
  examples: [
    { input: "nums = [1, 2, 1]", output: "[2, -1, 2]", explain: "The last 1 wraps around and finds 2." },
    { input: "nums = [1, 2, 3, 4, 3]", output: "[2, 3, 4, -1, 4]", explain: "The last 3 wraps to the start and reaches 4." },
  ],
  predict: [
    { input: "nums = [5, 4, 3, 2, 1]", output: "[-1, 5, 5, 5, 5]", why: "Everything after the max wraps around to 5; the max itself has no greater value." },
    { input: "nums = [3, 3, 3]", output: "[-1, -1, -1]", why: "Equal isn't greater; duplicates mean the stack must store indexes." },
    { input: "nums = [2, 1, 2, 4, 3]", output: "[4, 2, 4, -1, 4]", why: "The 3 at the end wraps past 2, 1, 2 and stops at 4." },
  ],
  edgeCases: ["Single element (−1)", "All equal values", "Maximum appears more than once", "Strictly decreasing (everything wraps)", "Negative numbers"],
  hints: [
    "Without the wrap-around this is plain next-greater-element. How could you make the wrap-around look like an ordinary array?",
    "Imagine the array written twice: nums + nums. Every element's next greater (if any) appears within the next n − 1 positions of that doubled array.",
    "Loop i from 0 to 2n − 1 using nums[i % n]. Keep a decreasing stack of indexes; pop and fill answers while the top is smaller. Push indexes only during the first pass (i < n).",
  ],
  approaches: [
    {
      name: "Scan forward with wrap-around",
      idea: "For each index, check the next n − 1 positions using modulo until a greater value is found.",
      complexity: { time: "O(n²)", space: "O(1) extra", why: "Each of n elements may check n − 1 others." },
      code: `function nextGreaterElements(nums: number[]): number[] {
  const n = nums.length;
  return nums.map((x, i) => {
    for (let k = 1; k < n; k++) {
      const y = nums[(i + k) % n];
      if (y > x) return y;
    }
    return -1;
  });
}`,
    },
    {
      name: "Monotonic stack over 2n steps",
      idea: "Walk the array twice (i from 0 to 2n − 1, value nums[i % n]). The stack holds indexes still waiting, with decreasing values. Each value pops and answers every smaller waiting index. Push only in the first pass — the second pass exists only to answer elements that need to wrap around.",
      complexity: { time: "O(n)", space: "O(n)", why: "2n iterations; each index is pushed once and popped at most once." },
      code: `function nextGreaterElements(nums: number[]): number[] {
  const n = nums.length;
  const answer = new Array(n).fill(-1);
  const stack: number[] = [];
  for (let i = 0; i < 2 * n; i++) {
    const x = nums[i % n];
    while (stack.length && nums[stack[stack.length - 1]] < x) answer[stack.pop()!] = x;
    if (i < n) stack.push(i);
  }
  return answer;
}`,
    },
  ],
  complexityTalk: `The doubled walk is 2n steps, and each index is pushed once and popped at most once, so the total is O(n) — the constant 2 disappears.

**Why two passes are enough:** an element's next greater, if it exists, is within the next n − 1 positions going round. The second pass covers exactly those positions for every element still waiting.

**Why indexes, not values:** values repeat here, so a value→answer map would clash. Indexes also let you fill \`answer\` directly.

After the second pass, whatever is still on the stack is a copy of the maximum (or equal to it) — those keep −1. That's a quick sanity check to say aloud.`,
  interview: {
    script: `"This is next greater element on a circular array. A circular array behaves like the array written twice, so I loop i from 0 to 2n minus 1 and read nums at i mod n — no need to actually copy it. I keep a monotonic stack of indexes whose values decrease from bottom to top. For each value, I pop every index whose value is smaller and set its answer to the current value. I only push indexes in the first pass; the second pass just resolves the ones that need to wrap. The answer array starts at minus one, so whatever is never popped — the maximum — stays minus one. Each index is pushed and popped at most once, so it's O(n) time and O(n) space."`,
    keywords: [
      { term: "Circular → doubled array", meaning: "Walk 2n indexes with i % n instead of copying." },
      { term: "Monotonic stack of indexes", meaning: "Needed because values repeat." },
      { term: "Push only in the first pass", meaning: "Second pass only answers; it never adds work." },
    ],
    bonus: ["Avoid allocating nums + nums; use modulo.", "Explain why 2n steps suffice.", "Point out the max (and its equal copies) are the only −1s."],
    mistakes: ["Pushing in the second pass too (harmless but wasteful; may confuse the explanation)", "Using a value→answer map with duplicate values", "Looping only n times (misses wrap-arounds)", "Popping on `<=` (treats equal as greater)"],
    followUps: [
      { q: "Next greater element I (two arrays, distinct values)?", a: "Run the same stack over nums2 once (no wrap), store results in a map by value, then look up nums1." },
      { q: "Next greater element III (next larger number with the same digits)?", a: "That's next permutation on the digits: find the rightmost dip, swap with the smallest larger digit to its right, reverse the suffix; check the 32-bit limit." },
      { q: "Previous greater element in a circular array?", a: "Walk from 2n − 1 down to 0 with the same stack logic, or reverse the array and reuse this function." },
    ],
  },
  starter: `function nextGreaterElements(nums: number[]): number[] {

}`,
  tests: [
    { args: [[1, 2, 1]], expected: [2, -1, 2] },
    { args: [[1, 2, 3, 4, 3]], expected: [2, 3, 4, -1, 4] },
    { args: [[5, 4, 3, 2, 1]], expected: [-1, 5, 5, 5, 5], label: "Everything wraps" },
    { args: [[3, 3, 3]], expected: [-1, -1, -1], label: "All equal" },
    { args: [[7]], expected: [-1], label: "Single element" },
    { args: [[2, 1, 2, 4, 3]], expected: [4, 2, 4, -1, 4] },
  ],
};

export default note;
