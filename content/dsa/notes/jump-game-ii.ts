import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "jump-game-ii",
  pattern: "DP min jumps → greedy BFS by levels",
  topics: ["Array", "Dynamic Programming", "Greedy"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Apple", "Bloomberg", "Adobe", "Goldman Sachs"],
  gist: "Each jump reaches a window of indexes. The next window ends at the farthest point reachable from the current one. Count windows until the last index is inside.",
  statement: `You start at index \`0\` of \`nums\`. From index \`i\` you can jump to any index from \`i + 1\` to \`i + nums[i]\`.

Return the **minimum number of jumps** to reach the last index. The last index is always reachable.`,
  constraints: ["1 ≤ nums.length ≤ 10⁴", "0 ≤ nums[i] ≤ 1000", "It's guaranteed that you can reach nums[n − 1]"],
  examples: [
    { input: "nums = [2, 3, 1, 1, 4]", output: "2", explain: "0 → 1 → 4." },
    { input: "nums = [2, 3, 0, 1, 4]", output: "2" },
  ],
  predict: [
    { input: "nums = [0]", output: "0", why: "Already at the last index: no jumps." },
    { input: "nums = [1, 1, 1, 1]", output: "3", why: "Each jump moves one step." },
    { input: "nums = [5, 1, 1, 1, 1]", output: "1", why: "One jump from 0 covers index 4." },
  ],
  edgeCases: ["Single element → 0", "First jump covers the end → 1", "All 1s → n − 1", "Don't count a jump when standing on the last index"],
  hints: [
    "dp[i] = fewest jumps to reach i. How would you fill it from earlier indexes? What does that cost?",
    "Think in BFS levels: after k jumps, the reachable indexes form one contiguous window. The next window ends at the farthest i + nums[i] from inside the current window.",
    "jumps = 0, end = 0, farthest = 0. For i from 0 to n − 2: farthest = max(farthest, i + nums[i]); if i === end, jumps++ and end = farthest.",
  ],
  approaches: [
    {
      name: "Recursion: try every jump",
      idea: "minJumps(i) = 1 + min over each reachable j of minJumps(j), with 0 at the last index. Exponential without caching.",
      complexity: { time: "Exponential", space: "O(n)", why: "Each index branches into up to nums[i] others." },
      code: `function jump(nums: number[]): number {
  const last = nums.length - 1;
  const go = (i: number): number => {
    if (i >= last) return 0;
    let best = Infinity;
    for (let s = 1; s <= nums[i]; s++) best = Math.min(best, 1 + go(i + s));
    return best;
  };
  return go(0);
}`,
    },
    {
      name: "DP: min jumps to each index",
      idea: "dp[0] = 0. From each i, relax every j it can reach: dp[j] = min(dp[j], dp[i] + 1).",
      complexity: { time: "O(n · maxJump)", space: "O(n)", why: "Each index relaxes up to nums[i] successors." },
      code: `function jump(nums: number[]): number {
  const n = nums.length;
  const dp = new Array<number>(n).fill(Infinity);
  dp[0] = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j <= Math.min(n - 1, i + nums[i]); j++) {
      if (dp[i] + 1 < dp[j]) dp[j] = dp[i] + 1;
    }
  }
  return dp[n - 1];
}`,
    },
    {
      name: "Greedy BFS by windows",
      idea: "The indexes reachable in k jumps are one contiguous window [start, end]. While scanning the window, record the farthest reach. When i reaches end, the window is used up: take one more jump and the new end is that farthest reach. Stop before the last index so no extra jump is counted.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass; three numbers." },
      code: `function jump(nums: number[]): number {
  let jumps = 0;
  let end = 0;
  let farthest = 0;
  for (let i = 0; i < nums.length - 1; i++) {
    farthest = Math.max(farthest, i + nums[i]);
    if (i === end) {
      jumps++;
      end = farthest;
    }
  }
  return jumps;
}`,
    },
  ],
  complexityTalk: `With n = 10⁴ and jumps up to 1000, the DP is up to 10⁷ — acceptable but not optimal. The greedy is O(n), O(1).

The insight is that this is **BFS on an implicit graph** where every level is a contiguous range, so the queue collapses into two numbers (current end, farthest). The interviewer usually wants to hear the BFS framing because it explains *why* the greedy gives the minimum: each window is exactly the set of indexes reachable with that many jumps.`,
  interview: {
    script: `"A DP over min jumps to each index works but is O(n times max jump). Better: think of it as BFS. After k jumps, the reachable indexes form one contiguous window. While I scan through the current window I track the farthest index any of them can reach. When I hit the end of the window, I must jump again, so I increment the count and the new window ends at that farthest point. I loop only to n − 2 so I don't count a jump from the last index. O(n) time, O(1) space."`,
    keywords: [
      { term: "Implicit BFS", meaning: "Levels = number of jumps; each level is a window." },
      { term: "Window end", meaning: "Last index reachable with the current jump count." },
      { term: "Farthest reach", meaning: "Where the next window will end." },
    ],
    bonus: ["Explain why the loop stops at n − 2.", "Tie it to BFS shortest path on unit-weight edges.", "Note what to return if the end were unreachable (check farthest ≤ i)."],
    mistakes: ["Looping to n − 1 and counting one jump too many", "Greedily jumping to the max-value index instead of the max reach", "Forgetting the n = 1 case"],
    followUps: [
      { q: "The end might be unreachable?", a: "If after updating, farthest ≤ i at a window end, return -1." },
      { q: "Return the actual path?", a: "Record which index produced the farthest reach for each window, then follow those choices." },
      { q: "Video Stitching / Minimum Taps to Water a Garden?", a: "The same window-greedy over intervals: convert to 'from x you can reach y' and count windows." },
    ],
  },
  starter: `function jump(nums: number[]): number {

}`,
  tests: [
    { args: [[2, 3, 1, 1, 4]], expected: 2 },
    { args: [[2, 3, 0, 1, 4]], expected: 2 },
    { args: [[0]], expected: 0, label: "Single element" },
    { args: [[1, 1, 1, 1]], expected: 3, label: "All ones" },
    { args: [[5, 1, 1, 1, 1]], expected: 1, label: "One jump covers it" },
    { args: [[1, 2, 1, 1, 1]], expected: 3 },
  ],
};

export default note;
