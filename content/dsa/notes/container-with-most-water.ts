import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "container-with-most-water",
  pattern: "Opposite-end pointers, move the shorter side",
  topics: ["Array", "Two Pointers", "Greedy"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Apple", "Bloomberg", "Adobe", "Goldman Sachs"],
  gist: "Area = width × shorter wall. Start widest; the shorter wall is the only thing limiting you, so moving the taller wall can never help.",
  statement: `Picture a vertical wall at every index \`i\`, with height \`height[i]\`. Choose two walls; the ground between them is the bottom of a tank.

The tank fills only up to the shorter wall, and it cannot be tilted. Return the **largest amount of water** two walls can hold.`,
  constraints: ["2 ≤ n ≤ 10⁵", "0 ≤ height[i] ≤ 10⁴"],
  examples: [
    { input: "height = [1, 8, 6, 2, 5, 4, 8, 3, 7]", output: "49", explain: "Lines at 1 (height 8) and 8 (height 7): width 7 × min(8, 7) = 49." },
    { input: "height = [1, 1]", output: "1" },
  ],
  predict: [
    { input: "height = [4, 3, 2, 1, 4]", output: "16", why: "The two ends, both 4, width 4." },
    { input: "height = [1, 2, 1]", output: "2", why: "Ends: width 2 × 1 = 2. The tall middle has no tall partner." },
    { input: "height = [0, 0, 5]", output: "0", why: "Any pair with a 0 wall holds nothing; 5 pairs only with 0s." },
  ],
  edgeCases: ["Two lines only", "Zero-height walls", "Equal heights at both pointers", "Tallest lines adjacent (small width)"],
  hints: [
    "Write the area of a pair (i, j) as a formula. Which of the two heights matters?",
    "Start with the widest pair, i = 0 and j = n − 1. If you move the taller wall inward, can the area ever increase?",
    "Record the area, then move whichever pointer has the shorter wall. Repeat until they meet.",
  ],
  approaches: [
    {
      name: "Every pair",
      idea: "Compute (j − i) × min(height[i], height[j]) for every pair and keep the max. Correct but O(n²): 5 × 10⁹ pairs at n = 10⁵.",
      complexity: { time: "O(n²)", space: "O(1)", why: "n(n−1)/2 pairs." },
      code: `function maxArea(height: number[]): number {
  let best = 0;
  for (let i = 0; i < height.length; i++)
    for (let j = i + 1; j < height.length; j++) best = Math.max(best, (j - i) * Math.min(height[i], height[j]));
  return best;
}`,
    },
    {
      name: "Two pointers, move the shorter wall",
      idea: "Start at both ends (maximum width). The shorter wall caps the area; any pair using it with a closer partner is narrower and still capped by it, so it can be discarded. Move it inward and repeat. Each step throws away one line with proof.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pointer moves each step; n − 1 steps in total." },
      code: `function maxArea(height: number[]): number {
  let l = 0;
  let r = height.length - 1;
  let best = 0;
  while (l < r) {
    const h = Math.min(height[l], height[r]);
    best = Math.max(best, h * (r - l));
    if (height[l] < height[r]) l++;
    else r--;
  }
  return best;
}`,
    },
  ],
  complexityTalk: `n = 10⁵ makes O(n²) a timeout, so the interviewer is checking whether the greedy move can be **justified**, not just remembered.

The proof: say height[l] ≤ height[r]. Every other pair that uses l is (l, k) with k < r: narrower, and its height is at most height[l]. So none beats the current pair, and l is done. Moving the taller wall instead could only shrink the width while the short wall still caps the height.

When the heights are equal, moving either is safe: neither can do better with a narrower partner.`,
  interview: {
    script: `"The area of two lines is the distance between them times the shorter one. I start with pointers at both ends, which gives the widest container, and record its area. Then I move the pointer at the shorter wall inward. The reason: the shorter wall is the limit. Any other container using it would be narrower and still no taller than it, so it can't beat what I've already recorded — that wall is finished. Moving the taller one could never help, since width drops and height is still capped by the short wall. Each step removes one line, so it's O(n) time and O(1) space."`,
    keywords: [
      { term: "Bottleneck", meaning: "The shorter wall decides the height." },
      { term: "Greedy elimination", meaning: "Each move proves one line can't be in a better pair." },
      { term: "Width shrinks monotonically", meaning: "Only a taller min height can beat the current area." },
    ],
    bonus: ["Give the elimination proof, not just the rule.", "Note equal heights can move either pointer.", "Contrast with Trapping Rain Water (sum over all bars vs one pair)."],
    mistakes: ["Moving the taller wall", "Using max instead of min for the height", "Width as r − l + 1 (lines, not cells)", "Confusing it with Trapping Rain Water"],
    followUps: [
      { q: "How is this different from Trapping Rain Water?", a: "Here water sits between exactly two chosen lines and inner lines are ignored. In Trapping Rain Water every bar holds water above it, so the answer is a sum." },
      { q: "Can you skip ahead faster?", a: "After moving the short side, skip every line not taller than the old short wall: it can't win. Same O(n) bound, fewer area computations." },
    ],
  },
  starter: `function maxArea(height: number[]): number {

}`,
  tests: [
    { args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 },
    { args: [[1, 1]], expected: 1, label: "Two lines" },
    { args: [[4, 3, 2, 1, 4]], expected: 16, label: "Equal ends" },
    { args: [[1, 2, 1]], expected: 2 },
    { args: [[0, 0, 5]], expected: 0, label: "Zero-height walls" },
  ],
};

export default note;
