import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "longest-substring-without-repeating-characters",
  pattern: "Variable sliding window + last-seen map",
  topics: ["Hash Table", "String", "Sliding Window"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Apple", "Bloomberg", "Adobe", "Uber", "Goldman Sachs"],
  gist: "Grow the window on the right; when the new character repeats inside it, jump the left edge just past that character's last position.",
  statement: `How long is the longest continuous piece of \`s\` in which **no character appears twice**? Skipping characters is not allowed.`,
  constraints: ["0 ≤ s.length ≤ 5 × 10⁴", "s consists of English letters, digits, symbols and spaces"],
  examples: [
    { input: 's = "abcabcbb"', output: "3", explain: '"abc".' },
    { input: 's = "bbbbb"', output: "1" },
    { input: 's = "pwwkew"', output: "3", explain: '"wke".' },
  ],
  predict: [
    { input: 's = ""', output: "0", why: "Empty string, empty window." },
    { input: 's = "abba"', output: "2", why: "At the last a, its previous index 0 is already left of the window (which starts at 2). left must not move backward." },
    { input: 's = " "', output: "1", why: "A space is a character too." },
  ],
  edgeCases: ["Empty string", "All characters equal", "All characters distinct", "A repeat whose last index is already outside the window (abba)", "Spaces and symbols"],
  hints: [
    "Every candidate is a window [left, right]. If [left, right] has a repeat, does any wider window with the same left?",
    "So move right forward one step at a time, and move left only when the new character is already inside the window.",
    "Store each character's last index. At right, if last[ch] ≥ left, set left = last[ch] + 1. Then record last[ch] = right and best = max(best, right − left + 1).",
  ],
  approaches: [
    {
      name: "Every start, extend until a repeat",
      idea: "For each start i, extend j with a fresh Set until a character repeats; record the length. Simple, but restarts from scratch at every i.",
      complexity: { time: "O(n · k)", space: "O(k)", why: "Each start extends at most k = alphabet size steps before a repeat; worst case O(n²) for large alphabets." },
      code: `function lengthOfLongestSubstring(s: string): number {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set<string>();
    for (let j = i; j < s.length && !seen.has(s[j]); j++) {
      seen.add(s[j]);
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
    },
    {
      name: "Sliding window with a Set",
      idea: "Keep the window's characters in a Set. Add s[right]; while it's already in the Set, delete s[left] and move left. Each character enters and leaves once.",
      complexity: { time: "O(n)", space: "O(k)", why: "left and right each move at most n times." },
      code: `function lengthOfLongestSubstring(s: string): number {
  const window = new Set<string>();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    while (window.has(s[right])) window.delete(s[left++]);
    window.add(s[right]);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
    {
      name: "Sliding window with last-seen index",
      idea: "Store the last index of each character. When s[right] was last seen inside the window, jump left directly to one past it instead of shrinking step by step. The max guards against jumping backward (the abba case).",
      complexity: { time: "O(n)", space: "O(k)", why: "One pass; each step is O(1) map work." },
      code: `function lengthOfLongestSubstring(s: string): number {
  const last = new Map<string, number>();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const prev = last.get(s[right]);
    if (prev !== undefined && prev >= left) left = prev + 1;
    last.set(s[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
  ],
  complexityTalk: `The brute force restarts at every index; the sliding window never moves left backward, so the total work is O(n). Space is O(min(n, k)) where k is the alphabet size (128 for ASCII), so many people say O(1).

Set version vs last-index version: both are O(n). The Set version can touch each character twice (once with right, once with left); the map version jumps, so it does exactly one pass. Either is a full answer; the jump version is the one to finish on.`,
  interview: {
    script: `"I'll use a sliding window that always contains distinct characters. The right pointer moves one character at a time. I keep a map from each character to the last index I saw it at. If the new character was last seen at or after the window's left edge, it's a duplicate inside the window, so I jump left to one past that index. The check against left matters: in 'abba', the second a was last seen before the window, so left must not move back. Then I update the character's last index and the best length. Each character is processed once: O(n) time, O(k) space for the alphabet."`,
    keywords: [
      { term: "Variable-size window", meaning: "Grow right every step, shrink left only when the invariant breaks." },
      { term: "Window invariant", meaning: "Every character in [left, right] is distinct." },
      { term: "Last-seen index", meaning: "Lets left jump instead of crawl." },
    ],
    bonus: ["Call out the abba case before writing code.", "State space as O(min(n, alphabet)).", "Mention an array of 128 instead of a Map for ASCII."],
    mistakes: ["Setting left = prev + 1 without checking prev ≥ left (window moves backward)", "Length as right − left (missing + 1)", "Clearing the whole Set on a repeat (loses valid characters)"],
    followUps: [
      { q: "At most k distinct characters?", a: "Same window with a count map; while the map has more than k keys, shrink from the left, deleting keys whose count hits 0." },
      { q: "Return the substring itself?", a: "Record the start whenever best improves; return s.slice(start, start + best)." },
    ],
  },
  starter: `function lengthOfLongestSubstring(s: string): number {

}`,
  tests: [
    { args: ["abcabcbb"], expected: 3 },
    { args: ["bbbbb"], expected: 1, label: "All the same" },
    { args: ["pwwkew"], expected: 3 },
    { args: [""], expected: 0, label: "Empty string" },
    { args: ["abba"], expected: 2, label: "Stale index (left must not go back)" },
    { args: [" "], expected: 1, label: "Single space" },
  ],
};

export default note;
