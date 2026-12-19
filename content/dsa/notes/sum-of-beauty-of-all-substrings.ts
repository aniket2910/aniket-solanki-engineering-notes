import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "sum-of-beauty-of-all-substrings",
  pattern: "Fix the start, extend the end with a running count",
  topics: ["Hash Table", "String", "Counting"],
  companies: ["Amazon", "Google", "Microsoft"],
  gist: "Every substring must be visited, so the win is not recounting: fix a start, grow the end one character at a time, and update a 26-count array incrementally.",
  statement: `For a piece of text, take the count of its most common letter and subtract the count of its rarest letter (among the letters it has). Call this its **beauty**.

Add up the beauty of every continuous piece of \`s\`.`,
  constraints: ["1 ≤ s.length ≤ 500", "s has only lowercase English letters"],
  examples: [
    { input: 's = "aabcb"', output: "5", explain: 'Substrings with non-zero beauty: "aab", "aabc", "aabcb", "abcb", "bcb" — each beauty 1.' },
    { input: 's = "aabcbaa"', output: "17" },
  ],
  predict: [
    { input: 's = "a"', output: "0", why: "One character: max − min = 1 − 1 = 0." },
    { input: 's = "abc"', output: "0", why: "Every substring has all counts equal to 1." },
    { input: 's = "aab"', output: "1", why: "Only \"aab\" has unequal counts: a×2, b×1." },
  ],
  edgeCases: ["Single character → 0", "All characters distinct → 0", "All characters the same → 0 (max = min)", "Least frequent must ignore letters with count 0"],
  hints: [
    "How many substrings are there? Can the answer avoid looking at each one?",
    "When you extend a substring s[i..j] to s[i..j+1], how much of its letter count changes?",
    "For each start i, reset a 26-count array. For each end j ≥ i, increment `count[s[j]]`, then add (max of counts) − (min of non-zero counts) to the total.",
  ],
  approaches: [
    {
      name: "Count every substring from scratch",
      idea: "Enumerate every substring s[i..j], build its letter counts from nothing, and add max − min. Correct, but each substring is recounted from the start, adding a third nested loop.",
      complexity: { time: "O(n³)", space: "O(1)", why: "n²/2 substrings, each counted in O(n); the 26-count array is constant." },
      code: `function beautySum(s: string): number {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      const count = new Array(26).fill(0);
      for (let k = i; k <= j; k++) count[s.charCodeAt(k) - 97]++;
      let max = 0;
      let min = Infinity;
      for (const c of count) {
        if (c > max) max = c;
        if (c > 0 && c < min) min = c;
      }
      total += max - min;
    }
  }
  return total;
}`,
    },
    {
      name: "Fix the start, extend incrementally",
      idea: "s[i..j+1] has the same counts as s[i..j] plus one letter. So for each start i, keep one count array and add a single character per step, then read max and min over the 26 slots. Recounting disappears.",
      complexity: { time: "O(26 · n²)", space: "O(1)", why: "n²/2 substrings, each costing O(1) to extend and O(26) to scan for max/min." },
      code: `function beautySum(s: string): number {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const count = new Array(26).fill(0);
    for (let j = i; j < s.length; j++) {
      count[s.charCodeAt(j) - 97]++;
      let max = 0;
      let min = Infinity;
      for (const c of count) {
        if (c > max) max = c;
        if (c > 0 && c < min) min = c;
      }
      total += max - min;
    }
  }
  return total;
}`,
    },
  ],
  complexityTalk: `There are n(n+1)/2 substrings and the answer sums over all of them, so O(n²) is the floor for direct enumeration. With n = 500, O(n³) is about 2 × 10⁷ inner steps — borderline but passing — and O(26 · n²) is about 3 × 10⁶.

The interviewer wants to see the **incremental update**: the same "reuse the previous window's state" idea that powers prefix sums and sliding windows. The 26 factor is honest and constant; mention that keeping a frequency-of-frequencies table can make max O(1), but min still needs care when a count leaves a bucket, so the 26-scan is the practical answer.`,
  interview: {
    script: `"I have to sum over all n squared substrings, so the goal is to not recount each one. I fix the start i and keep a 26-count array. As I move the end j to the right, I add just one character to the counts, then scan the 26 slots for the maximum and the minimum non-zero count and add the difference. That's O(1) to extend plus O(26) to read, so O(26 n²) overall, which is fine for n up to 500. Space is O(1). The brute force recounts every substring and is O(n³)."`,
    keywords: [
      { term: "Incremental counting", meaning: "Extend the previous substring's counts by one character." },
      { term: "Non-zero minimum", meaning: "Least frequent ignores letters that don't appear." },
      { term: "O(26 · n²)", meaning: "Constant alphabet factor on the substring count." },
    ],
    bonus: ["Point out why O(n²) is the floor for direct enumeration.", "Mention the frequency-of-frequencies idea and its min-tracking difficulty.", "Note the 26-scan is cheaper than a sort of counts."],
    mistakes: ["Taking min over all 26 slots including zeros (min is always 0)", "Recounting each substring from scratch", "Counting only distinct substrings (every position pair counts)"],
    followUps: [
      { q: "Can max be maintained in O(1)?", a: "Yes — counts only increase as j grows, so `max = Math.max(max, count[c])` after each increment. Min is harder because the minimum can rise." },
      { q: "Number of substrings where all letters have equal frequency?", a: "Same enumeration; a substring qualifies when max === min after each extension." },
      { q: "What if n were 10⁵?", a: "Enumerating substrings is impossible; you'd need a contribution technique per (max, min) pair or a constraint on the alphabet, and the problem would be framed differently." },
    ],
  },
  starter: `function beautySum(s: string): number {

}`,
  tests: [
    { args: ["aabcb"], expected: 5 },
    { args: ["aabcbaa"], expected: 17 },
    { args: ["a"], expected: 0, label: "Single character" },
    { args: ["abc"], expected: 0, label: "All distinct" },
    { args: ["aab"], expected: 1 },
    { args: ["aaaa"], expected: 0, label: "All the same" },
  ],
};

export default note;
