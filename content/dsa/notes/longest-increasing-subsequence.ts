import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "longest-increasing-subsequence",
  pattern: "LIS: O(n²) DP → patience sorting with binary search",
  topics: ["Array", "Dynamic Programming", "Binary Search"],
  companies: ["Google", "Amazon", "Microsoft", "Meta", "Bloomberg", "Apple", "Adobe", "Uber"],
  gist: "dp[i] = longest increasing subsequence ending at i = 1 + max dp[j] for smaller earlier values. Faster: keep the smallest possible tail for each length and binary-search where each number goes.",
  statement: `Cross out any numbers you like in \`nums\`, keeping the rest in order, so that what remains is **strictly increasing**. How many numbers can remain at most?`,
  constraints: ["1 ≤ nums.length ≤ 2500", "-10⁴ ≤ nums[i] ≤ 10⁴"],
  examples: [
    { input: "nums = [10, 9, 2, 5, 3, 7, 101, 18]", output: "4", explain: "[2, 3, 7, 101] (or [2, 5, 7, 18])." },
    { input: "nums = [0, 1, 0, 3, 2, 3]", output: "4", explain: "[0, 1, 2, 3]." },
  ],
  predict: [
    { input: "nums = [7, 7, 7, 7]", output: "1", why: "Strictly increasing: equal values don't extend each other." },
    { input: "nums = [5]", output: "1", why: "A single element." },
    { input: "nums = [4, 10, 4, 3, 8, 9]", output: "3", why: "[4, 8, 9] or [3, 8, 9]." },
  ],
  edgeCases: ["All equal → 1 (strict)", "Strictly decreasing → 1", "Already sorted → n", "Negative values"],
  hints: [
    "Fix the last element of the subsequence at index i. What could come right before it?",
    "dp[i] = 1 + max(dp[j]) over j < i with nums[j] < nums[i]. The answer is max(dp). That's O(n²).",
    "For O(n log n), keep `tails[k]` = the smallest tail of any increasing subsequence of length k + 1. For each x, binary-search the first tail ≥ x and replace it (or append if none). The length of `tails` is the answer.",
  ],
  approaches: [
    {
      name: "Recursion: take or skip with previous index",
      idea: "At index i, with the last taken index prev, either skip nums[i] or take it if it is larger than nums[prev]. Exponential: every subset is explored.",
      complexity: { time: "O(2ⁿ)", space: "O(n)", why: "Two choices per element, depth n." },
      code: `function lengthOfLIS(nums: number[]): number {
  const go = (i: number, prev: number): number => {
    if (i === nums.length) return 0;
    let best = go(i + 1, prev);
    if (prev === -1 || nums[i] > nums[prev]) best = Math.max(best, 1 + go(i + 1, i));
    return best;
  };
  return go(0, -1);
}`,
    },
    {
      name: "DP: longest ending at i",
      idea: "dp[i] starts at 1 (the element alone). For each earlier j with a smaller value, dp[i] = max(dp[i], dp[j] + 1). The answer is the largest dp[i].",
      complexity: { time: "O(n²)", space: "O(n)", why: "For each i, scan all j < i." },
      code: `function lengthOfLIS(nums: number[]): number {
  const dp = new Array<number>(nums.length).fill(1);
  let best = 1;
  for (let i = 1; i < nums.length; i++) {
    for (let j = 0; j < i; j++) if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1;
    best = Math.max(best, dp[i]);
  }
  return best;
}`,
    },
    {
      name: "Smallest tails + binary search",
      idea: "tails[k] is the smallest value that can end an increasing subsequence of length k + 1. tails is always sorted, so for each x binary-search the first tail ≥ x: replace it (a smaller tail is never worse), or append x if it is larger than every tail. The array's length is the LIS length (its contents are not necessarily a real subsequence).",
      complexity: { time: "O(n log n)", space: "O(n)", why: "n elements, one binary search over tails each." },
      code: `function lengthOfLIS(nums: number[]): number {
  const tails: number[] = [];
  for (const x of nums) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x; // replaces, or appends when lo === tails.length
  }
  return tails.length;
}`,
    },
  ],
  complexityTalk: `n ≤ 2500 makes O(n²) ≈ 6 × 10⁶ fine, so the quadratic DP is an acceptable answer. The follow-up is almost always "can you do better?" — **O(n log n)** with patience sorting.

Why replacing works: among all increasing subsequences of the same length, the one with the **smallest last value** is the easiest to extend. Replacing tails[k] with a smaller x never shortens anything and only makes future extensions easier. Using "first ≥ x" (lower bound) keeps the subsequence **strictly** increasing; "first > x" would allow equal values (non-decreasing).`,
  interview: {
    script: `"The quadratic DP: dp[i] is the length of the longest increasing subsequence ending at i, which is 1 plus the best dp[j] for any earlier j with a smaller value. Max over all i is the answer — O(n²). To get O(n log n), I keep tails, where tails[k] is the smallest possible last value of an increasing subsequence of length k + 1. tails stays sorted, so for each number I binary-search the first tail that is ≥ it and replace it, or append if it's bigger than all. The length of tails is the answer. Lower bound keeps it strictly increasing."`,
    keywords: [
      { term: "Ending-at-i state", meaning: "dp[i] = LIS that ends exactly at index i." },
      { term: "Patience sorting", meaning: "Piles of tails; number of piles = LIS length." },
      { term: "Lower bound", meaning: "First index with tails[k] ≥ x; gives strict increase." },
      { term: "Smallest tail invariant", meaning: "A smaller tail for the same length is always better." },
    ],
    bonus: ["Explain why tails is sorted and why its contents aren't the actual LIS.", "Show how to reconstruct the sequence with parent pointers.", "Mention strict vs non-decreasing (lower vs upper bound)."],
    mistakes: ["Returning dp[n − 1] instead of max(dp)", "Using upper bound (allows equal values)", "Claiming tails is the subsequence itself"],
    followUps: [
      { q: "Reconstruct the actual subsequence?", a: "In the O(n²) DP, store parent[i] = the j that gave dp[i]. In the O(n log n) version, store the index at each tails slot and a parent for each element." },
      { q: "Number of LIS (Number of Longest Increasing Subsequence)?", a: "Keep count[i] alongside dp[i]; when dp[j] + 1 equals dp[i], add count[j]; when it beats it, reset to count[j]. O(n²)." },
      { q: "Russian Doll Envelopes?", a: "Sort by width ascending and height descending, then LIS on heights with binary search. The descending tie-break stops equal widths from nesting." },
    ],
  },
  starter: `function lengthOfLIS(nums: number[]): number {

}`,
  tests: [
    { args: [[10, 9, 2, 5, 3, 7, 101, 18]], expected: 4 },
    { args: [[0, 1, 0, 3, 2, 3]], expected: 4 },
    { args: [[7, 7, 7, 7]], expected: 1, label: "All equal (strict)" },
    { args: [[5]], expected: 1, label: "Single element" },
    { args: [[5, 4, 3, 2, 1]], expected: 1, label: "Decreasing" },
    { args: [[4, 10, 4, 3, 8, 9]], expected: 3 },
  ],
};

export default note;
