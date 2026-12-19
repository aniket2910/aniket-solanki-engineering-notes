import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "palindromic-substrings",
  pattern: "Interval DP / expand around centre",
  topics: ["String", "Dynamic Programming", "Two Pointers"],
  companies: ["Meta", "Amazon", "Google", "Microsoft", "LinkedIn", "Bloomberg", "Adobe"],
  gist: "s[i..j] is a palindrome when its ends match and s[i + 1..j − 1] is one. Count every true cell — or expand outward from all 2n − 1 centres with no table at all.",
  statement: `How many continuous pieces of \`s\` read the same in both directions? Pieces at different positions count separately, even when they look alike.`,
  constraints: ["1 ≤ s.length ≤ 1000", "s consists of lowercase English letters"],
  examples: [
    { input: 's = "abc"', output: "3", explain: '"a", "b", "c".' },
    { input: 's = "aaa"', output: "6", explain: '"a" ×3, "aa" ×2, "aaa" ×1.' },
  ],
  predict: [
    { input: 's = "a"', output: "1", why: "Every single character is a palindrome." },
    { input: 's = "abba"', output: "6", why: '4 singles + "bb" + "abba". The even-length centre between the two b\'s is what finds them.' },
    { input: 's = "aba"', output: "4", why: '3 singles + "aba".' },
  ],
  edgeCases: ["Single character → 1", "All the same letter → n(n + 1)/2", "Even-length palindromes (centre between two letters)", "No repeated letters → n"],
  hints: [
    "Checking every substring separately costs O(n) each. What does knowing that s[i + 1..j − 1] is a palindrome tell you about s[i..j]?",
    "isPal[i][j] = s[i] === s[j] && (j − i < 2 || isPal[i + 1][j − 1]). Fill it so the inner range is always ready first (by length, or i from the end).",
    "Without a table: every palindrome has a centre — a letter (odd length) or a gap between letters (even). From each of the 2n − 1 centres, expand while the ends match and count each step.",
  ],
  approaches: [
    {
      name: "Check every substring",
      idea: "For every pair (i, j), test s[i..j] with two pointers. O(n²) substrings × O(n) check.",
      complexity: { time: "O(n³)", space: "O(1)", why: "n²/2 substrings, each checked in up to n/2 steps." },
      code: `function countSubstrings(s: string): number {
  const isPal = (l: number, r: number) => {
    while (l < r) if (s[l++] !== s[r--]) return false;
    return true;
  };
  let count = 0;
  for (let i = 0; i < s.length; i++)
    for (let j = i; j < s.length; j++) if (isPal(i, j)) count++;
  return count;
}`,
    },
    {
      name: "Interval DP table",
      idea: "dp[i][j] is true when s[i..j] is a palindrome. A range depends on the range one smaller on each side, so fill i from the end and j from i forward. Count every true cell.",
      complexity: { time: "O(n²)", space: "O(n²)", why: "n² cells, O(1) each; full boolean table." },
      code: `function countSubstrings(s: string): number {
  const n = s.length;
  const dp: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  let count = 0;
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i; j < n; j++) {
      if (s[i] === s[j] && (j - i < 2 || dp[i + 1][j - 1])) {
        dp[i][j] = true;
        count++;
      }
    }
  }
  return count;
}`,
    },
    {
      name: "Expand around centre",
      idea: "Every palindrome mirrors around a centre. There are 2n − 1 centres: n letters and n − 1 gaps. From each one, step outward while both ends match, counting one palindrome per step. Same O(n²) time, no table.",
      complexity: { time: "O(n²)", space: "O(1)", why: "2n − 1 centres, each expands at most n/2 steps; a few indexes of state." },
      code: `function countSubstrings(s: string): number {
  let count = 0;
  const expand = (l: number, r: number) => {
    while (l >= 0 && r < s.length && s[l] === s[r]) {
      count++;
      l--;
      r++;
    }
  };
  for (let c = 0; c < s.length; c++) {
    expand(c, c); // odd length, centre is a letter
    expand(c, c + 1); // even length, centre is a gap
  }
  return count;
}`,
    },
  ],
  complexityTalk: `n ≤ 1000: O(n³) is up to ~1.7 × 10⁸ character comparisons — borderline. Both O(n²) solutions do ~10⁶ steps.

The **interval DP** is the teaching version: state is a range [i, j], and it depends on the strictly smaller range [i + 1, j − 1], so the fill order must guarantee inner ranges come first. **Expand around centre** is the same recurrence read from the inside out, and it drops the O(n²) table to O(1).

Manacher's algorithm counts in O(n), but it is rarely expected; naming it is enough.`,
  interview: {
    script: `"Checking every substring is O(n³). The key observation is that s[i..j] is a palindrome exactly when s[i] equals s[j] and the inside, s[i + 1..j − 1], is a palindrome. That's an interval DP and gives O(n²) with an n² table. I can drop the table: every palindrome has a centre, either a letter or the gap between two letters, so 2n − 1 centres. From each I expand outward while the ends match, counting one palindrome per successful step. O(n²) time, O(1) space. Manacher's would make it linear, but that's rarely needed."`,
    keywords: [
      { term: "Interval DP", meaning: "State is a range [i, j]; depends on a smaller range." },
      { term: "Expand around centre", meaning: "Grow outward from each of 2n − 1 centres." },
      { term: "Odd / even centres", meaning: "A letter, or the gap between two letters." },
      { term: "Manacher's algorithm", meaning: "O(n) palindrome radii; mention, don't code." },
    ],
    bonus: ["Explain the fill order (i descending) for the DP table.", "Count 2n − 1 centres explicitly.", "Name Manacher's as the O(n) bound."],
    mistakes: ["Forgetting even-length centres", "Filling dp in plain i-ascending order (inner cell not ready)", "Counting distinct palindromes instead of positions"],
    followUps: [
      { q: "Return the longest palindromic substring?", a: "Same expansion; track the widest (l, r) instead of counting. That is Longest Palindromic Substring." },
      { q: "Count distinct palindromic substrings?", a: "Add each found substring to a Set (O(n³) memory risk), or use a palindromic tree (eertree) for O(n)." },
      { q: "Minimum cuts to split s into palindromes?", a: "Palindrome Partitioning II: precompute isPal, then cuts[j] = min(cuts[i − 1] + 1) over palindromic s[i..j]. O(n²)." },
    ],
  },
  starter: `function countSubstrings(s: string): number {

}`,
  tests: [
    { args: ["abc"], expected: 3 },
    { args: ["aaa"], expected: 6 },
    { args: ["a"], expected: 1, label: "Single character" },
    { args: ["abba"], expected: 6, label: "Even-length palindrome" },
    { args: ["aba"], expected: 4 },
    { args: ["racecar"], expected: 10 },
  ],
};

export default note;
