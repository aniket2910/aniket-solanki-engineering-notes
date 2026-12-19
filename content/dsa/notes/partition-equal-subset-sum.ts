import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "partition-equal-subset-sum",
  pattern: "0/1 knapsack (subset sum)",
  topics: ["Array", "Dynamic Programming"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Apple", "Bloomberg", "Adobe", "Uber"],
  gist: "Two equal halves means one subset sums to total / 2. That's subset sum: a 0/1 knapsack over reachable sums, iterated backwards so each number is used once.",
  statement: `\`nums\` holds positive numbers. Can you deal them all into **two piles with the same total**? Return \`true\` or \`false\`.`,
  constraints: ["1 ≤ nums.length ≤ 200", "1 ≤ nums[i] ≤ 100"],
  examples: [
    { input: "nums = [1, 5, 11, 5]", output: "true", explain: "[1, 5, 5] and [11]." },
    { input: "nums = [1, 2, 3, 5]", output: "false", explain: "Total 11 is odd." },
  ],
  predict: [
    { input: "nums = [2, 2]", output: "true", why: "[2] and [2]." },
    { input: "nums = [1]", output: "false", why: "One element can't be split into two equal non-empty halves (total is odd anyway)." },
    { input: "nums = [3, 3, 3, 4, 5]", output: "true", why: "Total 18, target 9: [4, 5] and [3, 3, 3]." },
  ],
  edgeCases: ["Odd total → false immediately", "One element larger than total / 2 → false", "Single element", "Many equal values"],
  hints: [
    "If the two halves are equal, what must each one sum to? What does that rule out right away?",
    "The question becomes: is there a subset summing to target = total / 2? Each number is either in it or not.",
    "Boolean dp[s] = some subset reaches sum s. dp[0] = true. For each num, for s from target down to num: dp[s] ||= dp[s − num]. Going downward stops a number being used twice.",
  ],
  approaches: [
    {
      name: "Recursion: take or skip",
      idea: "can(i, remaining): skip nums[i], or take it if it fits. Exponential in n.",
      complexity: { time: "O(2ⁿ)", space: "O(n)", why: "Two choices per element, depth n." },
      code: `function canPartition(nums: number[]): boolean {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2) return false;
  const can = (i: number, rem: number): boolean => {
    if (rem === 0) return true;
    if (i === nums.length || rem < 0) return false;
    return can(i + 1, rem - nums[i]) || can(i + 1, rem);
  };
  return can(0, total / 2);
}`,
    },
    {
      name: "Memoization on (index, remaining)",
      idea: "There are only n × (target + 1) distinct (i, rem) pairs. Cache them.",
      complexity: { time: "O(n · target)", space: "O(n · target)", why: "One computation per state, O(1) work each." },
      code: `function canPartition(nums: number[]): boolean {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2) return false;
  const target = total / 2;
  const memo = new Map<number, boolean>();
  const can = (i: number, rem: number): boolean => {
    if (rem === 0) return true;
    if (i === nums.length || rem < 0) return false;
    const key = i * (target + 1) + rem;
    if (memo.has(key)) return memo.get(key)!;
    const ok = can(i + 1, rem - nums[i]) || can(i + 1, rem);
    memo.set(key, ok);
    return ok;
  };
  return can(0, target);
}`,
    },
    {
      name: "2D tabulation",
      idea: "dp[i][s] = some subset of the first i numbers sums to s. dp[i][s] = dp[i − 1][s] (skip) || dp[i − 1][s − nums[i − 1]] (take).",
      complexity: { time: "O(n · target)", space: "O(n · target)", why: "n + 1 rows × target + 1 columns." },
      code: `function canPartition(nums: number[]): boolean {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2) return false;
  const target = total / 2;
  const n = nums.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<boolean>(target + 1).fill(false));
  for (let i = 0; i <= n; i++) dp[i][0] = true;
  for (let i = 1; i <= n; i++) {
    for (let s = 1; s <= target; s++) {
      dp[i][s] = dp[i - 1][s] || (s >= nums[i - 1] && dp[i - 1][s - nums[i - 1]]);
    }
  }
  return dp[n][target];
}`,
    },
    {
      name: "1D boolean array, backwards",
      idea: "Each row reads only the previous row. Use one array and iterate s from target down to num, so dp[s − num] still holds the previous row's value and each number is used at most once.",
      complexity: { time: "O(n · target)", space: "O(target)", why: "Same work; one row of target + 1 booleans." },
      code: `function canPartition(nums: number[]): boolean {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2) return false;
  const target = total / 2;
  const dp = new Array<boolean>(target + 1).fill(false);
  dp[0] = true;
  for (const num of nums) {
    for (let s = target; s >= num; s--) {
      if (dp[s - num]) dp[s] = true;
    }
    if (dp[target]) return true;
  }
  return dp[target];
}`,
    },
  ],
  complexityTalk: `With n ≤ 200 and values ≤ 100, target ≤ 10⁴, so n · target ≤ 2 × 10⁶ — fast. This is **pseudo-polynomial**: polynomial in the numeric value of target, not in the input size. Subset sum is NP-complete in general; the DP only works because the values are small.

The key interview detail is the **direction of the inner loop**. Going downward is the **0/1 knapsack** (each item once); going upward would let dp[s − num] already include num, which is the **unbounded knapsack** (Coin Change). A bitset (\`bits |= bits << num\` with BigInt) is a neat constant-factor speed-up.`,
  interview: {
    script: `"If the two halves are equal, each sums to total / 2, so an odd total is false right away. Otherwise it's subset sum: can some subset reach target = total / 2? That's a 0/1 knapsack. I keep a boolean array dp where dp[s] means sum s is reachable, with dp[0] true. For each number, I go s from target down to the number and set dp[s] if dp[s − num] is true. Going downward makes sure each number is used at most once. That's O(n · target) time and O(target) space — pseudo-polynomial."`,
    keywords: [
      { term: "Subset sum", meaning: "Is some subset equal to a target?" },
      { term: "0/1 knapsack", meaning: "Each item used at most once; iterate capacity downward." },
      { term: "Pseudo-polynomial", meaning: "Polynomial in the target value, not the input length." },
      { term: "Bitset DP", meaning: "Reachable sums as bits; shift-or per number." },
    ],
    bonus: ["Explain why the loop goes downward and what upward would mean.", "Early exit as soon as dp[target] is true.", "Mention NP-completeness and that small values make DP feasible."],
    mistakes: ["Iterating s upward (reuses an element)", "Forgetting the odd-total check", "Using a sum-of-two-pointers greedy after sorting (fails)"],
    followUps: [
      { q: "Partition into k equal subsets?", a: "Backtracking with bucket sums and pruning, or bitmask DP over used elements: O(2ⁿ · n). Knapsack alone isn't enough." },
      { q: "Minimise the difference between the two subset sums?", a: "Same reachable-sums DP up to total / 2; answer = total − 2 · (largest reachable s ≤ total / 2)." },
      { q: "Count subsets that sum to target?", a: "dp[s] += dp[s − num], still iterating downward. Target Sum reduces to this." },
    ],
  },
  starter: `function canPartition(nums: number[]): boolean {

}`,
  tests: [
    { args: [[1, 5, 11, 5]], expected: true },
    { args: [[1, 2, 3, 5]], expected: false, label: "Odd total" },
    { args: [[2, 2]], expected: true },
    { args: [[1]], expected: false, label: "Single element" },
    { args: [[3, 3, 3, 4, 5]], expected: true },
    { args: [[1, 2, 5]], expected: false, label: "Even total, no subset" },
  ],
};

export default note;
