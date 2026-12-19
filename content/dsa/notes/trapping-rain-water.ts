import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "trapping-rain-water",
  pattern: "Water at i = min(maxLeft, maxRight) − height[i]",
  topics: ["Array", "Two Pointers", "Dynamic Programming", "Stack", "Monotonic Stack"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Apple", "Bloomberg", "Goldman Sachs", "Uber", "Adobe"],
  gist: "Each bar holds water up to the lower of the tallest walls on its left and right. Two pointers compute that without storing either array.",
  statement: `\`height\` is the side view of a row of blocks, each one unit wide. When it rains, water stays in the dips between taller blocks.

How many units of water stay in total?`,
  constraints: ["1 ≤ n ≤ 2 × 10⁴", "0 ≤ height[i] ≤ 10⁵"],
  examples: [
    { input: "height = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]", output: "6" },
    { input: "height = [4, 2, 0, 3, 2, 5]", output: "9", explain: "Water above each bar: 0, 2, 4, 1, 2, 0." },
  ],
  predict: [
    { input: "height = [3, 0, 3]", output: "3", why: "The middle bar sits under a level of 3." },
    { input: "height = [1, 2, 3]", output: "0", why: "Strictly rising: no right wall for any bar." },
    { input: "height = [5, 4, 1, 2]", output: "1", why: "The bar of height 1 has walls 5 (left) and 2 (right) → level 2, holds 1. The 4 is above level 2, so it holds nothing." },
  ],
  edgeCases: ["Fewer than 3 bars (nothing traps)", "Monotonic increasing or decreasing", "Flat plateau", "Single deep valley", "Many equal-height walls"],
  hints: [
    "Think per bar, not per pool: how high can the water stand above bar i?",
    "The level above i is min(tallest bar to its left, tallest bar to its right). Water at i is that minus height[i], if positive.",
    "Two pointers: keep leftMax and rightMax. If leftMax < rightMax, the left bar's level is decided by leftMax alone: add leftMax − height[l] and move l. Otherwise do the same on the right.",
  ],
  approaches: [
    {
      name: "Scan left and right for every bar",
      idea: "For each i, scan left for the tallest bar and right for the tallest bar, then add min of the two minus height[i]. Correct but quadratic.",
      complexity: { time: "O(n²)", space: "O(1)", why: "Each of n bars scans up to n others." },
      code: `function trap(height: number[]): number {
  let water = 0;
  for (let i = 0; i < height.length; i++) {
    let left = 0;
    let right = 0;
    for (let j = 0; j <= i; j++) left = Math.max(left, height[j]);
    for (let j = i; j < height.length; j++) right = Math.max(right, height[j]);
    water += Math.min(left, right) - height[i];
  }
  return water;
}`,
    },
    {
      name: "Prefix max and suffix max arrays",
      idea: "Precompute leftMax[i] (tallest in 0..i) in one pass and rightMax[i] (tallest in i..n−1) in another. Then the answer is the sum of min(leftMax[i], rightMax[i]) − height[i].",
      complexity: { time: "O(n)", space: "O(n)", why: "Three linear passes and two extra arrays." },
      code: `function trap(height: number[]): number {
  const n = height.length;
  const leftMax = new Array<number>(n).fill(0);
  const rightMax = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) leftMax[i] = Math.max(height[i], i > 0 ? leftMax[i - 1] : 0);
  for (let i = n - 1; i >= 0; i--) rightMax[i] = Math.max(height[i], i < n - 1 ? rightMax[i + 1] : 0);
  let water = 0;
  for (let i = 0; i < n; i++) water += Math.min(leftMax[i], rightMax[i]) - height[i];
  return water;
}`,
    },
    {
      name: "Monotonic stack (fill by layers)",
      idea: "Keep a stack of indices with decreasing heights. When a taller bar arrives, pop the bottom of a pool; the water above it is bounded by the new bar and the bar now on top of the stack: width × (min of the two walls − bottom). Fills horizontal layers instead of columns.",
      complexity: { time: "O(n)", space: "O(n)", why: "Each index is pushed and popped once; the stack can hold n indices." },
      code: `function trap(height: number[]): number {
  const stack: number[] = [];
  let water = 0;
  for (let i = 0; i < height.length; i++) {
    while (stack.length && height[i] > height[stack[stack.length - 1]]) {
      const bottom = stack.pop()!;
      if (!stack.length) break;
      const left = stack[stack.length - 1];
      const width = i - left - 1;
      water += width * (Math.min(height[left], height[i]) - height[bottom]);
    }
    stack.push(i);
  }
  return water;
}`,
    },
    {
      name: "Two pointers",
      idea: "Move inward from both ends with running leftMax and rightMax. If leftMax < rightMax, the left bar's right wall is at least rightMax, so its level is exactly leftMax: settle it and move l. Otherwise settle the right bar. No arrays needed.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass; each bar is settled exactly once." },
      code: `function trap(height: number[]): number {
  let l = 0;
  let r = height.length - 1;
  let leftMax = 0;
  let rightMax = 0;
  let water = 0;
  while (l < r) {
    leftMax = Math.max(leftMax, height[l]);
    rightMax = Math.max(rightMax, height[r]);
    if (leftMax < rightMax) {
      water += leftMax - height[l];
      l++;
    } else {
      water += rightMax - height[r];
      r--;
    }
  }
  return water;
}`,
    },
  ],
  complexityTalk: `This is the classic "show the progression" problem: O(n²) → O(n) time with O(n) space → O(n) time with O(1) space. Interviewers often want all three named.

The key to the two-pointer step: you don't need the **exact** taller wall, only proof that **some** wall on the other side is at least as tall as your current max. If leftMax < rightMax, the true right max for bar l is ≥ rightMax > leftMax, so min(...) = leftMax. That bar is settled without knowing the rest.

The monotonic stack is the same O(n) but counts water in horizontal layers; it's the version to reach for if the follow-up asks for the pools themselves.`,
  interview: {
    script: `"For any bar, water stands up to the lower of the tallest bar on its left and the tallest on its right, so the water above it is that minimum minus its height. The direct way is prefix-max and suffix-max arrays, O(n) time and O(n) space. To get O(1) space, I use two pointers from both ends with a running left max and right max. If the left max is smaller than the right max, I know the left bar's level is the left max, because something on the right is at least as tall. So I add leftMax minus height[l] and move l. Otherwise I settle the right bar the same way. Each bar is settled once: O(n) time, O(1) space."`,
    keywords: [
      { term: "min(maxLeft, maxRight) − h", meaning: "Water above one bar." },
      { term: "Prefix / suffix max", meaning: "Precomputed tallest wall on each side." },
      { term: "Settle the smaller side", meaning: "The smaller running max is the true level for that side's bar." },
      { term: "Monotonic stack", meaning: "Alternative that fills water in horizontal layers." },
    ],
    bonus: ["Walk through all three versions and their space costs.", "Justify why the smaller max side can be settled.", "Mention Trapping Rain Water II (2-D) uses a min-heap from the border inward."],
    mistakes: ["Updating the max after adding water (can go negative)", "Moving the side with the larger max", "Confusing it with Container With Most Water", "Off-by-one width in the stack version (i − left − 1)"],
    followUps: [
      { q: "2-D version (Trapping Rain Water II)?", a: "Push all border cells into a min-heap. Pop the lowest wall, look at unvisited neighbours: water = max(0, wall − h), push them with height max(wall, h). O(mn log(mn))." },
      { q: "Which pools hold the water?", a: "The stack version naturally discovers each bounded region as it pops." },
    ],
  },
  starter: `function trap(height: number[]): number {

}`,
  tests: [
    { args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
    { args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
    { args: [[1, 2, 3]], expected: 0, label: "Rising, nothing trapped" },
    { args: [[3, 0, 3]], expected: 3, label: "Single valley" },
    { args: [[5]], expected: 0, label: "Single bar" },
    { args: [[5, 4, 1, 2]], expected: 1, label: "Lower right wall" },
  ],
};

export default note;
