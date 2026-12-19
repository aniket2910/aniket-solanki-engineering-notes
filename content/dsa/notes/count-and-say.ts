import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "count-and-say",
  pattern: "Simulation with run-length encoding",
  topics: ["String", "Simulation"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Apple", "Bloomberg"],
  gist: "Each term is the run-length encoding of the previous one: read runs of equal digits and write \"count, digit\". Build n − 1 times.",
  statement: `The count-and-say sequence starts with \`"1"\`. Each next term **describes** the previous one: split it into runs of the same digit, and for each run write the run's length followed by the digit.

Given \`n\`, return the \`n\`th term.`,
  constraints: ["1 ≤ n ≤ 30"],
  examples: [
    { input: "n = 1", output: '"1"' },
    { input: "n = 4", output: '"1211"', explain: '"1" → "11" (one 1) → "21" (two 1s) → "1211" (one 2, one 1).' },
  ],
  predict: [
    { input: "n = 2", output: '"11"', why: '"1" is one 1.' },
    { input: "n = 5", output: '"111221"', why: '"1211" is one 1, one 2, two 1s.' },
    { input: "n = 6", output: '"312211"', why: '"111221" is three 1s, two 2s, one 1.' },
  ],
  edgeCases: ["n = 1 (no steps)", "The last run of a term (flush it after the loop)", "Terms never contain a digit above 3"],
  hints: [
    "To get term 4 you need term 3. How many times do you apply the same step?",
    "The step is: read runs of equal digits. How do you know where a run ends?",
    "Loop n − 1 times. In each step walk i; let j move while `s[j] === s[i]`; push `(j − i)` then `s[i]`; set `i = j`. Join the pieces as the new term.",
  ],
  approaches: [
    {
      name: "Recursion with string concatenation",
      idea: "countAndSay(n) describes countAndSay(n − 1). Build the description by appending to a string as runs end. Direct, but recursion depth is n and `+=` copies the growing string.",
      complexity: { time: "O(total length)", space: "O(n + Lₙ)", why: "Each term is scanned once; the sum of all term lengths is dominated by the last ones (they grow by about 30% per step). Recursion adds n frames." },
      code: `function countAndSay(n: number): string {
  if (n === 1) return "1";
  const prev = countAndSay(n - 1);
  let out = "";
  let count = 1;
  for (let i = 1; i <= prev.length; i++) {
    if (prev[i] === prev[i - 1]) count++;
    else {
      out += count + prev[i - 1];
      count = 1;
    }
  }
  return out;
}`,
    },
    {
      name: "Iterative run-length encoding",
      idea: "Start from \"1\" and apply the describe step n − 1 times. In each step, two pointers mark a run: i at its start, j past its end. Collect \"count\" and \"digit\" pieces in an array and join once.",
      complexity: { time: "O(L₁ + … + Lₙ)", space: "O(Lₙ)", why: "Each step reads the previous term once and writes the next; only two terms live at a time." },
      code: `function countAndSay(n: number): string {
  let term = "1";
  for (let step = 1; step < n; step++) {
    const parts: string[] = [];
    let i = 0;
    while (i < term.length) {
      let j = i;
      while (j < term.length && term[j] === term[i]) j++;
      parts.push(String(j - i), term[i]);
      i = j;
    }
    term = parts.join("");
  }
  return term;
}`,
    },
  ],
  complexityTalk: `The length of term n grows by about 30% per step (Conway's constant ≈ 1.303), so term 30 has around 4,500 characters. Total work is the sum of all term lengths — exponential in n, but tiny for n ≤ 30. There's no closed form; simulation is the answer.

What the interviewer checks: correct **run detection** (especially flushing the last run), building with an array and \`join\` instead of repeated \`+=\`, and choosing iteration over recursion so depth isn't a concern.`,
  interview: {
    script: `"Each term is the run-length encoding of the previous one, so I simulate. I start with "1" and apply the step n minus 1 times. In a step, I walk the term with two pointers: i at the start of a run, j moving forward while the digit matches. Then I write the run length and the digit, and jump i to j. I collect the pieces in an array and join once to avoid quadratic concatenation. The terms grow about 30% per step, so total work is the sum of the term lengths — small for n up to 30."`,
    keywords: [
      { term: "Run-length encoding", meaning: "Write each run as count + symbol." },
      { term: "Two-pointer run detection", meaning: "i marks the start; j runs to the end of equal digits." },
      { term: "Conway's constant", meaning: "Terms grow by ≈ 1.303× per step." },
      { term: "Array + join", meaning: "Avoid repeated string concatenation." },
    ],
    bonus: ["Mention Conway's constant for the growth rate.", "Note that no digit above 3 ever appears.", "Prefer iteration; recursion depth is n."],
    mistakes: ["Dropping the last run of each term", "Starting the loop at the wrong step and returning term n + 1", "Writing digit then count instead of count then digit"],
    followUps: [
      { q: "String Compression (in place on a char array)?", a: "Same run detection with a read and write pointer; write the char, then the count's digits if count > 1. O(n), O(1)." },
      { q: "Decode a run-length string like \"3a2b\"?", a: "Parse multi-digit counts, then repeat the following character that many times." },
      { q: "Why can't a 4 appear?", a: "A run of four equal digits would require the previous term to describe the same digit twice in a row with a count in between, which run-length encoding never produces." },
    ],
  },
  starter: `function countAndSay(n: number): string {

}`,
  tests: [
    { args: [1], expected: "1", label: "Base case" },
    { args: [2], expected: "11" },
    { args: [4], expected: "1211" },
    { args: [5], expected: "111221" },
    { args: [6], expected: "312211" },
  ],
};

export default note;
