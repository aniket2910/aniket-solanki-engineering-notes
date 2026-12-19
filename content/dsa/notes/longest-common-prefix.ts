import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "longest-common-prefix",
  pattern: "Vertical scan (column by column)",
  topics: ["String", "Trie"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Apple", "Adobe", "Bloomberg"],
  gist: "Compare the strings one column at a time and stop at the first column where any string ends or disagrees.",
  statement: `Find the longest piece of text that **every** string in \`strs\` starts with. If they share no beginning, return \`""\`.`,
  constraints: ["1 ≤ strs.length ≤ 200", "0 ≤ strs[i].length ≤ 200", "strs[i] has only lowercase English letters"],
  examples: [
    { input: 'strs = ["flower", "flow", "flight"]', output: '"fl"' },
    { input: 'strs = ["dog", "racecar", "car"]', output: '""', explain: "The first letters already differ." },
  ],
  predict: [
    { input: 'strs = ["alone"]', output: '"alone"', why: "One string is its own common prefix." },
    { input: 'strs = ["ab", ""]', output: '""', why: "An empty string caps the prefix at length 0." },
    { input: 'strs = ["interview", "internet", "interval"]', output: '"inter"', why: "Column 5 has v, n, v — a mismatch." },
  ],
  edgeCases: ["Single string", "An empty string in the list → \"\"", "One string is a prefix of another (\"ab\", \"abc\")", "All strings identical", "No common first letter"],
  hints: [
    "The prefix can't be longer than which string?",
    "Instead of comparing whole strings, compare one character position at a time across all strings. When do you stop?",
    "For column `i` from 0, take `strs[0][i]`. If any string has `i ≥ length` or a different character there, return `strs[0].slice(0, i)`. If the loop finishes, return `strs[0]`.",
  ],
  approaches: [
    {
      name: "Horizontal shrinking",
      idea: "Start with the first string as the prefix. For each next string, chop characters off the end of the prefix until the string starts with it. Correct, but it can do much more work than needed when the first string is long and the prefix is short.",
      complexity: { time: "O(S)", space: "O(1) extra", why: "S is the total number of characters; each startsWith check and chop is bounded by that total, though it can repeat work on long strings." },
      code: `function longestCommonPrefix(strs: string[]): string {
  let prefix = strs[0];
  for (let k = 1; k < strs.length; k++) {
    while (!strs[k].startsWith(prefix)) prefix = prefix.slice(0, -1);
    if (prefix === "") return "";
  }
  return prefix;
}`,
    },
    {
      name: "Vertical scan",
      idea: "Check column 0 of every string, then column 1, and so on. The first column where some string ends or has a different character ends the prefix. It stops after reading exactly the shared prefix plus one column, so it never wastes work on long tails.",
      complexity: { time: "O(n · m)", space: "O(1) extra", why: "n strings, m = length of the answer + 1 columns read; at most the total characters S." },
      code: `function longestCommonPrefix(strs: string[]): string {
  const first = strs[0];
  for (let i = 0; i < first.length; i++) {
    const ch = first[i];
    for (let k = 1; k < strs.length; k++) {
      if (i >= strs[k].length || strs[k][i] !== ch) return first.slice(0, i);
    }
  }
  return first;
}`,
    },
  ],
  complexityTalk: `Every approach is O(S) in the worst case (all strings equal), because you must confirm each character. The vertical scan's edge is that it reads **only the answer's columns plus one** — if the prefix is "a" and the strings are 200 characters long, it stops after two columns, while horizontal shrinking may chop a 200-character prefix one character at a time.

Mention the alternatives briefly: sort the list and compare only the first and last strings (O(S log n) for the sort), divide and conquer, or a trie when there are many queries against the same set.`,
  interview: {
    script: `"The prefix can't be longer than any string, so I scan column by column using the first string as reference. For column i, I check every other string: if it's too short or has a different character there, the answer is the first string up to i. If I get through every column of the first string, the whole first string is the prefix. This stops as soon as the prefix ends, so it's O(n times the prefix length) and at worst O(total characters), with O(1) extra space."`,
    keywords: [
      { term: "Vertical scan", meaning: "Column by column across all strings." },
      { term: "Early termination", meaning: "Stop at the first mismatch or short string." },
      { term: "Sort trick", meaning: "After sorting, only the first and last strings matter." },
      { term: "Trie", meaning: "For repeated prefix queries over the same set." },
    ],
    bonus: ["Mention the sorting trick and its O(S log n) cost.", "Say a trie fits when the list is queried repeatedly.", "Point out that the shortest string bounds the answer."],
    mistakes: ["Reading past the end of a shorter string", "Returning the prefix of the shortest string without checking characters", "Forgetting the single-string case"],
    followUps: [
      { q: "Many queries asking for the LCP of the set plus a new word?", a: "Build a trie of the set; the LCP is the path while each node has a single child and isn't the end of a word. Each query walks the new word once." },
      { q: "Longest common suffix?", a: "Run the same vertical scan from the end of each string, or reverse every string and reuse the prefix code." },
      { q: "Why does the sort trick work?", a: "Lexicographic sorting puts the most different strings at the two ends; any prefix they share is shared by everything between them." },
    ],
  },
  starter: `function longestCommonPrefix(strs: string[]): string {

}`,
  tests: [
    { args: [["flower", "flow", "flight"]], expected: "fl" },
    { args: [["dog", "racecar", "car"]], expected: "", label: "No common prefix" },
    { args: [["alone"]], expected: "alone", label: "Single string" },
    { args: [["ab", ""]], expected: "", label: "Empty string in list" },
    { args: [["interview", "internet", "interval"]], expected: "inter" },
    { args: [["abc", "ab"]], expected: "ab", label: "One is a prefix of another" },
  ],
};

export default note;
