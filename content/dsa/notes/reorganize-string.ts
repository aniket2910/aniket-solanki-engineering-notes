import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "reorganize-string",
  pattern: "Greedy on counts (fill even slots first)",
  topics: ["Hash Table", "String", "Greedy", "Sorting", "Heap (Priority Queue)", "Counting"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Bloomberg", "Uber", "Tesla"],
  gist: "It's possible iff the most frequent letter fits in every other slot: count ≤ ⌈n/2⌉. Then place that letter at even indices and fill the rest anywhere left — no heap needed.",
  statement: `Shuffle the letters of \`s\` so that **equal letters are never side by side**. Return any arrangement that works, or \`""\` if none can.`,
  constraints: ["1 ≤ s.length ≤ 500", "s has only lowercase English letters"],
  examples: [
    { input: 's = "aab"', output: '"aba"' },
    { input: 's = "aaab"', output: '""', explain: "Three a's need at least two separators; there's only one b." },
  ],
  predict: [
    { input: 's = "a"', output: '"a"', why: "A single character has no neighbours." },
    { input: 's = "aa"', output: '""', why: "Two identical letters can't avoid touching." },
    { input: 's = "aabbcc"', output: '"abcabc" (or any valid order)', why: "Max count 2 ≤ ⌈6/2⌉ = 3, so it's possible." },
  ],
  edgeCases: ["Impossible case → \"\"", "Single character", "Odd length where the max count is exactly ⌈n/2⌉ (it must take index 0)", "Many letters with equal counts"],
  hints: [
    "When is it impossible? Think about the most frequent letter and how many gaps the others can fill.",
    "If the most frequent letter fits, where should it go so its copies never touch?",
    "Count letters. If max > ⌈n/2⌉ return \"\". Place the max letter at indices 0, 2, 4…; then place every other letter continuing at even indices, wrapping to 1, 3, 5… when the evens run out.",
  ],
  approaches: [
    {
      name: "Greedy: most frequent letter that isn't the last one",
      idea: "Build the answer one character at a time: each step, pick the letter with the highest remaining count that differs from the last placed letter. This is the max-heap solution; with 26 letters a linear scan stands in for the heap. If no letter can be placed, it's impossible.",
      complexity: { time: "O(26 · n)", space: "O(1) extra", why: "n steps, each scanning 26 counts (O(n log 26) with a real heap)." },
      code: `function reorganizeString(s: string): string {
  const count = new Array(26).fill(0);
  for (const ch of s) count[ch.charCodeAt(0) - 97]++;
  const out: string[] = [];
  let last = -1;
  for (let step = 0; step < s.length; step++) {
    let pick = -1;
    for (let c = 0; c < 26; c++) {
      if (c !== last && count[c] > 0 && (pick === -1 || count[c] > count[pick])) pick = c;
    }
    if (pick === -1) return "";
    out.push(String.fromCharCode(97 + pick));
    count[pick]--;
    last = pick;
  }
  return out.join("");
}`,
    },
    {
      name: "Even slots first",
      idea: "If the top letter's count exceeds ⌈n/2⌉, it can't be separated. Otherwise put it at indices 0, 2, 4, …; then pour the remaining letters into the next free even index, wrapping to the odd indices once the evens are used. Copies of any letter land two apart, so none touch.",
      complexity: { time: "O(n)", space: "O(n)", why: "One counting pass and one placing pass; the result array is n (counts are O(26))." },
      code: `function reorganizeString(s: string): string {
  const n = s.length;
  const count = new Array(26).fill(0);
  for (const ch of s) count[ch.charCodeAt(0) - 97]++;
  let top = 0;
  for (let c = 1; c < 26; c++) if (count[c] > count[top]) top = c;
  if (count[top] > Math.ceil(n / 2)) return "";
  const out: string[] = new Array(n);
  let idx = 0;
  const place = (c: number) => {
    while (count[c] > 0) {
      if (idx >= n) idx = 1;
      out[idx] = String.fromCharCode(97 + c);
      idx += 2;
      count[c]--;
    }
  };
  place(top);
  for (let c = 0; c < 26; c++) place(c);
  return out.join("");
}`,
    },
  ],
  complexityTalk: `The common interview answer is a **max-heap**: always place the most frequent remaining letter that isn't the previous one, O(n log k). It's worth knowing because it generalises (Task Scheduler, rearrange with distance k). But with a 26-letter alphabet and the feasibility condition max ≤ ⌈n/2⌉, the even-slot placement is O(n) and needs no heap.

Why it works: the top letter fills evens from index 0, so it never wraps. Every other letter fills consecutive even then odd slots stepping by 2; a letter that wraps from the last even to index 1 still can't touch itself, because its count is at most the top count and wrapping only happens after the top letter has taken the early evens.`,
  interview: {
    script: `"First, feasibility: if the most frequent letter appears more than ceiling of n over 2 times, its copies must touch, so I return the empty string. Otherwise I count letters and place the most frequent one at indices 0, 2, 4 and so on. Then I place every other letter continuing at the next even index, wrapping to 1, 3, 5 when the evens run out. Copies of the same letter always land two apart, so no two neighbours match. That's O(n) time. The heap approach — always place the most frequent letter that isn't the last one — is O(n log 26) and generalises to distance-k problems."`,
    keywords: [
      { term: "Feasibility bound", meaning: "max count ≤ ⌈n/2⌉." },
      { term: "Even-index placement", meaning: "Most frequent letter at 0, 2, 4, …" },
      { term: "Max-heap greedy", meaning: "Place the most frequent letter that isn't the previous one." },
      { term: "Pigeonhole", meaning: "Why a too-frequent letter must touch itself." },
    ],
    bonus: ["State the feasibility bound before writing code.", "Give both the heap and the even-slot solutions and when each fits.", "Mention Task Scheduler and Rearrange String k Distance Apart."],
    mistakes: ["Using n / 2 instead of ⌈n/2⌉ for odd lengths", "Not placing the most frequent letter first (it may wrap and touch itself)", "Heap version: pushing the previous letter back before the next pick"],
    followUps: [
      { q: "Same letters must be at least k apart?", a: "Max-heap plus a cooldown queue: a used letter waits k − 1 placements before going back into the heap. O(n log 26)." },
      { q: "Task Scheduler (minimum time with idle slots)?", a: "Answer = max(n, (maxCount − 1) · (k + 1) + numberOfLettersWithMaxCount)." },
      { q: "Prove the even-slot method never puts equal letters together.", a: "Each letter's copies are written to consecutive slots in the sequence 0,2,4,…,1,3,5,…, which are two apart except at the wrap. Only the top letter could be long enough to wrap onto its own neighbour, and it's placed first so it never wraps." },
    ],
  },
  starter: `function reorganizeString(s: string): string {

}`,
  tests: [
    { args: ["aab"], expected: "aba" },
    { args: ["aaab"], expected: "", label: "Impossible" },
    { args: ["a"], expected: "a", label: "Single character" },
    { args: ["aa"], expected: "", label: "Two of the same" },
    { args: ["vvvlo"], expected: "vlvov", label: "Max count exactly ⌈n/2⌉" },
    { args: ["aabbcc"], expected: "abcabc" },
  ],
};

export default note;
