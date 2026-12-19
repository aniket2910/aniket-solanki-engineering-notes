import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "split-a-string-in-balanced-strings",
  pattern: "Balance counter (greedy cut at zero)",
  topics: ["String", "Greedy", "Counting"],
  companies: ["Amazon", "Google", "Microsoft", "Bloomberg"],
  gist: "Count L as +1 and R as −1. Every time the running balance returns to 0, a balanced piece ends — cutting there as early as possible gives the most pieces.",
  statement: `\`s\` has as many \`L\`s as \`R\`s. Cut it into pieces that each have that same balance, using the whole string. What is the **largest number of pieces**?`,
  constraints: ["2 ≤ s.length ≤ 1000", "s[i] is 'L' or 'R'", "s is balanced"],
  examples: [
    { input: 's = "RLRRLLRLRL"', output: "4", explain: '"RL", "RRLL", "RL", "RL".' },
    { input: 's = "RLRRRLLRLL"', output: "2", explain: '"RL", "RRRLLRLL". The second piece can\'t be cut earlier.' },
    { input: 's = "LLLLRRRR"', output: "1" },
  ],
  predict: [
    { input: 's = "LR"', output: "1", why: "The smallest balanced string is one piece." },
    { input: 's = "LRLRLR"', output: "3", why: "The balance hits 0 after every pair." },
    { input: 's = "RRLRLL"', output: "1", why: "Balance goes −1, −2, −1, −2, −1, 0: only one return to zero." },
  ],
  edgeCases: ["Smallest input (\"LR\")", "One big nested block (answer 1)", "Alternating characters (answer n / 2)"],
  hints: [
    "As you read left to right, what single number tells you whether the prefix so far is balanced?",
    "When the prefix is balanced, is there any reason to keep extending the current piece instead of cutting?",
    "Keep `balance` (+1 for L, −1 for R). Each time it becomes 0, increment the answer.",
  ],
  approaches: [
    {
      name: "Count L and R from each cut point",
      idea: "From the current start, extend the piece one character at a time with two counters, L and R, and cut the moment they're equal. Reset both counters and continue. It's already greedy — just with two counters where one would do.",
      complexity: { time: "O(n)", space: "O(1)", why: "Every character is read once; two counters." },
      code: `function balancedStringSplit(s: string): number {
  let pieces = 0;
  let ls = 0;
  let rs = 0;
  for (const ch of s) {
    if (ch === "L") ls++;
    else rs++;
    if (ls === rs) {
      pieces++;
      ls = 0;
      rs = 0;
    }
  }
  return pieces;
}`,
    },
    {
      name: "Single balance counter",
      idea: "Fold the two counters into one: L adds 1, R subtracts 1. A prefix is balanced exactly when the balance is 0, and cutting at every zero is optimal because any balanced piece that spans a zero can be split there into two balanced pieces.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass; one integer of state." },
      code: `function balancedStringSplit(s: string): number {
  let balance = 0;
  let pieces = 0;
  for (const ch of s) {
    balance += ch === "L" ? 1 : -1;
    if (balance === 0) pieces++;
  }
  return pieces;
}`,
    },
  ],
  complexityTalk: `There's no slow version worth coding — the point is the **greedy argument**, not the speed. Say why cutting at the first zero is safe: if a piece contains an interior point where the balance is 0, both halves are balanced on their own, so splitting can only increase the count. That exchange argument is what interviewers want to hear for any "maximum number of pieces" greedy.

The same +1/−1 counter is the core of bracket matching and of **Minimum Add to Make Parentheses Valid**.`,
  interview: {
    script: `"I treat L as plus one and R as minus one and keep a running balance. Whenever the balance comes back to zero, the piece since the last cut is balanced, so I count it and continue. Cutting at the first zero is always optimal: if a balanced piece had a zero inside it, splitting there gives two balanced pieces, which is strictly more. One pass, O(n) time, O(1) space."`,
    keywords: [
      { term: "Running balance", meaning: "+1 for L, −1 for R; zero means balanced so far." },
      { term: "Greedy", meaning: "Cut at the earliest valid point." },
      { term: "Exchange argument", meaning: "Splitting at an interior zero never hurts, so greedy is optimal." },
    ],
    bonus: ["Give the exchange argument for why greedy is optimal.", "Connect the counter to parentheses balancing.", "Mention it returns the same answer scanning right to left."],
    mistakes: ["Looking for the longest pieces instead of the most", "Resetting the balance at the cut (harmless, but shows it isn't understood that it's already 0)", "Assuming pieces must look like \"RL\" or \"LR\""],
    followUps: [
      { q: "Return the pieces, not just the count?", a: "Remember the start index; when balance hits 0, push `s.slice(start, i + 1)` and set `start = i + 1`." },
      { q: "What if s isn't guaranteed balanced?", a: "Count zeros the same way; if the final balance isn't 0, the tail can't form a piece — return -1 or the count so far, as specified." },
      { q: "Minimum number of pieces?", a: "Always 1 for a balanced string — the whole string." },
    ],
  },
  starter: `function balancedStringSplit(s: string): number {

}`,
  tests: [
    { args: ["RLRRLLRLRL"], expected: 4 },
    { args: ["RLRRRLLRLL"], expected: 2 },
    { args: ["LLLLRRRR"], expected: 1, label: "One nested block" },
    { args: ["LR"], expected: 1, label: "Smallest input" },
    { args: ["LRLRLR"], expected: 3, label: "Alternating" },
    { args: ["RRLRLL"], expected: 1 },
  ],
};

export default note;
