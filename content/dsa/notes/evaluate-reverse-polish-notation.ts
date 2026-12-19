import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "evaluate-reverse-polish-notation",
  pattern: "Operand stack (postfix evaluation)",
  topics: ["Array", "Math", "Stack"],
  companies: ["Amazon", "LinkedIn", "Google", "Microsoft", "Meta", "Bloomberg", "Yandex"],
  gist: "Numbers wait on a stack; each operator consumes the top two — and the second pop is the left operand.",
  statement: `\`tokens\` is an arithmetic expression in **postfix** form: each operator comes after its two operands. Compute its integer value.

- The operators are \`+\`, \`-\`, \`*\` and \`/\`.
- Dividing drops the fraction, **moving toward zero**.
- The input is always a proper expression and never divides by zero.`,
  constraints: ["1 ≤ tokens.length ≤ 10⁴", "tokens[i] is an operator or an integer in [-200, 200]", "All intermediate results fit in a 32-bit integer"],
  examples: [
    { input: `tokens = ["2","1","+","3","*"]`, output: "9", explain: "((2 + 1) * 3) = 9" },
    { input: `tokens = ["4","13","5","/","+"]`, output: "6", explain: "(4 + (13 / 5)) = 4 + 2 = 6" },
    {
      input: `tokens = ["10","6","9","3","+","-11","*","/","*","17","+","5","+"]`,
      output: "22",
      explain: "9 + 3 = 12; 12 × −11 = −132; 6 / −132 = 0 (truncated); 10 × 0 = 0; 0 + 17 + 5 = 22.",
    },
  ],
  predict: [
    { input: `tokens = ["4","2","-"]`, output: "2", why: "Pop b = 2, then a = 4; compute a − b. Getting the order wrong gives −2." },
    { input: `tokens = ["7","-2","/"]`, output: "-3", why: "−3.5 truncates toward zero to −3. Math.floor would give −4." },
    { input: `tokens = ["18"]`, output: "18", why: "A single number is already the answer." },
  ],
  edgeCases: ["Single operand", "Negative numbers like \"-11\" (not the minus operator)", "Division with a negative result (truncate, don't floor)", "Non-commutative operators (- and /)"],
  hints: [
    "Read left to right. When you see an operator, which values does it apply to?",
    "An operator always applies to the two most recent values that haven't been used yet — the most recent ones. Which data structure gives you 'most recent'?",
    "Push numbers. On an operator pop b, then pop a, push a op b. Use Math.trunc for division. The last value on the stack is the answer.",
  ],
  approaches: [
    {
      name: "Reduce the array in place",
      idea: "Find the first operator, replace it and its two preceding numbers with the result, and repeat until one token is left. Works, but each splice and rescan is O(n).",
      complexity: { time: "O(n²)", space: "O(n)", why: "Up to n/2 operators, each needing a scan and a splice." },
      code: `function evalRPN(tokens: string[]): number {
  const t: (string | number)[] = [...tokens];
  const ops = new Set(["+", "-", "*", "/"]);
  while (t.length > 1) {
    const i = t.findIndex((x) => typeof x === "string" && ops.has(x));
    const a = Number(t[i - 2]);
    const b = Number(t[i - 1]);
    const op = t[i];
    const r = op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : Math.trunc(a / b);
    t.splice(i - 2, 3, r);
  }
  return Number(t[0]);
}`,
    },
    {
      name: "Operand stack",
      idea: "Scan once. A number is pushed. An operator pops the right operand first, then the left one, and pushes the result. Valid RPN guarantees exactly one value is left.",
      complexity: { time: "O(n)", space: "O(n)", why: "Each token is processed once with O(1) stack work; the stack can hold about n/2 numbers." },
      code: `function evalRPN(tokens: string[]): number {
  const stack: number[] = [];
  for (const tok of tokens) {
    if (tok === "+" || tok === "-" || tok === "*" || tok === "/") {
      const b = stack.pop()!;
      const a = stack.pop()!;
      if (tok === "+") stack.push(a + b);
      else if (tok === "-") stack.push(a - b);
      else if (tok === "*") stack.push(a * b);
      else stack.push(Math.trunc(a / b));
    } else {
      stack.push(Number(tok));
    }
  }
  return stack[0];
}`,
    },
  ],
  complexityTalk: `O(n) time, O(n) space — each token is touched once and the stack can hold up to roughly half the tokens (all numbers before the operators).

Why this matters: **postfix needs no parentheses and no precedence rules**. That's why compilers and stack-based VMs (JVM bytecode, Python bytecode, old HP calculators, PostScript) use it. Converting infix to postfix is the shunting-yard algorithm; evaluating postfix is this stack.

Two correctness traps an interviewer watches for:

1. **Operand order:** the first pop is the right operand (\`b\`), the second is the left (\`a\`).
2. **Truncation:** \`Math.trunc\`, not \`Math.floor\` — they differ for negative quotients. Also, \`"-11"\` is a number, so don't test \`tok[0] === "-"\`.`,
  interview: {
    script: `"Postfix means every operator applies to the two most recent values that haven't been consumed — that's a stack. I scan the tokens. Numbers get pushed. For an operator, I pop twice: the first pop is the right operand, the second is the left, which matters for minus and divide. I apply the operator and push the result. Division truncates toward zero, so I use Math.trunc rather than floor, which would be wrong for negatives. Since the input is valid, the last thing on the stack is the answer. One pass, O(n) time and O(n) space."`,
    keywords: [
      { term: "Postfix / RPN", meaning: "Operator after its operands; no parentheses or precedence needed." },
      { term: "Operand order", meaning: "First pop = right operand, second pop = left." },
      { term: "Truncate toward zero", meaning: "Math.trunc; differs from floor for negatives." },
      { term: "Shunting-yard", meaning: "Dijkstra's algorithm that converts infix to postfix." },
    ],
    bonus: ["Call out operand order before coding.", "Explain trunc vs floor with −7 / 2.", "Mention stack-based VMs and shunting-yard."],
    mistakes: ["Popping a then b (reverses - and /)", "Math.floor for division", "Detecting operators with `tok.startsWith('-')` (breaks on negative numbers)", "parseInt on the result of division"],
    followUps: [
      { q: "Evaluate an infix expression like \"3 + 2 * 2\"?", a: "Basic Calculator II: one stack; for + push the number, for - push its negative, for * and / apply to the top immediately. Sum the stack." },
      { q: "With parentheses too?", a: "Basic Calculator: on '(' push the current result and sign, reset; on ')' combine with the saved state. Or convert to postfix with shunting-yard, then use this stack." },
      { q: "How would you convert infix to postfix?", a: "Shunting-yard: output numbers immediately; push operators on a stack, popping any with higher or equal precedence first; '(' pushes, ')' pops until '('." },
    ],
  },
  starter: `function evalRPN(tokens: string[]): number {

}`,
  tests: [
    { args: [["2", "1", "+", "3", "*"]], expected: 9 },
    { args: [["4", "13", "5", "/", "+"]], expected: 6 },
    { args: [["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"]], expected: 22, label: "Negative operand" },
    { args: [["4", "2", "-"]], expected: 2, label: "Operand order" },
    { args: [["7", "-2", "/"]], expected: -3, label: "Truncate toward zero" },
    { args: [["18"]], expected: 18, label: "Single number" },
  ],
};

export default note;
