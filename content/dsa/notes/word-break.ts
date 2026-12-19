import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "word-break",
  pattern: "1D DP over prefixes",
  topics: ["String", "Dynamic Programming", "Hash Table", "Trie", "Memoization"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Bloomberg", "Apple", "Uber", "Walmart", "Oracle"],
  gist: "dp[i] = can the first i characters be split into dictionary words. It is true if some earlier break j is true and s[j..i) is a word.",
  statement: `Can \`s\` be cut into pieces that are **all words from \`wordDict\`**? A word may be used more than once. Return \`true\` or \`false\`.`,
  constraints: ["1 ≤ s.length ≤ 300", "1 ≤ wordDict.length ≤ 1000", "1 ≤ wordDict[i].length ≤ 20", "All words are distinct lowercase strings"],
  examples: [
    { input: 's = "leetcode", wordDict = ["leet", "code"]', output: "true" },
    { input: 's = "applepenapple", wordDict = ["apple", "pen"]', output: "true", explain: '"apple" is reused.' },
    { input: 's = "catsandog", wordDict = ["cats", "dog", "sand", "and", "cat"]', output: "false" },
  ],
  predict: [
    { input: 's = "aaaaaaa", wordDict = ["aaaa", "aaa"]', output: "true", why: '"aaa" + "aaaa". Greedy longest-first takes "aaaa" + "aaa" too, but greedy fails in general.' },
    { input: 's = "cars", wordDict = ["car", "ca", "rs"]', output: "true", why: 'Greedy "car" leaves "s" (dead end); "ca" + "rs" works.' },
    { input: 's = "a", wordDict = ["b"]', output: "false", why: "No word matches." },
  ],
  edgeCases: ["Greedy longest-match dead ends ('cars')", "Reused words", "Many overlapping short words ('aaaa…ab') — exponential without memo", "No word fits"],
  hints: [
    "Try every first word that matches a prefix, then solve the rest. Why does that blow up on 'aaaaaaaaab'?",
    "The only thing that matters about a partial split is where it ended. So the state is an index: can s[i..] (or s[..i]) be split?",
    "dp[0] = true. dp[i] = some j < i with dp[j] true and s.slice(j, i) in a Set. Limit j to i − maxWordLen if you want it faster.",
  ],
  approaches: [
    {
      name: "Plain recursion",
      idea: "From index start, try every end where s[start..end) is a word and recurse on the rest. Without caching, the same suffix is re-tried many times (exponential on 'aaa…ab').",
      complexity: { time: "O(2ⁿ)", space: "O(n)", why: "Every split point may branch; depth n." },
      code: `function wordBreak(s: string, wordDict: string[]): boolean {
  const words = new Set(wordDict);
  const can = (start: number): boolean => {
    if (start === s.length) return true;
    for (let end = start + 1; end <= s.length; end++)
      if (words.has(s.slice(start, end)) && can(end)) return true;
    return false;
  };
  return can(0);
}`,
    },
    {
      name: "Memoization",
      idea: "Cache can(start). Each suffix is solved once.",
      complexity: { time: "O(n³)", space: "O(n)", why: "n states × n end points × O(n) slice/hash." },
      code: `function wordBreak(s: string, wordDict: string[]): boolean {
  const words = new Set(wordDict);
  const memo = new Map<number, boolean>();
  const can = (start: number): boolean => {
    if (start === s.length) return true;
    if (memo.has(start)) return memo.get(start)!;
    let ok = false;
    for (let end = start + 1; end <= s.length && !ok; end++)
      if (words.has(s.slice(start, end)) && can(end)) ok = true;
    memo.set(start, ok);
    return ok;
  };
  return can(0);
}`,
    },
    {
      name: "Tabulation over prefixes",
      idea: "dp[i] is true when s[0..i) can be split. dp[0] = true. For each i, look back only as far as the longest word: if dp[j] and s[j..i) is a word, dp[i] = true.",
      complexity: { time: "O(n · L²)", space: "O(n + dictionary)", why: "n positions × up to L look-backs × O(L) slice, L = longest word (≤ 20)." },
      code: `function wordBreak(s: string, wordDict: string[]): boolean {
  const words = new Set(wordDict);
  let maxLen = 0;
  for (const w of wordDict) maxLen = Math.max(maxLen, w.length);
  const dp = new Array<boolean>(s.length + 1).fill(false);
  dp[0] = true;
  for (let i = 1; i <= s.length; i++) {
    for (let j = i - 1; j >= Math.max(0, i - maxLen); j--) {
      if (dp[j] && words.has(s.slice(j, i))) {
        dp[i] = true;
        break;
      }
    }
  }
  return dp[s.length];
}`,
    },
  ],
  complexityTalk: `The recursion is exponential on inputs like "aaaa…ab" with words ["a", "aa", "aaa", …]: every split is tried and all fail at the end. Memoizing on the start index gives n states and O(n²)–O(n³) total.

Bounding the look-back by the longest word length L turns it into **O(n · L²)** — with n = 300 and L = 20, about 10⁵ character operations. A **Trie** over the dictionary lets you walk forward from each j without slicing, giving O(n · L).

The probe: realising **greedy longest-match fails** and that the state is just "position reached".`,
  interview: {
    script: `"Greedy longest-match fails, e.g. 'cars' with 'car', 'ca', 'rs'. The only thing that matters about a partial split is the index where it ended, so I define dp[i] as whether the first i characters can be split. dp[0] is true. For each i, I look back at break points j: if dp[j] is true and s from j to i is in a hash set of words, dp[i] is true. I only look back as far as the longest word. The answer is dp[n]. That's O(n · L²) with L the longest word, and O(n) extra space."`,
    keywords: [
      { term: "Prefix DP", meaning: "dp[i] = first i chars are splittable." },
      { term: "Break point", meaning: "The index j where the last word starts." },
      { term: "Max word length bound", meaning: "Limits the look-back to L positions." },
      { term: "Trie", meaning: "Walk the dictionary while scanning forward; avoids slices." },
    ],
    bonus: ["Give the greedy counterexample.", "Bound the inner loop by max word length.", "Mention the BFS view: indexes are nodes, words are edges."],
    mistakes: ["Greedy matching", "Not memoizing (TLE on 'aaa…ab')", "Off-by-one with slice(j, i) vs slice(j, i + 1)", "Searching the array instead of a Set (O(dictionary) per lookup)"],
    followUps: [
      { q: "Return all possible sentences (Word Break II)?", a: "Memoized DFS returning a list of sentences for each start index. Output can be exponential, so complexity is output-sensitive." },
      { q: "Minimum number of words?", a: "dp[i] = min(dp[j] + 1) over valid j; Infinity when unreachable." },
      { q: "The dictionary is huge?", a: "Use a Trie so each forward walk stops as soon as no word continues." },
    ],
  },
  starter: `function wordBreak(s: string, wordDict: string[]): boolean {

}`,
  tests: [
    { args: ["leetcode", ["leet", "code"]], expected: true },
    { args: ["applepenapple", ["apple", "pen"]], expected: true, label: "Word reused" },
    { args: ["catsandog", ["cats", "dog", "sand", "and", "cat"]], expected: false },
    { args: ["cars", ["car", "ca", "rs"]], expected: true, label: "Greedy dead end" },
    { args: ["a", ["b"]], expected: false, label: "No match" },
    { args: ["aaaaaaaaaaaaaaaaaaaab", ["a", "aa", "aaa", "aaaa"]], expected: false, label: "Many failing splits" },
  ],
};

export default note;
