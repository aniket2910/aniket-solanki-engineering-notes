import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "minimum-add-to-make-parentheses-valid",
  pattern: "Balance counter (open count + unmatched closes)",
  topics: ["String", "Stack", "Greedy"],
  companies: ["Meta", "Amazon", "Google", "Microsoft", "Bloomberg", "Twitter"],
  gist: "Track how many '(' are waiting for a match. A ')' with nothing to match costs one insertion; every '(' still open at the end costs one more.",
  statement: `\`s\` contains only \`(\` and \`)\`. It is balanced when each \`(\` is closed later on and each \`)\` closes an earlier \`(\`.

You may add brackets anywhere. What is the **fewest** you need to balance \`s\`?`,
  constraints: ["1 ≤ s.length ≤ 1000", "s[i] is '(' or ')'"],
  examples: [
    { input: 's = "())"', output: "1", explain: "One extra ')' needs a '(' inserted before it." },
    { input: 's = "((("', output: "3", explain: "Three opens need three closes." },
  ],
  predict: [
    { input: 's = "()"', output: "0", why: "Already valid." },
    { input: 's = ")("', output: "2", why: "The leading ')' needs a '(' before it, and the trailing '(' needs a ')' after it. Counts are equal but order matters." },
    { input: 's = "()))(("', output: "4", why: "Two unmatched ')' and two unmatched '('." },
  ],
  edgeCases: ["Already valid → 0", "Equal counts in the wrong order (\")(\")", "Only opens", "Only closes", "Single character"],
  hints: [
    "Counting '(' and ')' and subtracting isn't enough — try \")(\". What does order change?",
    "As you scan, keep how many '(' are still unmatched. What should happen when a ')' arrives and that number is 0?",
    "`open` = unmatched '(' so far, `adds` = insertions. On '(' do `open++`. On ')': if `open > 0`, `open--`, else `adds++`. Answer: `adds + open`.",
  ],
  approaches: [
    {
      name: "Stack of unmatched characters",
      idea: "Push every '('. On ')', pop a matching '(' if the top is one; otherwise push the ')'. Whatever is left on the stack is unmatched, and each unmatched character needs exactly one insertion.",
      complexity: { time: "O(n)", space: "O(n)", why: "One pass; the stack can hold every character (\"((((\")." },
      code: `function minAddToMakeValid(s: string): number {
  const stack: string[] = [];
  for (const ch of s) {
    if (ch === ")" && stack.length && stack[stack.length - 1] === "(") stack.pop();
    else stack.push(ch);
  }
  return stack.length;
}`,
    },
    {
      name: "Two counters",
      idea: "The stack only ever holds ')' characters below '(' characters, so two counts describe it fully: open '(' waiting for a match, and ')' that arrived with nothing to match (each needs an inserted '('). At the end, every waiting '(' needs a ')'.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass; two integers of state." },
      code: `function minAddToMakeValid(s: string): number {
  let open = 0;
  let adds = 0;
  for (const ch of s) {
    if (ch === "(") open++;
    else if (open > 0) open--;
    else adds++;
  }
  return adds + open;
}`,
    },
  ],
  complexityTalk: `Both are O(n) time. The upgrade is **space**: a stack of one bracket type only ever records a count, so it compresses to integers — O(n) → O(1). That compression only works for a single bracket type; with \`()[]{}\` the stack has to remember *which* opener is on top, as in **Valid Parentheses**.

The greedy argument is worth saying: matching a ')' with the nearest open '(' never makes the answer worse, so each unmatched character costs exactly one insertion and no fewer is possible.`,
  interview: {
    script: `"I scan once with two counters. open is the number of '(' still waiting for a match. When I see '(', open goes up. When I see ')', if there's an open one I match it and decrement; if not, that ')' can never be matched, so I count one insertion. At the end, each '(' still open needs a ')' inserted. The answer is insertions plus open. That's the stack solution compressed to counters, because with one bracket type the stack only needs its size. O(n) time, O(1) space."`,
    keywords: [
      { term: "Balance / open count", meaning: "How many '(' are waiting for a match." },
      { term: "Unmatched close", meaning: "A ')' when open is 0 — costs one insertion." },
      { term: "Stack compressed to a counter", meaning: "One bracket type only needs the stack's size." },
      { term: "Greedy matching", meaning: "Match each ')' with the nearest open '('." },
    ],
    bonus: ["Explain why counts alone fail on \")(\".", "Say the counter is a compressed stack and when that stops working (multiple bracket types).", "Connect to Minimum Remove to Make Valid Parentheses."],
    mistakes: ["Returning |count('(') − count(')')|", "Letting open go negative instead of counting an insertion", "Forgetting to add the leftover open count at the end"],
    followUps: [
      { q: "Return the fixed string, not just the count?", a: "Build output as you scan: before an unmatched ')', emit '('; at the end append ')' for each open." },
      { q: "Minimum Remove to Make Valid Parentheses (with letters)?", a: "Use a stack of indices for '('; drop unmatched ')' during the scan and remove indices left on the stack at the end. O(n)." },
      { q: "What if each '(' must be closed by '))' (two closes)?", a: "Track needed closes instead: '(' adds 2; handle a single ')' by checking the next character, adding insertions for missing halves. Same greedy, more cases." },
    ],
  },
  starter: `function minAddToMakeValid(s: string): number {

}`,
  tests: [
    { args: ["())"], expected: 1 },
    { args: ["((("], expected: 3, label: "Only opens" },
    { args: ["()"], expected: 0, label: "Already valid" },
    { args: [")("], expected: 2, label: "Equal counts, wrong order" },
    { args: ["()))(("], expected: 4 },
    { args: [")))"], expected: 3, label: "Only closes" },
  ],
};

export default note;
