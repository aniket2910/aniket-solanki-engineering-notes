import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "valid-parentheses",
  pattern: "Stack of open brackets",
  topics: ["String", "Stack"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "Apple", "Uber", "LinkedIn"],
  gist: "The most recent unclosed bracket must close first — that 'most recent' is exactly what a stack hands you.",
  statement: `\`s\` is made of the brackets \`( ) { } [ ]\`. Return \`true\` if they are properly nested: each opening bracket is closed by its own kind, the most recently opened one is closed first, and nothing is left over.`,
  constraints: ["1 ≤ s.length ≤ 10⁴", "s contains only the characters ()[]{}"],
  examples: [
    { input: `s = "()[]{}"`, output: "true" },
    { input: `s = "(]"`, output: "false", explain: "`]` closes a `(`." },
    { input: `s = "([])"`, output: "true", explain: "Nested correctly: `[` closes before `(`." },
  ],
  predict: [
    { input: `s = "([)]"`, output: "false", why: "Counts match, but `)` arrives while `[` is the most recent open bracket." },
    { input: `s = "(("`, output: "false", why: "Nothing fails during the scan, but the stack is not empty at the end." },
    { input: `s = "))"`, output: "false", why: "A closer with an empty stack has nothing to match." },
  ],
  edgeCases: ["Odd length (always false)", "Starts with a closer", "Only openers", "Interleaved types like ([)]", "Deep nesting"],
  hints: [
    "Counting each bracket type isn't enough: `([)]` has balanced counts. What extra information about order do you need?",
    "When you see a closing bracket, which opening bracket must it match — the first one you saw, or the most recent unmatched one?",
    "Push every opener. On a closer, the stack must be non-empty and its top must be the matching opener; pop it. At the end the stack must be empty.",
  ],
  approaches: [
    {
      name: "Repeatedly delete adjacent pairs",
      idea: "A valid string always contains an innermost pair `()`, `[]` or `{}` side by side. Delete those pairs until nothing changes; valid means the string becomes empty. Simple, but each pass is O(n) and there can be n/2 passes.",
      complexity: { time: "O(n²)", space: "O(n)", why: "Up to n/2 rounds of string rebuilding, each O(n)." },
      code: `function isValid(s: string): boolean {
  let prev = "";
  while (s !== prev) {
    prev = s;
    s = s.replace("()", "").replace("[]", "").replace("{}", "");
  }
  return s.length === 0;
}`,
    },
    {
      name: "Stack",
      idea: "Scan left to right. Push every opening bracket. For a closing bracket, the top of the stack must be its partner — pop it, otherwise return false. The string is valid only if the stack is empty at the end.",
      complexity: { time: "O(n)", space: "O(n)", why: "Each character is pushed and popped at most once; the stack can hold up to n openers." },
      code: `function isValid(s: string): boolean {
  if (s.length % 2 === 1) return false;
  const pair: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const ch of s) {
    if (ch in pair) {
      if (stack.pop() !== pair[ch]) return false;
    } else {
      stack.push(ch);
    }
  }
  return stack.length === 0;
}`,
    },
  ],
  complexityTalk: `O(n) time and O(n) space is optimal for three bracket types — in the worst case (\`((((((\`) you must remember every opener and its order.

With **one** bracket type, a single counter replaces the stack: +1 for \`(\`, −1 for \`)\`, never below zero, ends at zero. That's O(1) space. Mention this to show you know *why* the stack is needed: it stores the **type and order** of unmatched openers, which a counter can't.

The odd-length check is a cheap early exit, not a correctness requirement.`,
  interview: {
    script: `"The rule is that the most recently opened bracket must be closed first — last in, first out — so I'll use a stack. I scan the string. Opening brackets go on the stack. For a closing bracket, I pop the top and check it's the matching opener; if the stack is empty or it doesn't match, the string is invalid. After the scan, the stack must be empty, otherwise some opener never closed. A map from closer to opener keeps the check to one line. Each character is pushed and popped at most once, so O(n) time and O(n) space. With only one bracket type I'd drop the stack for a counter."`,
    keywords: [
      { term: "LIFO matching", meaning: "The latest unmatched opener must close first." },
      { term: "Closer → opener map", meaning: "One lookup replaces three if-branches." },
      { term: "Empty stack at the end", meaning: "Catches unclosed openers like `((`." },
    ],
    bonus: ["Early return on odd length.", "Explain why a counter works for one type but not three.", "Handle the empty-stack pop (`stack.pop()` returns undefined, which never equals an opener)."],
    mistakes: ["Forgetting the final `stack.length === 0` check", "Popping from an empty stack without checking", "Only counting brackets — fails on `([)]`", "Returning true as soon as the counts match"],
    followUps: [
      { q: "Minimum insertions/removals to make it valid?", a: "Scan with a counter of unmatched '('; each ')' with count 0 needs a fix. Answer = unmatched ')' + leftover '(' (Minimum Add to Make Parentheses Valid)." },
      { q: "Longest valid parentheses substring?", a: "Stack of indexes with a sentinel −1: push '(' indexes; on ')' pop, then if empty push the current index as the new base, else the length is i − stack.top. O(n)." },
      { q: "What if the string has other characters too?", a: "Skip anything that isn't a bracket; the logic is unchanged." },
    ],
  },
  starter: `function isValid(s: string): boolean {

}`,
  tests: [
    { args: ["()[]{}"], expected: true },
    { args: ["(]"], expected: false },
    { args: ["([])"], expected: true, label: "Nested" },
    { args: ["([)]"], expected: false, label: "Interleaved types" },
    { args: ["(("], expected: false, label: "Unclosed openers" },
    { args: ["]"], expected: false, label: "Starts with a closer" },
  ],
};

export default note;
