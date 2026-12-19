import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "is-subsequence",
  pattern: "Same-direction two pointers",
  topics: ["Two Pointers", "String", "Dynamic Programming"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Bloomberg", "Adobe", "Yandex"],
  gist: "Walk t once; advance a pointer in s every time the current character matches. If the pointer reaches the end of s, it's a subsequence.",
  statement: `Can you get \`s\` by crossing out letters of \`t\`, without moving the ones that stay? Return \`true\` or \`false\`. Crossing out nothing is allowed.

For example, \`"ace"\` comes out of \`"abcde"\`, but \`"aec"\` does not.`,
  constraints: ["0 ≤ s.length ≤ 100", "0 ≤ t.length ≤ 10⁴", "s and t contain lowercase English letters"],
  examples: [
    { input: 's = "abc", t = "ahbgdc"', output: "true" },
    { input: 's = "axc", t = "ahbgdc"', output: "false", explain: "There is no x in t." },
  ],
  predict: [
    { input: 's = "", t = "abc"', output: "true", why: "Deleting every character gives the empty string." },
    { input: 's = "aaa", t = "aa"', output: "false", why: "Each character of t can be matched only once." },
    { input: 's = "ba", t = "ab"', output: "false", why: "Order matters: b comes after a in t." },
  ],
  edgeCases: ["Empty s (always true)", "Empty t with non-empty s", "s longer than t", "Repeated characters in s", "Same letters in the wrong order"],
  hints: [
    "If the first character of s appears several times in t, which occurrence is the safest one to match?",
    "Matching the earliest possible occurrence leaves the most of t for the rest of s. That's a greedy choice.",
    "i over s, j over t. For every j: if s[i] === t[j], i++. At the end, return i === s.length.",
  ],
  approaches: [
    {
      name: "indexOf from the last match",
      idea: "For each character of s, search t starting just after the previous match with indexOf. If any search returns -1, s isn't a subsequence. Same greedy idea, written with a library call.",
      complexity: { time: "O(|t|)", space: "O(1)", why: "Each indexOf starts where the last stopped, so t is scanned at most once in total." },
      code: `function isSubsequence(s: string, t: string): boolean {
  let from = 0;
  for (const ch of s) {
    const at = t.indexOf(ch, from);
    if (at === -1) return false;
    from = at + 1;
  }
  return true;
}`,
    },
    {
      name: "Two pointers, greedy match",
      idea: "Pointer i marks the next character of s still to match. Walk j across t; whenever t[j] equals s[i], match it and advance i. Taking the earliest match never hurts, because a later match would only leave less of t for the rest.",
      complexity: { time: "O(|t|)", space: "O(1)", why: "j visits each character of t once; i only moves forward." },
      code: `function isSubsequence(s: string, t: string): boolean {
  let i = 0;
  for (let j = 0; j < t.length && i < s.length; j++) {
    if (s[i] === t[j]) i++;
  }
  return i === s.length;
}`,
    },
  ],
  complexityTalk: `One pass over t, O(|t|), with O(1) space. Nothing can do better, since in the worst case every character of t must be read.

The follow-up is the real question: **"many s strings (10⁹ of them) against the same t"**. Then preprocess t once into, for each letter, a sorted list of its positions. Each s is answered by binary-searching for the next position after the previous match: O(|s| log |t|) per query instead of O(|t|).`,
  interview: {
    script: `"I'll use two pointers: i on s for the next character I still need, and j scanning t. Whenever t[j] equals s[i], I match it and move i forward. j always moves. Greedy is safe here because matching a character at its earliest occurrence leaves the most of t for the remaining characters. If i reaches the end of s, it's a subsequence. That's O(length of t) time and O(1) space. If there were many queries against the same t, I'd precompute the positions of each letter in t and binary-search the next position for each character of s."`,
    keywords: [
      { term: "Subsequence", meaning: "Order kept, gaps allowed (unlike a substring)." },
      { term: "Greedy earliest match", meaning: "Matching as early as possible never loses." },
      { term: "Index lists + binary search", meaning: "The answer to the many-queries follow-up." },
    ],
    bonus: ["Justify the greedy choice in one sentence.", "Answer the many-queries follow-up without being asked.", "Mention the DP view: it is LCS(s, t) === |s|."],
    mistakes: ["Confusing subsequence with substring", "Forgetting the empty s case", "Not stopping when i reaches s.length (harmless here, but reading s[i] past the end)"],
    followUps: [
      { q: "Many s queries against one huge t?", a: "Map each letter to the sorted list of its indices in t. For each char of s, binary-search the first index greater than the previous match. O(|s| log |t|) per query." },
      { q: "Count how many words are subsequences of t?", a: "Same index lists (Number of Matching Subsequences), or bucket words by the next letter they wait for and advance all buckets in one pass over t." },
      { q: "DP connection?", a: "s is a subsequence of t exactly when the Longest Common Subsequence of s and t has length |s|." },
    ],
  },
  starter: `function isSubsequence(s: string, t: string): boolean {

}`,
  tests: [
    { args: ["abc", "ahbgdc"], expected: true },
    { args: ["axc", "ahbgdc"], expected: false },
    { args: ["", "abc"], expected: true, label: "Empty s" },
    { args: ["a", ""], expected: false, label: "Empty t" },
    { args: ["aaa", "aa"], expected: false, label: "s longer than t" },
    { args: ["ba", "ab"], expected: false, label: "Wrong order" },
  ],
};

export default note;
