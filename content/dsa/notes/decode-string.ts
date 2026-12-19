import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "decode-string",
  pattern: "Stack of (previous string, repeat count)",
  topics: ["String", "Stack", "Recursion"],
  companies: ["Google", "Amazon", "Meta", "Microsoft", "Bloomberg", "Apple", "Uber", "Cisco"],
  gist: "Brackets nest, so save your place on '[' (the string so far and the repeat count) and restore it on ']' with the inner string repeated.",
  statement: `Given an encoded string, return its decoded form.

The encoding rule is \`k[encoded]\`: the \`encoded\` part inside the brackets is repeated exactly \`k\` times. \`k\` is a positive integer (possibly several digits), brackets are always well-formed, encodings can nest, and digits only appear as repeat counts.`,
  constraints: ["1 ≤ s.length ≤ 30", "s has lowercase letters, digits and '[' ']'", "1 ≤ k ≤ 300", "The decoded length is at most 10⁵"],
  examples: [
    { input: 's = "3[a]2[bc]"', output: '"aaabcbc"' },
    { input: 's = "3[a2[c]]"', output: '"accaccacc"', explain: 'Inner first: 2[c] = "cc", so a2[c] = "acc", repeated 3 times.' },
    { input: 's = "2[abc]3[cd]ef"', output: '"abcabccdcdcdef"' },
  ],
  predict: [
    { input: 's = "abc"', output: '"abc"', why: "No brackets: the string decodes to itself." },
    { input: 's = "10[a]"', output: '"aaaaaaaaaa"', why: "Multi-digit counts: build k as k * 10 + digit." },
    { input: 's = "a2[b]c"', output: '"abbc"', why: "Letters outside brackets stay where they are." },
  ],
  edgeCases: ["Multi-digit repeat counts", "Nested brackets", "Letters before, between and after groups", "No brackets at all"],
  hints: [
    "When you meet a '[', you start decoding something new — but you'll need to come back to what you had. What structure remembers \"where I was\"?",
    "What exactly do you need to remember at a '['? Two things.",
    "Keep `cur` and `k`. Digit: `k = k * 10 + d`. '[': push `[cur, k]`, reset both. ']': pop `[prev, times]`, set `cur = prev + cur.repeat(times)`. Letter: `cur += ch`.",
  ],
  approaches: [
    {
      name: "Expand the innermost bracket repeatedly",
      idea: "Find an innermost k[letters] group with a regex, replace it by its expansion, and repeat until no brackets remain. Easy to reason about, but every round rescans and rebuilds the whole string.",
      complexity: { time: "O(d · L)", space: "O(L)", why: "d rounds (one per bracket pair) each rebuild a string of up to L = decoded length characters." },
      code: `function decodeString(s: string): string {
  const inner = /(\\d+)\\[([a-z]*)\\]/;
  while (inner.test(s)) {
    s = s.replace(inner, (_m, k, body) => body.repeat(Number(k)));
  }
  return s;
}`,
    },
    {
      name: "One pass with a stack",
      idea: "Scan left to right with the string being built and the number being read. On '[', push both and start fresh. On ']', pop the outer string and count, and append the inner string repeated. Letters append; digits extend the count.",
      complexity: { time: "O(L)", space: "O(L)", why: "Each output character is produced by a repeat once per nesting level it sits in, bounded by the decoded length L; the stack depth is at most the nesting depth." },
      code: `function decodeString(s: string): string {
  const stack: [string, number][] = [];
  let cur = "";
  let k = 0;
  for (const ch of s) {
    if (ch >= "0" && ch <= "9") {
      k = k * 10 + Number(ch);
    } else if (ch === "[") {
      stack.push([cur, k]);
      cur = "";
      k = 0;
    } else if (ch === "]") {
      const [prev, times] = stack.pop()!;
      cur = prev + cur.repeat(times);
    } else {
      cur += ch;
    }
  }
  return cur;
}`,
    },
  ],
  complexityTalk: `The output can be far longer than the input (\`300[300[a]]\` style), so complexity is measured in the **decoded length L**, not s.length. The repeated-regex version rescans the growing string once per bracket pair; the stack version produces each piece once and is linear in what it emits.

The interviewer is checking that you recognise **nesting means stack** (or recursion), and that you handle **multi-digit counts** — \`10[a]\` is the most common bug.`,
  interview: {
    script: `"Brackets nest, so I use a stack. I keep the string I'm building and the number I'm reading. A digit extends the number — k times 10 plus the digit, so multi-digit counts work. On an opening bracket, I push the current string and count and start fresh. On a closing bracket, I pop the outer string and count and set current to outer plus inner repeated count times. Letters just append. At the end, current is the answer. Time and space are linear in the decoded length."`,
    keywords: [
      { term: "Stack for nesting", meaning: "Save the outer context on '[', restore on ']'." },
      { term: "Multi-digit parsing", meaning: "k = k * 10 + digit." },
      { term: "Decoded length", meaning: "The real input size for complexity." },
      { term: "Recursive descent", meaning: "Equivalent: a function that decodes until its matching ']'." },
    ],
    bonus: ["Offer the recursive version with a shared index.", "State complexity in terms of the output length.", "Mention pushing arrays of pieces instead of strings to avoid repeated concatenation."],
    mistakes: ["Reading only one digit for k", "Forgetting to reset k after pushing", "Using two separate stacks and popping them out of sync", "Repeating cur before appending to prev in the wrong order"],
    followUps: [
      { q: "Write it recursively?", a: "A function reads from a shared index: letters append, digits build k, '[' recurses and repeats its result k times, ']' returns. Same complexity, recursion depth = nesting depth." },
      { q: "Encode a string to its shortest k[...] form?", a: "That's interval DP: for each substring, try splits and repetition of its smallest period. O(n³) or so." },
      { q: "What if the decoded string is too large to hold in memory?", a: "Return the character at index i without decoding (Decoded String at Index): track lengths per group and walk backward with modulo." },
    ],
  },
  starter: `function decodeString(s: string): string {

}`,
  tests: [
    { args: ["3[a]2[bc]"], expected: "aaabcbc" },
    { args: ["3[a2[c]]"], expected: "accaccacc", label: "Nested" },
    { args: ["2[abc]3[cd]ef"], expected: "abcabccdcdcdef" },
    { args: ["abc"], expected: "abc", label: "No brackets" },
    { args: ["10[a]"], expected: "aaaaaaaaaa", label: "Multi-digit count" },
    { args: ["a2[b]c"], expected: "abbc" },
  ],
};

export default note;
