import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "longest-palindromic-substring",
  pattern: "Interval DP / expand around centre",
  topics: ["String", "Dynamic Programming", "Two Pointers"],
  companies: ["Amazon", "Microsoft", "Google", "Meta", "Adobe", "Apple", "Bloomberg", "Oracle", "Walmart"],
  gist: "A palindrome is a mirror around a centre. Try all 2n − 1 centres, expand while the ends match, and keep the widest window.",
  statement: `Find the longest continuous piece of \`s\` that reads the same in both directions. If there is a tie, any of the longest pieces is fine.`,
  constraints: ["1 ≤ s.length ≤ 1000", "s consists of digits and English letters"],
  examples: [
    { input: 's = "babad"', output: '"bab"', explain: '"aba" is also accepted.' },
    { input: 's = "cbbd"', output: '"bb"' },
  ],
  predict: [
    { input: 's = "a"', output: '"a"', why: "A single character is its own palindrome." },
    { input: 's = "ac"', output: '"a" (or "c")', why: "No two-letter palindrome; any single letter is longest." },
    { input: 's = "forgeeksskeegfor"', output: '"geeksskeeg"', why: "An even-length palindrome centred on the gap between the two s's." },
  ],
  edgeCases: ["Single character", "No palindrome longer than 1", "Even-length answer", "Whole string is a palindrome"],
  hints: [
    "Checking every substring is O(n³). A palindrome reads the same from its middle outward. Where are its middles?",
    "There are 2n − 1 possible centres: each letter (odd length) and each gap between two letters (even length).",
    "For each centre, move l left and r right while s[l] === s[r]. The window [l + 1, r − 1] is the palindrome there; keep the longest start and length.",
  ],
  approaches: [
    {
      name: "Check every substring",
      idea: "For each (i, j), test whether s[i..j] is a palindrome and keep the longest. Simple, cubic.",
      complexity: { time: "O(n³)", space: "O(1)", why: "n² substrings × O(n) check." },
      code: `function longestPalindrome(s: string): string {
  const isPal = (l: number, r: number) => {
    while (l < r) if (s[l++] !== s[r--]) return false;
    return true;
  };
  let start = 0;
  let len = 1;
  for (let i = 0; i < s.length; i++)
    for (let j = i + len; j < s.length; j++)
      if (isPal(i, j)) {
        start = i;
        len = j - i + 1;
      }
  return s.slice(start, start + len);
}`,
    },
    {
      name: "Interval DP table",
      idea: "dp[i][j] = s[i] === s[j] && (j − i < 2 || dp[i + 1][j − 1]). Fill i from the end so the inner range is ready, and record the widest true cell.",
      complexity: { time: "O(n²)", space: "O(n²)", why: "n² cells, O(1) work each." },
      code: `function longestPalindrome(s: string): string {
  const n = s.length;
  const dp: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  let start = 0;
  let len = 1;
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i; j < n; j++) {
      if (s[i] === s[j] && (j - i < 2 || dp[i + 1][j - 1])) {
        dp[i][j] = true;
        if (j - i + 1 > len) {
          start = i;
          len = j - i + 1;
        }
      }
    }
  }
  return s.slice(start, start + len);
}`,
    },
    {
      name: "Expand around centre",
      idea: "From each of the 2n − 1 centres, expand while the ends match. The expansion stops one step past the palindrome, so its length is r − l − 1. Keep the best. Same recurrence as the table, O(1) space.",
      complexity: { time: "O(n²)", space: "O(1)", why: "2n − 1 centres, each expands up to n/2 steps." },
      code: `function longestPalindrome(s: string): string {
  let start = 0;
  let len = 0;
  const expand = (l: number, r: number) => {
    while (l >= 0 && r < s.length && s[l] === s[r]) {
      l--;
      r++;
    }
    if (r - l - 1 > len) {
      start = l + 1;
      len = r - l - 1;
    }
  };
  for (let c = 0; c < s.length; c++) {
    expand(c, c);
    expand(c, c + 1);
  }
  return s.slice(start, start + len);
}`,
    },
  ],
  complexityTalk: `n ≤ 1000, so O(n²) ≈ 10⁶ steps is comfortable and O(n³) is borderline. The DP table and centre expansion are both O(n²); expansion wins on space (O(1) vs a million booleans).

The probe: can you see the **interval recurrence** (a range depends on its inner range), and can you avoid the table? Mention **Manacher's algorithm** for O(n) — it reuses mirror information from a palindrome already found — but it is almost never required on a whiteboard.`,
  interview: {
    script: `"Every palindrome mirrors around a centre, and there are 2n − 1 centres: each character for odd lengths and each gap for even lengths. For each centre I expand outward while the two ends match; when it stops, the palindrome is the window just inside. I keep the start and length of the longest one and slice at the end. That's O(n²) time, O(1) space. The equivalent DP is dp[i][j] true when the ends match and dp[i + 1][j − 1] is true, but it needs an n² table. Manacher's gets O(n) if needed."`,
    keywords: [
      { term: "2n − 1 centres", meaning: "n letters plus n − 1 gaps." },
      { term: "Interval DP", meaning: "dp[i][j] from dp[i + 1][j − 1]." },
      { term: "r − l − 1", meaning: "Length after expansion overshoots by one on each side." },
      { term: "Manacher's", meaning: "Linear-time palindromes using mirror radii." },
    ],
    bonus: ["Store start/length, slice once at the end (no string building in the loop).", "Explain why both odd and even centres are needed with 'abba'.", "Name Manacher's."],
    mistakes: ["Only odd centres (misses 'bb')", "Off-by-one when converting the stopped l, r back to the window", "Slicing a new string on every improvement inside the loop (extra O(n) each)"],
    followUps: [
      { q: "Longest palindromic subsequence (not contiguous)?", a: "Different DP: lps[i][j] = s[i] === s[j] ? lps[i + 1][j − 1] + 2 : max(lps[i + 1][j], lps[i][j − 1]). Equivalently LCS(s, reverse(s))." },
      { q: "Count all palindromic substrings?", a: "Same expansion, add 1 per successful step (Palindromic Substrings)." },
    ],
  },
  starter: `function longestPalindrome(s: string): string {

}`,
};

export default note;
