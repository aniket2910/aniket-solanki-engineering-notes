import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "length-of-last-word",
  pattern: "Scan from the right",
  topics: ["String"],
  companies: ["Amazon", "Google", "Microsoft", "Apple", "Bloomberg", "Adobe"],
  gist: "The answer lives at the end of the string. Skip trailing spaces, then count letters until the next space — no split, no extra memory.",
  statement: `Given a string \`s\` of words and spaces, return the **length of the last word** in the string.

A **word** is a maximal run of non-space characters.`,
  constraints: ["1 ≤ s.length ≤ 10⁴", "s has only English letters and spaces ' '", "There is at least one word in s"],
  examples: [
    { input: 's = "Hello World"', output: "5", explain: 'The last word is "World".' },
    { input: 's = "   fly me   to   the moon  "', output: "4", explain: 'Trailing spaces are ignored; the last word is "moon".' },
    { input: 's = "luffy is still joyboy"', output: "6" },
  ],
  predict: [
    { input: 's = "a"', output: "1", why: "One word of one letter." },
    { input: 's = "day   "', output: "3", why: "Trailing spaces don't count; the last word is still \"day\"." },
    { input: 's = "  ab  c"', output: "1", why: "No trailing space here, so counting starts right away and stops at the space before \"c\"." },
  ],
  edgeCases: ["Trailing spaces", "Leading spaces", "Multiple spaces between words", "A single word with no spaces", "A one-letter string"],
  hints: [
    "Which end of the string holds the answer? Do you need to look at the rest at all?",
    "Start at the last index. What must you skip before the last word begins?",
    "Move `i` left past every space. Then count while `i ≥ 0` and `s[i]` isn't a space. The count is the answer.",
  ],
  approaches: [
    {
      name: "Trim and split",
      idea: "Trim the string, split on runs of spaces and take the last piece's length. Short and correct, but it builds a trimmed copy and an array of every word just to read one.",
      complexity: { time: "O(n)", space: "O(n)", why: "trim and split both copy the string; the array holds every word." },
      code: `function lengthOfLastWord(s: string): number {
  const words = s.trim().split(/\\s+/);
  return words[words.length - 1].length;
}`,
    },
    {
      name: "Scan from the right",
      idea: "Start at the last index. Skip trailing spaces, then count non-space characters until a space or the start of the string. Only the tail is touched, and nothing is allocated.",
      complexity: { time: "O(n)", space: "O(1)", why: "At most one pass over the characters from the right; two integers of state." },
      code: `function lengthOfLastWord(s: string): number {
  let i = s.length - 1;
  while (i >= 0 && s[i] === " ") i--;
  let length = 0;
  while (i >= 0 && s[i] !== " ") {
    length++;
    i--;
  }
  return length;
}`,
    },
  ],
  complexityTalk: `Both approaches are O(n) in the worst case, so the difference is **space and early stopping**. Split allocates a trimmed copy and an array of every word — for a 10⁴-character string that's thousands of small strings, all thrown away. The right-to-left scan stops as soon as the last word ends, so on a long sentence it reads a handful of characters.

The interviewer is checking whether you notice that the answer lives at one end and you don't need to process the whole input.`,
  interview: {
    script: `"The easy way is trim, split on spaces and take the last word's length, but that builds an array of every word to read one. The answer is at the end, so I scan from the right. First I move the index left past any trailing spaces. Then I count characters until I hit a space or run off the start. That count is the length of the last word. It's O(n) worst case, usually much less, and O(1) space."`,
    keywords: [
      { term: "Scan from the right", meaning: "Start where the answer is and stop early." },
      { term: "Trailing spaces", meaning: "The trap: skip them before counting." },
      { term: "O(1) space", meaning: "No split, no trim, no copies." },
    ],
    bonus: ["Point out that split and trim allocate new strings.", "Mention the scan stops early on long inputs.", "Handle tabs or other whitespace by asking what counts as a space."],
    mistakes: ["Using `s.split(\" \")` without trimming — the last element is an empty string", "Forgetting to skip trailing spaces and returning 0", "Starting the count before skipping spaces"],
    followUps: [
      { q: "Return the last word itself, not its length?", a: "Record the index where the word ends after skipping spaces, then return `s.slice(i + 1, end + 1)` once the count loop stops." },
      { q: "Length of the first word?", a: "Mirror it: skip leading spaces from the left, then count until a space." },
      { q: "What if words can be separated by any whitespace (tabs, newlines)?", a: "Replace the `=== \" \"` check with a whitespace test such as `/\\s/.test(s[i])`." },
    ],
  },
  starter: `function lengthOfLastWord(s: string): number {

}`,
  tests: [
    { args: ["Hello World"], expected: 5 },
    { args: ["   fly me   to   the moon  "], expected: 4, label: "Trailing spaces" },
    { args: ["luffy is still joyboy"], expected: 6 },
    { args: ["a"], expected: 1, label: "Single letter" },
    { args: ["day   "], expected: 3 },
    { args: ["  ab  c"], expected: 1, label: "Leading spaces" },
  ],
};

export default note;
