import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "remove-outermost-parentheses",
  pattern: "Depth counter (a stack you only count)",
  topics: ["String", "Stack"],
  companies: ["Amazon", "Google", "Adobe", "Bloomberg"],
  gist: "Keep every bracket except the ones that take the depth from 0 to 1 or from 1 to 0.",
  statement: `A balanced bracket string can be cut into its smallest balanced blocks: \`(()())(())\` is \`(()())\` followed by \`(())\`.

Strip the **first and last bracket of each block** in \`s\`, and return what remains, joined together.`,
  constraints: ["1 ≤ s.length ≤ 10⁵", "s[i] is '(' or ')'", "s is a valid parentheses string"],
  examples: [
    { input: `s = "(()())(())"`, output: `"()()()"`, explain: "Primitives: \"(()())\" + \"(())\". Without their outer pairs: \"()()\" + \"()\"." },
    { input: `s = "()()"`, output: `""`, explain: "Two primitives \"()\" — each becomes empty." },
  ],
  predict: [
    { input: `s = "(()())(())(()(()))"`, output: `"()()()()(())"`, why: "Three primitives; stripping each outer pair leaves \"()()\", \"()\", \"()(())\"." },
    { input: `s = "((()))"`, output: `"(())"`, why: "One primitive; only the outermost pair goes." },
    { input: `Depth before each char of "(())"`, output: "0, 1, 2, 1", why: "Skip '(' seen at depth 0 and ')' that brings the depth back to 0." },
  ],
  edgeCases: ["Only flat primitives like \"()()\" (answer is empty)", "One deeply nested primitive", "Very long input (avoid repeated string concatenation in a hot loop where possible)"],
  hints: [
    "Walk the string keeping track of how deep you are. When does a primitive start and end?",
    "A primitive starts with '(' at depth 0 and ends when a ')' brings the depth back to 0.",
    "For '(' : append it if depth > 0, then depth++. For ')': depth−− first, then append it if depth > 0.",
  ],
  approaches: [
    {
      name: "Find primitives, then slice",
      idea: "Scan with a balance counter and remember where each primitive starts. When the balance returns to 0, the primitive is s[start..i]; append the inside s[start+1..i−1]. Clear and also O(n).",
      complexity: { time: "O(n)", space: "O(n)", why: "One scan; slices copy each inner character once." },
      code: `function removeOuterParentheses(s: string): string {
  let out = "";
  let balance = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    balance += s[i] === "(" ? 1 : -1;
    if (balance === 0) {
      out += s.slice(start + 1, i);
      start = i + 1;
    }
  }
  return out;
}`,
    },
    {
      name: "Depth counter, skip outer brackets",
      idea: "The depth counter is a stack that only stores its size. An opener at depth 0 is an outer '('; a closer that returns the depth to 0 is an outer ')'. Append every other character.",
      complexity: { time: "O(n)", space: "O(n) for the output, O(1) extra", why: "One pass, one integer of state." },
      code: `function removeOuterParentheses(s: string): string {
  const out: string[] = [];
  let depth = 0;
  for (const ch of s) {
    if (ch === "(") {
      if (depth > 0) out.push(ch);
      depth++;
    } else {
      depth--;
      if (depth > 0) out.push(ch);
    }
  }
  return out.join("");
}`,
    },
  ],
  complexityTalk: `O(n) time is the floor — every character must be read. The output itself can be nearly n characters, so O(n) space for it is unavoidable; the extra state is a single integer.

The interesting point: with **one** bracket type and input already known to be valid, a full stack is overkill. The stack would hold only '(' characters, so its size is all that matters — that's the depth counter. Say this out loud; it shows the stack was understood, not just memorised.

**JS detail:** pushing characters into an array and joining once avoids building many intermediate strings (engines optimise \`+=\` well, but the array version is the safe answer).`,
  interview: {
    script: `"The input is already valid, so I only need to know how deep I am, not which brackets are open — a counter instead of a stack. A primitive starts with an opening bracket at depth zero and ends when a closing bracket brings the depth back to zero. Those two are the outer pair I drop. So for an opening bracket I append it only if depth is already above zero, then increment. For a closing bracket I decrement first, then append only if depth is still above zero. One pass, O(n) time, O(1) extra space besides the output."`,
    keywords: [
      { term: "Primitive decomposition", meaning: "Split wherever the depth returns to 0." },
      { term: "Depth counter", meaning: "A stack of identical items only needs its size." },
      { term: "Order of update vs check", meaning: "'(' check then increment; ')' decrement then check." },
    ],
    bonus: ["Explain why a counter suffices here.", "Build the output with an array + join.", "Mention the slice-based version as an equally valid O(n) alternative."],
    mistakes: ["Updating depth before checking on '(' (drops the wrong characters)", "Checking before decrementing on ')' (keeps the outer closer)", "Trying to validate the input — it's guaranteed valid"],
    followUps: [
      { q: "Maximum nesting depth of a parentheses string?", a: "Same counter; track the highest value it reaches." },
      { q: "What if the input might be invalid?", a: "Reject when the depth goes negative or isn't 0 at the end, before trusting the primitive splits." },
      { q: "Score of Parentheses ('()' = 1, AB = A+B, (A) = 2·A)?", a: "Each adjacent '()' contributes 2^k, where k is the number of pairs enclosing it (the depth before its '('). One pass with a counter, O(1) space." },
    ],
  },
  starter: `function removeOuterParentheses(s: string): string {

}`,
  tests: [
    { args: ["(()())(())"], expected: "()()()" },
    { args: ["(()())(())(()(()))"], expected: "()()()()(())" },
    { args: ["()()"], expected: "", label: "Flat primitives → empty" },
    { args: ["((()))"], expected: "(())", label: "One nested primitive" },
    { args: ["()"], expected: "", label: "Single pair" },
  ],
};

export default note;
