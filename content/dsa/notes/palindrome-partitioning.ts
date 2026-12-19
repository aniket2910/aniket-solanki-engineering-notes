import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "palindrome-partitioning",
  pattern: "Backtracking over cut positions, with a palindrome table",
  topics: ["String", "Dynamic Programming", "Backtracking"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Bloomberg", "Apple", "Uber"],
  gist: "Choose where the next piece ends; only continue if that piece is a palindrome. A DP table makes each palindrome check O(1).",
  statement: `Cut \`s\` into pieces so that **each piece is a palindrome**. Return every possible way to cut it.`,
  constraints: ["1 ≤ s.length ≤ 16", "s contains only lowercase English letters"],
  examples: [
    { input: 's = "aab"', output: '[["a","a","b"],["aa","b"]]', explain: '"aab" itself is not a palindrome, and "ab" isn\'t either.' },
    { input: 's = "a"', output: '[["a"]]' },
  ],
  predict: [
    { input: 's = "aba"', output: '[["a","b","a"],["aba"]]', why: '"ab" and "ba" aren\'t palindromes, so those cuts die immediately.' },
    { input: 's = "aaa"', output: '[["a","a","a"],["a","aa"],["aa","a"],["aaa"]]', why: "Every substring is a palindrome, so every one of the 2² cut patterns works." },
    { input: 's = "ab"', output: '[["a","b"]]', why: "Single characters are always palindromes, so splitting into letters always works." },
  ],
  edgeCases: ["Single character", "All characters equal → 2ⁿ⁻¹ partitions", "No palindrome longer than 1 → exactly one partition", "Order of pieces must follow the string"],
  hints: [
    "A partition is a sequence of cuts. Choose the first piece, then partition the rest.",
    "From index start, try every end ≥ start. Only recurse if s[start..end] is a palindrome; when start reaches the end, record the pieces.",
    "Precompute `isPal[i][j]` = s[i] === s[j] && (j − i < 2 || isPal[i + 1][j − 1]), filling i from right to left. Then each check during backtracking is O(1).",
  ],
  approaches: [
    {
      name: "Backtracking with two-pointer checks",
      idea: "From index start, try each end. Check s[start..end] with two pointers moving inward; if it's a palindrome, push the piece, recurse from end + 1, pop. When start reaches the end of the string, record a copy of the pieces. The same substrings get re-checked across branches.",
      complexity: { time: "O(n · 2ⁿ)", space: "O(n) extra", why: "Up to 2ⁿ⁻¹ partitions (all-equal string); each piece check is O(n), and recording copies O(n)." },
      code: `function partition(s: string): string[][] {
  const result: string[][] = [];
  const path: string[] = [];
  const isPal = (lo: number, hi: number): boolean => {
    while (lo < hi) if (s[lo++] !== s[hi--]) return false;
    return true;
  };
  function backtrack(start: number): void {
    if (start === s.length) {
      result.push([...path]);
      return;
    }
    for (let end = start; end < s.length; end++) {
      if (!isPal(start, end)) continue;
      path.push(s.slice(start, end + 1));
      backtrack(end + 1);
      path.pop();
    }
  }
  backtrack(0);
  return result;
}`,
    },
    {
      name: "Backtracking with a precomputed palindrome table",
      idea: "First fill isPal[i][j] for every substring in O(n²): s[i..j] is a palindrome when its ends match and the inside is a palindrome (or has length < 2). Fill i from the end so isPal[i + 1][j − 1] is ready. Then run the same backtracking, but each palindrome check is a table lookup.",
      complexity: { time: "O(n · 2ⁿ)", space: "O(n²)", why: "The table costs O(n²) once. The output can still hold 2ⁿ⁻¹ partitions of up to n pieces, so the bound is set by the output." },
      code: `function partition(s: string): string[][] {
  const n = s.length;
  const isPal: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i; j < n; j++) {
      isPal[i][j] = s[i] === s[j] && (j - i < 2 || isPal[i + 1][j - 1]);
    }
  }
  const result: string[][] = [];
  const path: string[] = [];
  function backtrack(start: number): void {
    if (start === n) {
      result.push([...path]);
      return;
    }
    for (let end = start; end < n; end++) {
      if (!isPal[start][end]) continue;
      path.push(s.slice(start, end + 1));
      backtrack(end + 1);
      path.pop();
    }
  }
  backtrack(0);
  return result;
}`,
    },
  ],
  complexityTalk: `A string of n characters has n − 1 gaps, each cut or not: 2ⁿ⁻¹ possible partitions. For "aaaa…" every one of them is valid, so the output itself is O(n · 2ⁿ) and that's the bound for any approach.

The DP table doesn't change the worst case; it removes **repeated** palindrome checks. Without it, the same substring (e.g. s[3..7]) is re-checked in every branch that reaches index 3. Interviewers like this problem precisely because it combines **backtracking for enumeration** with **DP for a repeated subquestion** — say both words.`,
  interview: {
    script: `"I'll backtrack over where each piece ends. From a start index I try every end; if s[start..end] is a palindrome, I push it, recurse from end plus 1, and pop it. When start reaches the end of the string, the pieces form a valid partition and I record a copy. To avoid re-checking the same substrings in many branches, I precompute a table isPal[i][j] in O(n²): it's true if s[i] equals s[j] and the inside is a palindrome or shorter than two characters, filling i from right to left. Then each check is O(1). In the worst case, like all 'a's, every one of the 2 to the n minus 1 partitions is valid, so time is O(n times 2 to the n) and the table is O(n²) space."`,
    keywords: [
      { term: "Cut positions", meaning: "n − 1 gaps, each cut or not: 2ⁿ⁻¹ partitions." },
      { term: "Palindrome DP table", meaning: "isPal[i][j] from isPal[i + 1][j − 1]: O(n²) once, O(1) per check." },
      { term: "Prune on invalid piece", meaning: "Only recurse when the current piece is a palindrome." },
    ],
    bonus: ["Explain the fill order of the table (i descending).", "Mention expand-around-centre as another O(n²) way to fill it.", "Mention the follow-up: minimum cuts (Palindrome Partitioning II) is pure DP, O(n²)."],
    mistakes: ["Filling the table with i ascending (reads cells not computed yet)", "slice(start, end) instead of slice(start, end + 1)", "Recording before start reaches the end", "Pushing path instead of a copy"],
    followUps: [
      { q: "Minimum number of cuts?", a: "Palindrome Partitioning II: cuts[j] = min over i with isPal[i][j] of cuts[i − 1] + 1 (0 when isPal[0][j]). O(n²) time." },
      { q: "Just count the partitions?", a: "ways[i] = sum of ways[j + 1] for each j with isPal[i][j], ways[n] = 1. O(n²)." },
    ],
  },
  starter: `function partition(s: string): string[][] {

}`,
  tests: [
    { args: ["aab"], expected: [["a", "a", "b"], ["aa", "b"]] },
    { args: ["a"], expected: [["a"]], label: "Single character" },
    { args: ["aba"], expected: [["a", "b", "a"], ["aba"]] },
    { args: ["aaa"], expected: [["a", "a", "a"], ["a", "aa"], ["aa", "a"], ["aaa"]], label: "All equal" },
    { args: ["ab"], expected: [["a", "b"]], label: "No long palindromes" },
  ],
};

export default note;
