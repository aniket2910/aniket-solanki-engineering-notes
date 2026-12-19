import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "find-the-index-of-the-first-occurrence-in-a-string",
  pattern: "Fixed window compare → KMP failure table",
  topics: ["Two Pointers", "String", "String Matching"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Apple", "Bloomberg", "Adobe", "Oracle"],
  gist: "Slide a needle-sized window over haystack. The brute force is fine to write; knowing why KMP avoids re-reading characters is the senior signal.",
  statement: `Write your own \`indexOf\`: return the position where \`needle\` **first starts** inside \`haystack\`, or \`-1\` if it never does. Built-ins like \`indexOf\`, \`includes\` and \`search\` are off limits.`,
  constraints: ["1 ≤ haystack.length, needle.length ≤ 10⁴", "Both strings contain only lowercase English letters"],
  examples: [
    { input: 'haystack = "sadbutsad", needle = "sad"', output: "0", explain: '"sad" occurs at 0 and 6; the first is 0.' },
    { input: 'haystack = "leetcode", needle = "leeto"', output: "-1" },
  ],
  predict: [
    { input: 'haystack = "a", needle = "a"', output: "0", why: "Whole string matches at 0." },
    { input: 'haystack = "aaa", needle = "aaaa"', output: "-1", why: "Needle longer than haystack: no window fits." },
    { input: 'haystack = "mississippi", needle = "issip"', output: "4", why: 'The partial match "issis" at 1 fails; the real match starts at 4.' },
  ],
  edgeCases: ["Needle longer than haystack", "Needle equals haystack", "Match at the very end", "Overlapping partial matches (aaab in aaaaab)", "Empty needle (LeetCode returns 0)"],
  hints: [
    "How many starting positions can the needle possibly have?",
    "For each start i in 0..n−m, compare needle character by character and stop at the first mismatch.",
    "For O(n + m): precompute for the needle the longest proper prefix that is also a suffix (the LPS table). On a mismatch, jump j back to lps[j − 1] instead of restarting, and never move i backward.",
  ],
  approaches: [
    {
      name: "Slide and compare",
      idea: "Try every start i from 0 to n − m. Compare characters until a mismatch or until all m match. Fast in practice because most windows fail on the first character.",
      complexity: { time: "O((n − m + 1) · m)", space: "O(1)", why: "Up to m comparisons for each of n − m + 1 windows; worst case like haystack = aaaa…ab, needle = aaab." },
      code: `function strStr(haystack: string, needle: string): number {
  const n = haystack.length;
  const m = needle.length;
  for (let i = 0; i + m <= n; i++) {
    let j = 0;
    while (j < m && haystack[i + j] === needle[j]) j++;
    if (j === m) return i;
  }
  return -1;
}`,
    },
    {
      name: "KMP (prefix function)",
      idea: "lps[k] = length of the longest proper prefix of needle[0..k] that is also its suffix. On a mismatch after matching j characters, those j characters are known; the longest prefix of the needle that can still be in progress is lps[j − 1], so j jumps there and i never moves back.",
      complexity: { time: "O(n + m)", space: "O(m)", why: "Building lps is O(m); the scan moves i forward n times and j can fall back at most as often as it rose." },
      code: `function strStr(haystack: string, needle: string): number {
  const m = needle.length;
  if (m === 0) return 0;
  const lps = new Array<number>(m).fill(0);
  for (let i = 1, len = 0; i < m; ) {
    if (needle[i] === needle[len]) lps[i++] = ++len;
    else if (len > 0) len = lps[len - 1];
    else lps[i++] = 0;
  }
  for (let i = 0, j = 0; i < haystack.length; ) {
    if (haystack[i] === needle[j]) {
      i++;
      j++;
      if (j === m) return i - m;
    } else if (j > 0) j = lps[j - 1];
    else i++;
  }
  return -1;
}`,
    },
  ],
  complexityTalk: `The brute force is O(n·m) in the worst case (10⁸ here, borderline), but typically near O(n). Most interviewers accept it if it's clean and you can **name** the worst case and the fix.

KMP's guarantee is O(n + m): the haystack pointer **never moves backward**. The amortised argument: j increases by at most 1 per step of i, and each fallback decreases it, so total fallbacks ≤ n.

Alternatives worth one line each: **Rabin–Karp** (rolling hash, O(n + m) expected, also handles many patterns), and **Z-algorithm** (Z-array of needle + "$" + haystack).`,
  interview: {
    script: `"The straightforward approach is to slide a window of the needle's length over the haystack and compare character by character, stopping at the first mismatch. That's O(n times m) in the worst case, like searching aaab in aaaaaaab, but usually fast. To guarantee linear time I'd use KMP: precompute for the needle the longest proper prefix that's also a suffix at each position. When a mismatch happens after j matched characters, I don't restart — I set j to lps[j − 1], because those characters are already known to match, and the haystack pointer never moves back. That's O(n + m) time and O(m) space."`,
    keywords: [
      { term: "LPS / prefix function", meaning: "Longest proper prefix that is also a suffix, per position of the needle." },
      { term: "No backtracking on the text", meaning: "KMP's haystack pointer only moves forward." },
      { term: "Rolling hash (Rabin–Karp)", meaning: "Compare window hashes in O(1), verify on a hash hit." },
    ],
    bonus: ["Give the worst-case input for the brute force.", "Explain the LPS fallback with an example like ABABC.", "Mention Rabin–Karp for multiple patterns."],
    mistakes: ["Looping i up to n instead of n − m (reads past the end)", "Returning the end index instead of the start", "Building LPS with len = lps[len] instead of lps[len − 1]", "Calling indexOf when told not to"],
    followUps: [
      { q: "Search for many patterns at once?", a: "Aho–Corasick (a trie with failure links, KMP generalised), or Rabin–Karp with a set of hashes when patterns share a length." },
      { q: "Repeated Substring Pattern?", a: "s is made of a repeated block iff lps[n−1] > 0 and n % (n − lps[n−1]) === 0. Same table." },
      { q: "Shortest Palindrome?", a: "Build LPS of s + '#' + reverse(s); the last value is the longest palindromic prefix." },
    ],
  },
  starter: `function strStr(haystack: string, needle: string): number {

}`,
  tests: [
    { args: ["sadbutsad", "sad"], expected: 0 },
    { args: ["leetcode", "leeto"], expected: -1 },
    { args: ["aaa", "aaaa"], expected: -1, label: "Needle longer than haystack" },
    { args: ["mississippi", "issip"], expected: 4, label: "Partial match first" },
    { args: ["aaaaab", "aaab"], expected: 2, label: "Overlapping prefix (KMP fallback)" },
    { args: ["abc", "c"], expected: 2, label: "Match at the end" },
  ],
};

export default note;
