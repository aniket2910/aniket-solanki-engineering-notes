import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "find-words-containing-character",
  pattern: "Filter with a membership check",
  topics: ["Array", "String"],
  companies: ["Amazon", "Google", "Bloomberg"],
  gist: "A warm-up: walk the words, test each one for the character, and collect the indices — in order.",
  statement: `Return the positions (from \`0\`, in increasing order) of all entries in \`words\` that contain the letter \`x\` at least once.`,
  constraints: ["1 ≤ words.length ≤ 50", "1 ≤ words[i].length ≤ 50", "x is a lowercase English letter", "words[i] has only lowercase English letters"],
  examples: [
    { input: 'words = ["leet", "code"], x = "e"', output: "[0, 1]", explain: '"e" appears in both words.' },
    { input: 'words = ["abc", "bcd", "aaaa", "cbc"], x = "a"', output: "[0, 2]" },
    { input: 'words = ["abc", "bcd", "aaaa", "cbc"], x = "z"', output: "[]", explain: "No word contains z." },
  ],
  predict: [
    { input: 'words = ["a"], x = "a"', output: "[0]", why: "The only word is the character itself." },
    { input: 'words = ["xyz", "zz", "y"], x = "z"', output: "[0, 1]", why: "Repeated letters still add the index once." },
    { input: 'words = ["b", "c"], x = "a"', output: "[]", why: "No match gives an empty array, not null." },
  ],
  edgeCases: ["No word contains x → []", "Every word contains x", "A word contains x many times (add the index once)", "Single word"],
  hints: [
    "What does the output hold — the words, or something about their position?",
    "For one word, how do you check whether a character is in it? Stop as soon as you find it.",
    "Loop `i` over the words; if `words[i].includes(x)`, push `i`. Return the list.",
  ],
  approaches: [
    {
      name: "Count every character of every word",
      idea: "For each word, count how many times x appears by checking every character, and record the index if the count is positive. Correct, but it keeps scanning after the first match.",
      complexity: { time: "O(total characters)", space: "O(1) extra", why: "Every character of every word is read exactly once; the output aside, a counter is the only state." },
      code: `function findWordsContaining(words: string[], x: string): number[] {
  const result: number[] = [];
  for (let i = 0; i < words.length; i++) {
    let count = 0;
    for (const ch of words[i]) if (ch === x) count++;
    if (count > 0) result.push(i);
  }
  return result;
}`,
    },
    {
      name: "One pass with an early-exit check",
      idea: "For each index, ask `includes`, which stops at the first match. Push the index when it's found. The loop order keeps the indices sorted for free.",
      complexity: { time: "O(total characters)", space: "O(1) extra", why: "Worst case every character is checked once; a match ends that word's scan early." },
      code: `function findWordsContaining(words: string[], x: string): number[] {
  const result: number[] = [];
  for (let i = 0; i < words.length; i++) {
    if (words[i].includes(x)) result.push(i);
  }
  return result;
}`,
    },
  ],
  complexityTalk: `Both are linear in the total number of characters, which is the lower bound — any word you skip might contain x. The second approach wins only on early exit: a match ends that word's scan. With 50 words of 50 letters this is tiny, so the interviewer mostly wants a clean loop, correct ordering, and an honest statement of the cost of \`includes\` (it's a scan, not O(1)).`,
  interview: {
    script: `"I walk the words with their indices. For each word I check whether it contains x — includes stops at the first match — and if it does I push the index. Because I visit indices in order, the output is already sorted. Total time is linear in the number of characters across all words, since that's the worst case for the includes checks, and the only extra space is the output."`,
    keywords: [
      { term: "Linear in total characters", meaning: "The honest cost: includes scans the word." },
      { term: "Early exit", meaning: "Stop scanning a word once x is found." },
      { term: "Order preserved", meaning: "Visiting indices in order keeps the output sorted." },
    ],
    bonus: ["State the cost of includes rather than calling it O(1).", "Mention `words.flatMap((w, i) => w.includes(x) ? [i] : [])` as a one-liner, and why the loop is clearer.", "For many queries on the same words, precompute a 26-bit mask per word."],
    mistakes: ["Returning the words instead of their indices", "Pushing the index once per occurrence of x", "Claiming includes is O(1)"],
    followUps: [
      { q: "Many queries with different x on the same words?", a: "Precompute a bitmask per word (bit c set if letter c appears). Each query checks `mask & (1 << c)` per word — O(words) per query instead of O(characters)." },
      { q: "Return the indices of words containing all of a set of characters?", a: "Build the query's mask and keep words whose mask satisfies `(wordMask & queryMask) === queryMask`." },
      { q: "Count occurrences instead?", a: "Scan each word fully and sum matches: `[...w].filter(c => c === x).length`." },
    ],
  },
  starter: `function findWordsContaining(words: string[], x: string): number[] {

}`,
  tests: [
    { args: [["leet", "code"], "e"], expected: [0, 1] },
    { args: [["abc", "bcd", "aaaa", "cbc"], "a"], expected: [0, 2] },
    { args: [["abc", "bcd", "aaaa", "cbc"], "z"], expected: [], label: "No match" },
    { args: [["a"], "a"], expected: [0], label: "Single word" },
    { args: [["xyz", "zz", "y"], "z"], expected: [0, 1], label: "Repeated letter" },
  ],
};

export default note;
