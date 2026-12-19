import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "maximum-product-subarray",
  pattern: "Kadane's with max and min ending here",
  topics: ["Array", "Dynamic Programming"],
  companies: ["Amazon", "LinkedIn", "Microsoft", "Google", "Meta", "Bloomberg", "Apple", "Goldman Sachs"],
  gist: "A negative number flips the smallest product into the largest. So track both the max and the min product ending at each index.",
  statement: `Choose a **continuous** stretch of \`nums\`, at least one number long, whose numbers multiply to the biggest result. Return that product. It always fits in 32 bits.`,
  constraints: ["1 ≤ nums.length ≤ 2 × 10⁴", "-10 ≤ nums[i] ≤ 10", "The product of any prefix or suffix fits in a 32-bit integer"],
  examples: [
    { input: "nums = [2, 3, -2, 4]", output: "6", explain: "[2, 3]." },
    { input: "nums = [-2, 0, -1]", output: "0", explain: "[-2, -1] isn't contiguous; 0 is the best." },
  ],
  predict: [
    { input: "nums = [-2, 3, -4]", output: "24", why: "Two negatives cancel: the whole array. Tracking only the max would lose the -6 that becomes 24." },
    { input: "nums = [-2]", output: "-2", why: "One element, even negative, is the only subarray." },
    { input: "nums = [0, 2]", output: "2", why: "Zero resets the run; [2] alone is best." },
  ],
  edgeCases: ["Single negative element", "Zeros split the array into independent runs", "Even vs odd count of negatives", "All negative"],
  hints: [
    "Try plain Kadane (max ending here) on [-2, 3, -4]. Which product did it throw away that turned out to matter?",
    "A negative × the most negative product so far gives the most positive. Keep the minimum ending here too.",
    "For each x: candidates are x, maxHere·x, minHere·x. New max = max of the three, new min = min of the three (compute both from the OLD values). best = max(best, maxHere).",
  ],
  approaches: [
    {
      name: "Every subarray",
      idea: "For each start, multiply rightward and track the max. Quadratic.",
      complexity: { time: "O(n²)", space: "O(1)", why: "n starts × n ends with a running product." },
      code: `function maxProduct(nums: number[]): number {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    let prod = 1;
    for (let j = i; j < nums.length; j++) {
      prod *= nums[j];
      best = Math.max(best, prod);
    }
  }
  return best;
}`,
    },
    {
      name: "Prefix and suffix products",
      idea: "With no zeros, the best product is a prefix or a suffix (an odd count of negatives drops either the first or the last one). Scan from both ends, resetting the running product to 1 after a zero.",
      complexity: { time: "O(n)", space: "O(1)", why: "Two passes, one running product each." },
      code: `function maxProduct(nums: number[]): number {
  const n = nums.length;
  let best = -Infinity;
  let pre = 1;
  let suf = 1;
  for (let i = 0; i < n; i++) {
    pre = (pre === 0 ? 1 : pre) * nums[i];
    suf = (suf === 0 ? 1 : suf) * nums[n - 1 - i];
    best = Math.max(best, pre, suf);
  }
  return best;
}`,
    },
    {
      name: "Max and min ending here",
      idea: "Kadane's DP with two states: the largest and smallest product of a subarray ending at i. Each comes from x alone, maxHere·x, or minHere·x. A zero naturally resets both to 0.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass, three numbers of state." },
      code: `function maxProduct(nums: number[]): number {
  let maxHere = nums[0];
  let minHere = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    const a = maxHere * x;
    const b = minHere * x;
    maxHere = Math.max(x, a, b);
    minHere = Math.min(x, a, b);
    best = Math.max(best, maxHere);
  }
  return best;
}`,
    },
  ],
  complexityTalk: `n ≤ 2 × 10⁴, so O(n²) is 2 × 10⁸ — too slow in practice. The DP is O(n) time, O(1) space.

The probe is whether you see that **the DP state needs two values**. Plain Kadane is wrong because product is not monotone: a very negative product is one sign flip away from the best. That "carry the min as well as the max" idea recurs in stock problems and any DP over signed multiplication.`,
  interview: {
    script: `"This looks like Kadane's, but a negative number flips the smallest product into the largest, so I track two states: the max and the min product of a subarray ending at the current index. For each x, the new max is the largest of x, maxHere times x, and minHere times x, and the new min is the smallest of those three — computed from the old values before overwriting. A zero resets both to 0, which correctly starts a new run. I keep a global best. O(n) time, O(1) space."`,
    keywords: [
      { term: "Two-state DP", meaning: "maxHere and minHere both carried forward." },
      { term: "Sign flip", meaning: "min × negative can become the max." },
      { term: "Zero resets", meaning: "Any subarray through 0 has product 0." },
      { term: "Prefix/suffix trick", meaning: "With no zeros, the best is a prefix or suffix product." },
    ],
    bonus: ["Show the [-2, 3, -4] counterexample to single-state Kadane.", "Mention the prefix/suffix scan as an alternative proof.", "Discuss overflow if values weren't bounded (use BigInt or logs)."],
    mistakes: ["Updating maxHere before computing minHere from the old maxHere", "Initialising best to 0 (fails on [-2])", "Skipping x itself as a candidate (needed after a zero)"],
    followUps: [
      { q: "Return the subarray itself?", a: "Track the start index of each running state when it restarts at x; record (start, i) when best improves." },
      { q: "Products could overflow?", a: "Use BigInt, or compare sums of log|x| with a sign count for the max, at the cost of precision care." },
    ],
  },
  starter: `function maxProduct(nums: number[]): number {

}`,
  tests: [
    { args: [[2, 3, -2, 4]], expected: 6 },
    { args: [[-2, 0, -1]], expected: 0, label: "Zero in the middle" },
    { args: [[-2, 3, -4]], expected: 24, label: "Two negatives cancel" },
    { args: [[-2]], expected: -2, label: "Single negative" },
    { args: [[0, 2]], expected: 2 },
    { args: [[2, -5, -2, -4, 3]], expected: 24 },
  ],
};

export default note;
