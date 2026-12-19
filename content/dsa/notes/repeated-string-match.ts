import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "repeated-string-match",
  pattern: "Bounded repetition + substring search (KMP)",
  topics: ["String", "String Matching"],
  companies: ["Google", "Amazon", "Microsoft", "Meta"],
  gist: "If b fits anywhere in a repeated a, it fits within ⌈|b|/|a|⌉ + 1 copies. So the search is bounded; KMP over the virtually repeated a makes it a guaranteed O(|a| + |b|).",
  statement: `Write \`a\` several times in a row. What is the **fewest copies** after which \`b\` appears somewhere inside? Answer \`-1\` if it never will.

Zero copies give the empty string.`,
  constraints: ["1 ≤ a.length, b.length ≤ 10⁴", "a and b have only lowercase English letters"],
  examples: [
    { input: 'a = "abcd", b = "cdabcdab"', output: "3", explain: '"abcdabcdabcd" contains "cdabcdab".' },
    { input: 'a = "a", b = "aa"', output: "2" },
  ],
  predict: [
    { input: 'a = "abc", b = "wxyz"', output: "-1", why: "b has letters a never has." },
    { input: 'a = "aa", b = "a"', output: "1", why: "One copy already contains b." },
    { input: 'a = "abc", b = "cabcabca"', output: "4", why: "b starts at the last c of copy 1 and ends at the first a of copy 4." },
  ],
  edgeCases: ["b contains a letter not in a → -1", "b shorter than a (answer 1 or 2)", "b starts near the end of a copy (needs one extra copy)", "b equals a"],
  hints: [
    "How long must the repeated string be, at least? And once b could start anywhere in the first copy of a, how much longer?",
    "Let q = ⌈|b| / |a|⌉. Why is checking q and q + 1 copies enough?",
    "Search b in the infinite string a[i % |a|] for i < |a| + |b| with KMP. On a match ending at index i, the answer is ⌈(i + 1) / |a|⌉; no match → -1.",
  ],
  approaches: [
    {
      name: "Repeat to length, try one more copy",
      idea: "Repeat a until its length is at least |b| (q copies) and check includes; if not, check q + 1 copies. Any match must start inside the first copy, so it ends within q + 1 copies — more never helps. Simple, but includes has no worst-case guarantee.",
      complexity: { time: "O((|a| + |b|) · |b|) worst case", space: "O(|a| + |b|)", why: "The repeated string has length ≤ |a| + |b| + |a|; a naive substring search compares up to |b| characters at each start." },
      code: `function repeatedStringMatch(a: string, b: string): number {
  const q = Math.ceil(b.length / a.length);
  const repeated = a.repeat(q);
  if (repeated.includes(b)) return q;
  if ((repeated + a).includes(b)) return q + 1;
  return -1;
}`,
    },
    {
      name: "KMP over the virtually repeated a",
      idea: "Build b's prefix function (longest proper prefix that is also a suffix, for each prefix of b). Then stream the characters a[i % |a|] for i from 0 while i < |a| + |b|, matching against b with KMP so the text pointer never moves back. The first full match ending at i needs ⌈(i + 1) / |a|⌉ copies.",
      complexity: { time: "O(|a| + |b|)", space: "O(|b|)", why: "The prefix function takes O(|b|); the scan reads at most |a| + |b| text characters and KMP's pointer falls back at most as often as it advances." },
      code: `function repeatedStringMatch(a: string, b: string): number {
  const m = b.length;
  const lps = new Array(m).fill(0);
  for (let i = 1, len = 0; i < m; ) {
    if (b[i] === b[len]) lps[i++] = ++len;
    else if (len > 0) len = lps[len - 1];
    else lps[i++] = 0;
  }
  const n = a.length;
  let j = 0;
  for (let i = 0; i < n + m; i++) {
    const ch = a[i % n];
    while (j > 0 && ch !== b[j]) j = lps[j - 1];
    if (ch === b[j]) j++;
    if (j === m) return Math.ceil((i + 1) / n);
  }
  return -1;
}`,
    },
  ],
  complexityTalk: `The key insight is the **bound**: any occurrence of b starts inside the first copy of a (shift it left by |a| otherwise), so the text never needs to be longer than |a| + |b|. Without that bound, a solution keeps repeating forever on the -1 case.

After that, it's substring search. \`includes\` is fine in practice, but naive matching is O(n · m) on inputs like a = "aaaa…ab". **KMP** guarantees O(n + m) by never moving the text pointer back; **Rabin–Karp** (rolling hash) is the other standard answer. Interviewers at Google like this problem precisely to see whether you can name and sketch one of them.`,
  interview: {
    script: `"If b appears in some repetition of a, it can start inside the first copy, so it ends within ceiling of |b| over |a| plus one copies. That bounds the search: I only need a text of length |a| + |b|. The simple version builds q and q plus one copies and calls includes. For a guaranteed bound I run KMP: build b's prefix function, then stream a[i mod |a|] for i up to |a| + |b|, never backing up the text pointer. When the match length reaches |b| at index i, the answer is ceiling of (i + 1) over |a|. If the scan ends, return -1. O(|a| + |b|) time, O(|b|) space."`,
    keywords: [
      { term: "Search bound", meaning: "q = ⌈|b|/|a|⌉; at most q + 1 copies are ever needed." },
      { term: "KMP / prefix function", meaning: "Longest proper prefix that is also a suffix; avoids re-scanning." },
      { term: "Rabin–Karp", meaning: "Rolling hash alternative for substring search." },
      { term: "Virtual repetition", meaning: "Index a[i % |a|] instead of building the string." },
    ],
    bonus: ["Prove the q + 1 bound out loud.", "Note the virtual repetition avoids allocating the repeated string.", "Offer Rabin–Karp as the alternative and mention hash collisions."],
    mistakes: ["Looping without a bound (infinite on -1 cases)", "Checking only q copies and missing a match that spills into one more", "Off-by-one when converting the match end to a copy count"],
    followUps: [
      { q: "Implement strStr (first occurrence of needle in haystack)?", a: "The same KMP: build lps for the needle, scan the haystack, return i − m + 1 when j reaches m." },
      { q: "Rotate String: is b a rotation of a?", a: "Equal lengths and b is a substring of a + a. KMP makes it O(n)." },
      { q: "Explain the Rabin–Karp version.", a: "Hash b and each |b|-length window of the virtual text with a rolling polynomial hash; on equal hashes verify characters. O(n + m) expected." },
    ],
  },
  starter: `function repeatedStringMatch(a: string, b: string): number {

}`,
  tests: [
    { args: ["abcd", "cdabcdab"], expected: 3 },
    { args: ["a", "aa"], expected: 2 },
    { args: ["abc", "wxyz"], expected: -1, label: "Impossible" },
    { args: ["aa", "a"], expected: 1, label: "b shorter than a" },
    { args: ["abc", "cabcabca"], expected: 4, label: "Spills into an extra copy" },
    { args: ["abc", "abc"], expected: 1, label: "b equals a" },
  ],
};

export default note;
