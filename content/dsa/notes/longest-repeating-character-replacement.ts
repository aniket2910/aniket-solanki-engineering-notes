import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "longest-repeating-character-replacement",
  pattern: "Sliding window: length − maxFreq ≤ k",
  topics: ["Hash Table", "String", "Sliding Window"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Bloomberg", "Uber", "Adobe"],
  gist: "A window is fixable when (window length − count of its most common letter) ≤ k. Slide and keep the largest fixable window.",
  statement: `\`s\` is made of capital letters, and you may overwrite **up to \`k\`** of them with any other capital. How long can you make a continuous stretch of **one single letter**?`,
  constraints: ["1 ≤ s.length ≤ 10⁵", "s has only uppercase English letters", "0 ≤ k ≤ s.length"],
  examples: [
    { input: 's = "ABAB", k = 2', output: "4", explain: "Change both As (or both Bs)." },
    { input: 's = "AABABBA", k = 1', output: "4", explain: 'Change the A at index 3: "AABBBBA" has BBBB.' },
  ],
  predict: [
    { input: 's = "AAAA", k = 0', output: "4", why: "Already uniform; no changes needed." },
    { input: 's = "ABCD", k = 0', output: "1", why: "No changes allowed, every letter is alone." },
    { input: 's = "ABBB", k = 2', output: "4", why: "Changing one A is enough; extra budget can't exceed the string length." },
  ],
  edgeCases: ["k = 0 (longest run of one letter)", "k ≥ length (whole string)", "Single character", "All distinct letters"],
  hints: [
    "In a fixed window, which letter should all the others be changed into, and how many changes does that cost?",
    "Cost of a window = length − (count of its most frequent letter). It's valid while cost ≤ k.",
    "Expand right, update counts and maxFreq. If (right − left + 1) − maxFreq > k, decrement count[s[left]] and move left by one. The answer is the largest window seen. maxFreq never needs to decrease.",
  ],
  approaches: [
    {
      name: "Every window",
      idea: "For each start, extend the end while maintaining counts and the max count; whenever length − maxCount ≤ k, update the answer. Quadratic.",
      complexity: { time: "O(n²)", space: "O(26)", why: "n starts × up to n extensions, O(1) work each." },
      code: `function characterReplacement(s: string, k: number): number {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const count = new Array<number>(26).fill(0);
    let maxFreq = 0;
    for (let j = i; j < s.length; j++) {
      const c = s.charCodeAt(j) - 65;
      maxFreq = Math.max(maxFreq, ++count[c]);
      if (j - i + 1 - maxFreq <= k) best = Math.max(best, j - i + 1);
      else break;
    }
  }
  return best;
}`,
    },
    {
      name: "Sliding window, recompute maxFreq on shrink",
      idea: "Grow right; while the window is invalid, shrink left and recompute the true max count by scanning the 26 counters. Exact and O(26n).",
      complexity: { time: "O(26 · n)", space: "O(26)", why: "Each pointer moves n times; each check scans 26 counters." },
      code: `function characterReplacement(s: string, k: number): number {
  const count = new Array<number>(26).fill(0);
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    count[s.charCodeAt(right) - 65]++;
    while (right - left + 1 - Math.max(...count) > k) count[s.charCodeAt(left++) - 65]--;
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
    {
      name: "Sliding window with a never-shrinking maxFreq",
      idea: "Keep maxFreq as the highest count ever seen. The window only grows when a strictly better maxFreq appears; otherwise it slides at the same size (shift left by one). A stale, too-high maxFreq can only keep a window at its current size, never report a length that wasn't achieved earlier.",
      complexity: { time: "O(n)", space: "O(26)", why: "One pass; left moves at most once per step." },
      code: `function characterReplacement(s: string, k: number): number {
  const count = new Array<number>(26).fill(0);
  let left = 0;
  let maxFreq = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    maxFreq = Math.max(maxFreq, ++count[s.charCodeAt(right) - 65]);
    if (right - left + 1 - maxFreq > k) {
      count[s.charCodeAt(left) - 65]--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
  ],
  complexityTalk: `With 26 letters, O(26n) is already linear, and many interviewers accept it. The O(n) trick is the "maxFreq never decreases" argument, and interviewers ask for it precisely because it looks wrong.

Why it's safe: the answer is the largest window ever valid. A window of length L is only valid if some letter appears at least L − k times. If maxFreq is stale, the window just doesn't grow; it slides at its current size. It can only grow when a real count beats the old maxFreq, which means a genuinely larger valid window exists.`,
  interview: {
    script: `"In any window, the cheapest fix is to turn everything into the most common letter, which costs window length minus that letter's count. So a window is valid when length minus maxFreq is at most k. I slide a window: add the right character, update its count and maxFreq. If the window becomes invalid, I move left forward by one, so the window keeps its size instead of shrinking. I deliberately never decrease maxFreq: the window can only grow when some letter's count beats the best maxFreq so far, and that's exactly when a longer valid window exists. One pass, O(n) time, O(26) space."`,
    keywords: [
      { term: "Replacement cost", meaning: "length − maxFreq: letters that aren't the majority." },
      { term: "Non-shrinking window", meaning: "Slide with if, not while: the window never gets smaller." },
      { term: "Stale maxFreq", meaning: "Safe because the answer only grows when maxFreq truly grows." },
    ],
    bonus: ["Explain why maxFreq can stay stale.", "Offer the O(26n) exact version first if unsure, then optimise.", "Relate it to Max Consecutive Ones III (binary alphabet, same window)."],
    mistakes: ["Recomputing max with a full scan inside a while (fine) but forgetting to decrement counts", "Using k as the count of the majority letter", "Assuming lowercase (charCode − 97)"],
    followUps: [
      { q: "Max Consecutive Ones III (flip at most k zeros)?", a: "Same window with zeros as the 'cost': shrink while zeros in window > k." },
      { q: "Why not decrease maxFreq when shrinking?", a: "A lower maxFreq would only allow shorter windows, which can't improve the answer." },
    ],
  },
  starter: `function characterReplacement(s: string, k: number): number {

}`,
  tests: [
    { args: ["ABAB", 2], expected: 4 },
    { args: ["AABABBA", 1], expected: 4 },
    { args: ["AAAA", 0], expected: 4, label: "Already uniform" },
    { args: ["ABCD", 0], expected: 1, label: "k = 0, all distinct" },
    { args: ["ABBB", 2], expected: 4, label: "Budget bigger than needed" },
    { args: ["ABAA", 0], expected: 2, label: "k = 0 picks the longest run" },
  ],
};

export default note;
