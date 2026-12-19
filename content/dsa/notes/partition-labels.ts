import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "partition-labels",
  pattern: "Greedy: extend the part to the last occurrence of every letter seen",
  topics: ["Hash Table", "Two Pointers", "String", "Greedy"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "Apple"],
  gist: "A part can't end before the last occurrence of any letter inside it. Track the furthest last-occurrence; when the index reaches it, cut.",
  statement: `Cut \`s\` into as many pieces as you can, under one rule: **a letter must not show up in two pieces**. The pieces stay in order and use up the whole string. Return how long each piece is.`,
  constraints: ["1 ≤ s.length ≤ 500", "s consists of lowercase English letters"],
  examples: [
    { input: 's = "ababcbacadefegdehijhklij"', output: "[9, 7, 8]", explain: '"ababcbaca", "defegde", "hijhklij". Splitting further would put some letter in two parts.' },
    { input: 's = "eccbbbbdec"', output: "[10]", explain: "e appears at both ends, so the whole string is one part." },
  ],
  predict: [
    { input: 's = "abc"', output: "[1, 1, 1]", why: "Every letter appears once; cut after each." },
    { input: 's = "a"', output: "[1]", why: "One letter, one part." },
    { input: 's = "caedbdedda"', output: "[1, 9]", why: "c appears once; a appears at index 1 and the end, pulling everything else into one part." },
  ],
  edgeCases: ["All distinct letters → all 1s", "First and last letters equal → one part", "Single character", "A letter whose last occurrence extends the current part repeatedly"],
  hints: [
    "If the first part contains 'a', where is the earliest it can end?",
    "As you scan the part, every new letter may push the earliest possible end further right.",
    "Precompute last[ch]. Scan i: end = max(end, last[s[i]]). When i === end, record end − start + 1 and set start = i + 1.",
  ],
  approaches: [
    {
      name: "Check every cut point with letter sets",
      idea: "Scan i from left to right. A cut after i is valid if no letter in the current part appears again after i. Check that by testing each letter of the part against the rest of the string. Correct, but each check rescans the suffix.",
      complexity: { time: "O(n² · 26)", space: "O(26)", why: "For each index, up to 26 distinct letters are searched for in the remaining string (O(n) each)." },
      code: `function partitionLabels(s: string): number[] {
  const sizes: number[] = [];
  let start = 0;
  const seen = new Set<string>();
  for (let i = 0; i < s.length; i++) {
    seen.add(s[i]);
    const rest = s.slice(i + 1);
    let canCut = true;
    for (const ch of seen) {
      if (rest.includes(ch)) {
        canCut = false;
        break;
      }
    }
    if (canCut) {
      sizes.push(i - start + 1);
      start = i + 1;
      seen.clear();
    }
  }
  return sizes;
}`,
    },
    {
      name: "Last occurrence + running end",
      idea: "Record the last index of each letter. Scan the string, keeping `end` = the furthest last-occurrence of any letter in the current part. When i reaches end, every letter in the part has finished, so cut there. Cutting as early as possible gives the most parts.",
      complexity: { time: "O(n)", space: "O(1)", why: "Two passes over the string; the last-index table has 26 entries." },
      code: `function partitionLabels(s: string): number[] {
  const last = new Map<string, number>();
  for (let i = 0; i < s.length; i++) last.set(s[i], i);
  const sizes: number[] = [];
  let start = 0;
  let end = 0;
  for (let i = 0; i < s.length; i++) {
    end = Math.max(end, last.get(s[i])!);
    if (i === end) {
      sizes.push(end - start + 1);
      start = i + 1;
    }
  }
  return sizes;
}`,
    },
  ],
  complexityTalk: `The optimal is O(n) time with a 26-entry table, so O(1) extra space. The brute force rescans the suffix at every candidate cut.

This is **Merge Intervals in disguise**: each letter defines an interval [first occurrence, last occurrence], and the parts are the merged intervals. The greedy "cut as soon as i reaches end" is the sweep over those intervals without building them. Saying that connection out loud is a strong signal.

Why it's optimal: a cut at i is valid exactly when every letter seen so far has its last occurrence ≤ i. The earliest such i is the earliest valid cut, and cutting early never makes a later cut invalid — so taking every earliest cut maximises the count.`,
  interview: {
    script: `"A part can't end before the last occurrence of any letter inside it. So I first record the last index of every letter. Then I scan, keeping end as the furthest last-occurrence of the letters I've seen in the current part. When my index reaches end, every letter in this part has finished, so I cut: record end minus start plus 1 and start a new part. Cutting at the earliest valid point gives the most parts. Two passes, O(n) time, and the table is 26 entries, so O(1) space. It's the same as merging the intervals from each letter's first to last occurrence."`,
    keywords: [
      { term: "Last occurrence table", meaning: "last[ch] = final index of ch." },
      { term: "Running end", meaning: "max of last[ch] over the current part." },
      { term: "Earliest valid cut", meaning: "Greedy choice that maximises the number of parts." },
      { term: "Implicit interval merge", meaning: "Each letter is an interval [first, last]." },
    ],
    bonus: ["Connect it to Merge Intervals.", "Prove the greedy: cutting earlier never blocks later cuts.", "Use a 26-length array for speed instead of a Map."],
    mistakes: ["Returning the parts instead of their sizes", "Resetting end on each part instead of keeping max", "Off-by-one: size is end − start + 1"],
    followUps: [
      { q: "Return the parts themselves?", a: "Slice s.slice(start, end + 1) at each cut." },
      { q: "Minimise the number of parts instead?", a: "Trivially one part (the whole string). The interesting version is maximise, as here." },
    ],
  },
  starter: `function partitionLabels(s: string): number[] {

}`,
  tests: [
    { args: ["ababcbacadefegdehijhklij"], expected: [9, 7, 8] },
    { args: ["eccbbbbdec"], expected: [10], label: "One part" },
    { args: ["a"], expected: [1], label: "Single character" },
    { args: ["abc"], expected: [1, 1, 1], label: "All distinct" },
    { args: ["caedbdedda"], expected: [1, 9] },
  ],
};

export default note;
