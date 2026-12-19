import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "valid-anagram",
  pattern: "Frequency count (+1 / −1)",
  topics: ["Hash Table", "String", "Sorting"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Bloomberg", "Apple", "Uber", "Goldman Sachs"],
  gist: "Two strings are anagrams iff every character appears the same number of times. Count up for one string, down for the other, and check every count is zero.",
  statement: `Can you rearrange all the letters of \`s\` to spell \`t\`? Return \`true\` only if both use **the same letters, the same number of times**.`,
  constraints: ["1 ≤ s.length, t.length ≤ 5 × 10⁴", "s and t have only lowercase English letters"],
  examples: [
    { input: 's = "anagram", t = "nagaram"', output: "true" },
    { input: 's = "rat", t = "car"', output: "false", explain: "t has a c and no t." },
  ],
  predict: [
    { input: 's = "a", t = "ab"', output: "false", why: "Different lengths can never be anagrams — check this first." },
    { input: 's = "aacc", t = "ccac"', output: "false", why: "Same letters, different counts: a×2 vs a×1." },
    { input: 's = "listen", t = "silent"', output: "true", why: "Same six letters, rearranged." },
  ],
  edgeCases: ["Different lengths → false immediately", "Same letters with different counts", "Identical strings → true", "Single characters"],
  hints: [
    "If you could rearrange both strings into a standard order, how would you compare them?",
    "Sorting is O(n log n). What about just counting each letter instead?",
    "If lengths differ, return false. Use an array of 26: `+1` for each char of s, `−1` for each char of t. Anagram iff every slot ends at 0.",
  ],
  approaches: [
    {
      name: "Sort both and compare",
      idea: "Sorting puts any anagram into the same canonical order. Sort both strings' characters and compare the results. Simple, but sorting costs O(n log n) and copies both strings.",
      complexity: { time: "O(n log n)", space: "O(n)", why: "Two sorts of n characters; split creates arrays of n." },
      code: `function isAnagram(s: string, t: string): boolean {
  if (s.length !== t.length) return false;
  return s.split("").sort().join("") === t.split("").sort().join("");
}`,
    },
    {
      name: "Count array of 26",
      idea: "Anagrams have identical letter counts. Walk both strings together, adding 1 for s's character and subtracting 1 for t's. If every count returns to zero, the multisets match.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass over n positions, one pass over 26 slots; the array size is fixed by the alphabet." },
      code: `function isAnagram(s: string, t: string): boolean {
  if (s.length !== t.length) return false;
  const count = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) {
    count[s.charCodeAt(i) - 97]++;
    count[t.charCodeAt(i) - 97]--;
  }
  return count.every((c) => c === 0);
}`,
    },
  ],
  complexityTalk: `Sorting is O(n log n) and the counting pass is O(n); at 5 × 10⁴ characters both are fast, so the interviewer is listening for **why** counting is better and when it isn't. An array of 26 is O(1) space only because the alphabet is fixed — for Unicode input, switch to a Map, which is O(k) for k distinct characters.

The single +1/−1 array is a small upgrade over two separate count arrays: one structure, one final check.`,
  interview: {
    script: `"Anagrams have exactly the same character counts. First, if the lengths differ, I return false. Then I use one array of 26 counters: for each index, I increment for s's character and decrement for t's. At the end, every counter must be zero. That's O(n) time and O(1) space since the array is fixed at 26. Sorting both and comparing also works, but it's O(n log n). For Unicode I'd use a Map instead of the array."`,
    keywords: [
      { term: "Frequency count", meaning: "Compare letter counts, not orders." },
      { term: "+1 / −1 in one array", meaning: "Balance both strings in a single structure." },
      { term: "Length check first", meaning: "O(1) early exit for the common false case." },
      { term: "Canonical form", meaning: "Sorted string — the slower alternative." },
    ],
    bonus: ["Do the length check first and say why.", "Mention the Map version for Unicode input.", "Connect to Group Anagrams, where the count array becomes a key."],
    mistakes: ["Skipping the length check and only checking one direction of counts", "Using a Set (loses counts)", "Assuming lowercase when the interviewer said Unicode"],
    followUps: [
      { q: "What if the inputs contain Unicode characters?", a: "Use a Map<string, number>. Iterate with for...of so surrogate pairs stay together." },
      { q: "Find all anagrams of p inside s?", a: "Sliding window of length p with a 26-count array; compare counts (or track a 'matches' counter) as the window slides. O(n)." },
      { q: "Minimum steps to make t an anagram of s?", a: "Count differences: the sum of positive values in count(s) − count(t) is the number of characters of t to replace." },
    ],
  },
  starter: `function isAnagram(s: string, t: string): boolean {

}`,
  tests: [
    { args: ["anagram", "nagaram"], expected: true },
    { args: ["rat", "car"], expected: false },
    { args: ["a", "ab"], expected: false, label: "Different lengths" },
    { args: ["aacc", "ccac"], expected: false, label: "Same letters, different counts" },
    { args: ["listen", "silent"], expected: true },
    { args: ["x", "x"], expected: true, label: "Single character" },
  ],
};

export default note;
