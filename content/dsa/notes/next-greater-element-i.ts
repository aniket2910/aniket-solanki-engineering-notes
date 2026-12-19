import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "next-greater-element-i",
  pattern: "Monotonic decreasing stack + hash map",
  topics: ["Array", "Hash Table", "Stack", "Monotonic Stack"],
  companies: ["Amazon", "Bloomberg", "Google", "Microsoft", "Meta", "Adobe"],
  gist: "Precompute 'next greater' for every value of nums2 in one pass with a monotonic stack, then answer nums1 by lookup.",
  statement: `\`nums2\` has no repeated values, and every value of \`nums1\` also appears in \`nums2\`.

For each value of \`nums1\`, go to its place in \`nums2\` and look right: what is the **first bigger value** you meet? Use \`-1\` if there is none. **Follow-up:** do it in time proportional to both lengths added together.`,
  constraints: ["1 ≤ nums1.length ≤ nums2.length ≤ 1000", "0 ≤ nums1[i], nums2[i] ≤ 10⁴", "All values are unique", "Every value of nums1 appears in nums2"],
  examples: [
    { input: "nums1 = [4, 1, 2], nums2 = [1, 3, 4, 2]", output: "[-1, 3, -1]", explain: "Nothing greater after 4; after 1 comes 3; nothing after 2." },
    { input: "nums1 = [2, 4], nums2 = [1, 2, 3, 4]", output: "[3, -1]" },
  ],
  predict: [
    { input: "nums1 = [6], nums2 = [6, 5, 4, 7]", output: "[7]", why: "Next greater is the first greater to the right, not the adjacent one." },
    { input: "Stack (bottom→top) after scanning nums2 = [5, 3, 1] left to right", output: "[5, 3, 1]", why: "No value found its next greater yet, so the stack stays decreasing." },
    { input: "Then 4 arrives", output: "pops 1 → 4, 3 → 4; stack becomes [5, 4]", why: "4 is the next greater for every smaller value waiting on top." },
  ],
  edgeCases: ["Strictly decreasing nums2 (all −1)", "Strictly increasing nums2 (each answer is its neighbour)", "nums1 equals nums2", "Last element of nums2 (always −1)"],
  hints: [
    "For one value, scanning to its right works. Can you avoid rescanning the same part of nums2 for every query?",
    "Process nums2 once. Keep the values that are still waiting for a greater element. When a new value arrives, which waiting values does it answer?",
    "Keep a stack that decreases from bottom to top. For each x in nums2, pop every top smaller than x and record map[top] = x, then push x. Answer nums1 from the map (default −1).",
  ],
  approaches: [
    {
      name: "Find, then scan right",
      idea: "For each value in nums1, find its index in nums2 and scan to the right for the first greater value.",
      complexity: { time: "O(m · n)", space: "O(1) extra", why: "Each of the m queries may scan all n elements of nums2." },
      code: `function nextGreaterElement(nums1: number[], nums2: number[]): number[] {
  return nums1.map((x) => {
    let j = nums2.indexOf(x) + 1;
    while (j < nums2.length && nums2[j] <= x) j++;
    return j < nums2.length ? nums2[j] : -1;
  });
}`,
    },
    {
      name: "Monotonic stack over nums2, then lookup",
      idea: "Scan nums2 once. The stack holds values still waiting for a greater element, decreasing from bottom to top. A new value x answers every smaller value on top: pop each and record its next greater as x. Then push x. Leftovers have no next greater. Answer nums1 with the map.",
      complexity: { time: "O(n + m)", space: "O(n)", why: "Each value of nums2 is pushed once and popped at most once; each query is an O(1) map lookup." },
      code: `function nextGreaterElement(nums1: number[], nums2: number[]): number[] {
  const next = new Map<number, number>();
  const stack: number[] = [];
  for (const x of nums2) {
    while (stack.length && stack[stack.length - 1] < x) next.set(stack.pop()!, x);
    stack.push(x);
  }
  return nums1.map((x) => next.get(x) ?? -1);
}`,
    },
  ],
  complexityTalk: `The brute force is O(m·n) — fine at 1000 × 1000, but the follow-up asks for linear time, and that is the real question.

**Why the stack version is O(n) despite the nested while:** count pushes and pops, not loop iterations. Each element is pushed once and popped at most once, so the while loop runs at most n times **in total** across the whole scan. This "amortised over the scan" argument is what interviewers want to hear for every monotonic-stack problem.

**Why the stack stays decreasing:** anything smaller than the new value has just found its answer and leaves. What's left above the new push is all larger. So the stack is always the values still waiting, in decreasing order.

The map works because values are **distinct**. With duplicates, key the map by index instead.`,
  interview: {
    script: `"The brute force scans right for every query, O(m times n). To get linear time I precompute the next greater for every value in nums2 with a monotonic stack. The stack holds values that haven't found a greater element yet, and it's decreasing from bottom to top. When a new value comes in, every smaller value on top has just found its next greater — I pop them and record that in a map. Then I push the new value. Anything left on the stack at the end has no greater element. Finally I map each nums1 value through the map, defaulting to minus one. Each element is pushed and popped at most once, so it's O(n plus m) time and O(n) space."`,
    keywords: [
      { term: "Monotonic stack", meaning: "A stack kept in sorted order; pops happen when the order would break." },
      { term: "Waiting set", meaning: "The stack holds elements whose answer hasn't arrived yet." },
      { term: "Amortised O(n)", meaning: "Each element is pushed and popped at most once overall." },
      { term: "Precompute + lookup", meaning: "Answer all of nums2 once, then serve nums1 queries in O(1)." },
    ],
    bonus: ["Justify O(n) by counting pushes/pops.", "Say the map relies on distinct values (use indexes otherwise).", "Mention the right-to-left variant: pop everything ≤ x, the top is the answer, push x."],
    mistakes: ["Using `<=` when popping (fine here since values are distinct, but wrong with duplicates)", "Calling the nested loop O(n²)", "Looking for the next greater in nums1 instead of nums2", "Forgetting the −1 default"],
    followUps: [
      { q: "Circular array?", a: "Next Greater Element II: iterate 2n times with index i % n, only push during the first pass. Store indexes in the stack." },
      { q: "Distance to the next greater instead of its value?", a: "Daily Temperatures: store indexes on the stack and record i − top when popping." },
      { q: "Next smaller element?", a: "Flip the comparison: keep an increasing stack and pop while top > x." },
    ],
  },
  starter: `function nextGreaterElement(nums1: number[], nums2: number[]): number[] {

}`,
  tests: [
    { args: [[4, 1, 2], [1, 3, 4, 2]], expected: [-1, 3, -1] },
    { args: [[2, 4], [1, 2, 3, 4]], expected: [3, -1] },
    { args: [[6], [6, 5, 4, 7]], expected: [7], label: "Not the neighbour" },
    { args: [[3, 2, 1], [3, 2, 1]], expected: [-1, -1, -1], label: "Strictly decreasing" },
    { args: [[1], [1]], expected: [-1], label: "Single element" },
  ],
};

export default note;
