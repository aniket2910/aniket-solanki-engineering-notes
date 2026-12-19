import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "maximum-subarray",
  pattern: "Kadane's algorithm (best ending here)",
  topics: ["Array", "Dynamic Programming", "Divide and Conquer"],
  companies: ["Amazon", "Microsoft", "Google", "Apple", "LinkedIn", "Bloomberg", "Adobe", "Uber", "Cisco"],
  gist: "The best subarray ending at i either extends the best ending at i − 1 or starts fresh at i. Track that, and the overall max.",
  statement: `Choose a **continuous** stretch of \`nums\`, at least one number long, with the biggest total. Return that total.`,
  constraints: ["1 ≤ nums.length ≤ 10⁵", "-10⁴ ≤ nums[i] ≤ 10⁴"],
  examples: [
    { input: "nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]", output: "6", explain: "[4, -1, 2, 1]." },
    { input: "nums = [5, 4, -1, 7, 8]", output: "23", explain: "The whole array." },
  ],
  predict: [
    { input: "nums = [-3, -1, -2]", output: "-1", why: "All negative: the best is the single largest element, not 0." },
    { input: "nums = [1]", output: "1", why: "One element is the only subarray." },
    { input: "nums = [2, -1, 2]", output: "3", why: "Keep the -1 because the 2 after it more than pays it back." },
  ],
  edgeCases: ["All negative → largest single element", "Single element", "Zeros", "Answer is the whole array"],
  hints: [
    "Fix the end index i. What is the best subarray that ends exactly at i?",
    "It is either nums[i] alone, or nums[i] added to the best subarray ending at i − 1. When is the second worse?",
    "cur = max(nums[i], cur + nums[i]); best = max(best, cur). Start both at nums[0] so all-negative arrays work.",
  ],
  approaches: [
    {
      name: "Every subarray with running sums",
      idea: "For each start i, extend j to the right keeping a running sum, and track the max. O(n²) — 5 × 10⁹ steps at n = 10⁵.",
      complexity: { time: "O(n²)", space: "O(1)", why: "n starts × up to n ends; the running sum avoids a third loop." },
      code: `function maxSubArray(nums: number[]): number {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      best = Math.max(best, sum);
    }
  }
  return best;
}`,
    },
    {
      name: "DP table: best ending at i",
      idea: "dp[i] = max(nums[i], dp[i − 1] + nums[i]). The answer is the max over all dp[i]. Shows the state explicitly before compressing it.",
      complexity: { time: "O(n)", space: "O(n)", why: "One pass, one array." },
      code: `function maxSubArray(nums: number[]): number {
  const dp = [nums[0]];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    dp[i] = Math.max(nums[i], dp[i - 1] + nums[i]);
    best = Math.max(best, dp[i]);
  }
  return best;
}`,
    },
    {
      name: "Kadane's algorithm",
      idea: "dp[i] reads only dp[i − 1], so keep it in one variable `cur`. If the running sum before i is negative, it can only hurt, so start fresh at nums[i].",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass, two numbers." },
      code: `function maxSubArray(nums: number[]): number {
  let cur = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    cur = Math.max(nums[i], cur + nums[i]);
    best = Math.max(best, cur);
  }
  return best;
}`,
    },
  ],
  complexityTalk: `n = 10⁵ rules out O(n²). Kadane's is O(n) time, O(1) space, and it is a DP whose state is **"best sum of a subarray ending exactly at i"** — the "ending here" framing is the general trick for contiguous-subarray problems.

The interviewer often asks for the **divide and conquer** O(n log n) version: the best subarray lies in the left half, the right half, or crosses the middle (best suffix of left + best prefix of right). It is slower, but it is the version that generalises to a segment tree for range queries with updates.`,
  interview: {
    script: `"I define cur as the best sum of a subarray that ends exactly at the current index. At each element, either I extend the previous subarray, cur + nums[i], or I start fresh at nums[i] — whichever is larger. If the running sum is negative, it can only drag things down, so I drop it. I also keep best, the max cur seen. Both start at nums[0] so an all-negative array returns its largest element rather than 0. That's Kadane's algorithm: O(n) time, O(1) space."`,
    keywords: [
      { term: "Kadane's algorithm", meaning: "Best-ending-here DP in O(1) space." },
      { term: "Best ending at i", meaning: "The state that makes contiguous problems linear." },
      { term: "Reset on negative", meaning: "A negative prefix never helps a later subarray." },
      { term: "Divide and conquer", meaning: "Left, right, or crossing the middle; O(n log n)." },
    ],
    bonus: ["Explain the all-negative case and why best starts at nums[0], not 0.", "Offer to return the indexes (track start when cur resets).", "Mention the divide-and-conquer / segment-tree version."],
    mistakes: ["Initialising best = 0 (wrong for all negatives)", "Resetting cur to 0 instead of nums[i]", "Confusing subarray (contiguous) with subsequence"],
    followUps: [
      { q: "Return the start and end indexes?", a: "When cur restarts at nums[i], set tempStart = i. When best improves, record (tempStart, i)." },
      { q: "Circular array (Maximum Sum Circular Subarray)?", a: "Answer = max(normal Kadane, total − minimum subarray). If all are negative, return the normal Kadane." },
      { q: "Maximum product instead of sum?", a: "Track both max and min ending here, because a negative times the min can become the max (Maximum Product Subarray)." },
    ],
  },
  starter: `function maxSubArray(nums: number[]): number {

}`,
  tests: [
    { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
    { args: [[5, 4, -1, 7, 8]], expected: 23 },
    { args: [[1]], expected: 1, label: "Single element" },
    { args: [[-3, -1, -2]], expected: -1, label: "All negative" },
    { args: [[2, -1, 2]], expected: 3 },
    { args: [[0, -1, 0]], expected: 0, label: "Zeros" },
  ],
};

export default note;
