import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "jump-game",
  pattern: "DP reachability → greedy farthest reach",
  topics: ["Array", "Dynamic Programming", "Greedy"],
  companies: ["Amazon", "Microsoft", "Google", "Meta", "Apple", "Bloomberg", "Adobe", "Uber"],
  gist: "Track the farthest index reachable so far. If the scan ever stands past it, you're stuck; if it covers the last index, you're done.",
  statement: `You start at index \`0\` of \`nums\`. Each \`nums[i]\` is the **maximum** jump length from index \`i\` (any shorter jump is also allowed).

Return \`true\` if you can reach the last index.`,
  constraints: ["1 ≤ nums.length ≤ 10⁴", "0 ≤ nums[i] ≤ 10⁵"],
  examples: [
    { input: "nums = [2, 3, 1, 1, 4]", output: "true", explain: "0 → 1 → 4." },
    { input: "nums = [3, 2, 1, 0, 4]", output: "false", explain: "Every route lands on index 3, whose jump is 0." },
  ],
  predict: [
    { input: "nums = [0]", output: "true", why: "Already at the last index." },
    { input: "nums = [0, 1]", output: "false", why: "Stuck at index 0 with a jump of 0." },
    { input: "nums = [2, 0, 0]", output: "true", why: "Jump 2 straight to the last index; the zeros don't matter." },
  ],
  edgeCases: ["Single element → true", "Zero at index 0 with more elements → false", "Zeros you can jump over", "Huge jump values"],
  hints: [
    "For each index, ask: can I get here at all? It's reachable if some earlier reachable index can jump this far.",
    "That DP is O(n²). Instead of asking per index, summarise the past with one number: the farthest index you could reach so far.",
    "maxReach = 0. For i in order: if i > maxReach return false; maxReach = max(maxReach, i + nums[i]); if maxReach ≥ n − 1 return true.",
  ],
  approaches: [
    {
      name: "Recursion from each index",
      idea: "canReach(i) is true if i is the last index, or any jump length 1..nums[i] leads to a reachable-to-end index. Exponential without memo.",
      complexity: { time: "O(2ⁿ)", space: "O(n)", why: "Every index can branch into many others; repeated work." },
      code: `function canJump(nums: number[]): boolean {
  const last = nums.length - 1;
  const can = (i: number): boolean => {
    if (i >= last) return true;
    for (let step = nums[i]; step >= 1; step--) if (can(i + step)) return true;
    return false;
  };
  return can(0);
}`,
    },
    {
      name: "Bottom-up DP (good indexes)",
      idea: "good[i] = from i you can reach the end. Fill from the right: good[i] is true if some j in (i, i + nums[i]] is good.",
      complexity: { time: "O(n²)", space: "O(n)", why: "For each i, scan up to nums[i] ahead (capped at n)." },
      code: `function canJump(nums: number[]): boolean {
  const n = nums.length;
  const good = new Array<boolean>(n).fill(false);
  good[n - 1] = true;
  for (let i = n - 2; i >= 0; i--) {
    const far = Math.min(n - 1, i + nums[i]);
    for (let j = i + 1; j <= far; j++) {
      if (good[j]) {
        good[i] = true;
        break;
      }
    }
  }
  return good[0];
}`,
    },
    {
      name: "Greedy farthest reach",
      idea: "Every index up to maxReach is reachable (you can always take a shorter jump). Scan left to right; if i passes maxReach, there's a gap you can't cross. Otherwise extend maxReach with i + nums[i].",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass, one number." },
      code: `function canJump(nums: number[]): boolean {
  let maxReach = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > maxReach) return false;
    maxReach = Math.max(maxReach, i + nums[i]);
    if (maxReach >= nums.length - 1) return true;
  }
  return true;
}`,
    },
  ],
  complexityTalk: `With n = 10⁴ and jumps up to 10⁵, the O(n²) DP is ~10⁸ in the worst case — borderline. The greedy is O(n), O(1).

Why greedy is safe here: reachability is **contiguous**. If you can reach index k, you can reach every index before k (stop earlier on the same jump). So one number, the farthest reach, captures the entire DP table. The interviewer is checking that you can **justify** the greedy, not just state it — this "collapse the DP into one number" step is exactly the reasoning they want.`,
  interview: {
    script: `"A DP works — mark each index as good if it can reach a good index ahead — but that's O(n²). The key observation is that the reachable indexes always form a prefix: if I can reach k, I can reach everything before k by jumping shorter. So I just track the farthest index reachable so far. Scanning left to right, if my index ever exceeds that farthest reach, there's a gap and I return false. Otherwise I extend the reach with i + nums[i], and return true as soon as it covers the last index. O(n) time, O(1) space."`,
    keywords: [
      { term: "Farthest reach", meaning: "The one number summarising all reachable indexes." },
      { term: "Contiguous reachability", meaning: "Reachable indexes form a prefix; that's why greedy works." },
      { term: "Good index (DP)", meaning: "An index from which the end is reachable." },
    ],
    bonus: ["Justify why reachable indexes are contiguous.", "Mention the right-to-left greedy: track the leftmost good index.", "Early exit when maxReach ≥ n − 1."],
    mistakes: ["Always taking the maximum jump (can land on a 0)", "Checking i > maxReach after updating maxReach", "Off-by-one comparing to n instead of n − 1"],
    followUps: [
      { q: "Minimum number of jumps (Jump Game II)?", a: "BFS by levels: track the end of the current jump's range and the farthest reach inside it; count a jump each time i hits the current end." },
      { q: "Jump either i + nums[i] or i − nums[i] (Jump Game III)?", a: "BFS/DFS from start with a visited set, looking for any index with value 0. O(n)." },
    ],
  },
  starter: `function canJump(nums: number[]): boolean {

}`,
  tests: [
    { args: [[2, 3, 1, 1, 4]], expected: true },
    { args: [[3, 2, 1, 0, 4]], expected: false, label: "Stuck on a zero" },
    { args: [[0]], expected: true, label: "Single element" },
    { args: [[0, 1]], expected: false, label: "Zero at the start" },
    { args: [[2, 0, 0]], expected: true },
    { args: [[1, 1, 0, 1]], expected: false },
  ],
};

export default note;
