import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "largest-odd-number-in-string",
  pattern: "Scan from the right (parity lives in the last digit)",
  topics: ["String", "Math", "Greedy"],
  companies: ["Amazon", "Google", "Microsoft"],
  gist: "A number is odd iff its last digit is odd, and a longer prefix is always a bigger number. So the answer is the prefix ending at the rightmost odd digit.",
  statement: `\`num\` is a long number written as text. Cut one continuous piece out of it so that the piece is an **odd number, as large as possible**. Return the piece as text, or \`""\` if no piece is odd.`,
  constraints: ["1 ≤ num.length ≤ 10⁵", "num has only digits", "num has no leading zeros"],
  examples: [
    { input: 'num = "52"', output: '"5"', explain: 'Substrings: "5", "2", "52". Only "5" is odd.' },
    { input: 'num = "4206"', output: '""', explain: "Every digit is even, so no odd substring exists." },
    { input: 'num = "35427"', output: '"35427"', explain: "The whole number is already odd." },
  ],
  predict: [
    { input: 'num = "7"', output: '"7"', why: "A single odd digit." },
    { input: 'num = "10"', output: '"1"', why: "The rightmost odd digit is the 1, so the prefix \"1\" is the answer." },
    { input: 'num = "2468"', output: '""', why: "No odd digit anywhere." },
  ],
  edgeCases: ["No odd digit → \"\"", "Whole string already odd", "Single digit", "Very long input (10⁵ digits — can't parse to a Number)"],
  hints: [
    "What decides whether a number is odd? Which single digit do you need to look at?",
    "Among substrings that end at the same index, which one is the largest? (No leading zeros in num.)",
    "Scan from the right for the first odd digit at index i. Return `num.slice(0, i + 1)`; if none, return `\"\"`.",
  ],
  approaches: [
    {
      name: "Check every substring",
      idea: "Generate every substring, keep the odd ones (last digit odd), and keep the largest — compare by length first, then lexicographically, since the numbers are too long for Number. Correct, but there are O(n²) substrings and each comparison costs O(n).",
      complexity: { time: "O(n³)", space: "O(n)", why: "n² substrings, each sliced and compared in O(n)." },
      code: `function largestOddNumber(num: string): string {
  let best = "";
  const bigger = (a: string, b: string) => a.length !== b.length ? a.length > b.length : a > b;
  for (let i = 0; i < num.length; i++) {
    for (let j = i; j < num.length; j++) {
      if (Number(num[j]) % 2 === 1) {
        const sub = num.slice(i, j + 1);
        if (bigger(sub, best)) best = sub;
      }
    }
  }
  return best;
}`,
    },
    {
      name: "Rightmost odd digit",
      idea: "Oddness depends only on the last digit. Among substrings ending at index i, the longest one — starting at index 0 — is the largest, because num has no leading zeros. So the answer is the prefix ending at the rightmost odd digit; scan from the right to find it.",
      complexity: { time: "O(n)", space: "O(1) extra", why: "One right-to-left scan; the slice is the output." },
      code: `function largestOddNumber(num: string): string {
  for (let i = num.length - 1; i >= 0; i--) {
    if ((num.charCodeAt(i) - 48) % 2 === 1) return num.slice(0, i + 1);
  }
  return "";
}`,
    },
  ],
  complexityTalk: `With 10⁵ digits, O(n³) is 10¹⁵ operations — hopeless — and even \`Number(num)\` fails because the value overflows a double. The point is a **math observation that collapses the search**: parity is the last digit, and a longer prefix is always larger. Once both facts are stated, there's exactly one candidate per end position, and the rightmost one wins.

Interviewers use this to see whether you reason about the structure of the answer before brute-forcing it.`,
  interview: {
    script: `"Two facts make this easy. A number is odd exactly when its last digit is odd. And among substrings ending at the same index, the one starting at index 0 is the largest, since there are no leading zeros and a longer number is bigger. So the answer is the prefix ending at the rightmost odd digit. I scan from the right, return num.slice(0, i + 1) at the first odd digit, and return the empty string if there isn't one. O(n) time, O(1) extra. I never convert to a Number, because 10⁵ digits would overflow."`,
    keywords: [
      { term: "Parity from the last digit", meaning: "Odd iff the last digit is odd." },
      { term: "Longest prefix is largest", meaning: "No leading zeros, so more digits means bigger." },
      { term: "Scan from the right", meaning: "Stop at the first odd digit." },
      { term: "No numeric conversion", meaning: "10⁵ digits don't fit in a double." },
    ],
    bonus: ["State both facts before coding — that's the whole solution.", "Mention why parsing to Number or even BigInt is unnecessary.", "Note the early return makes the best case O(1)."],
    mistakes: ["Parsing the whole string with Number or parseInt (precision loss)", "Returning the last odd digit alone instead of the prefix", "Scanning from the left and returning the first odd prefix (too short)"],
    followUps: [
      { q: "Largest even number instead?", a: "Same scan for the rightmost even digit, return the prefix up to it." },
      { q: "What if leading zeros were allowed?", a: "The prefix may start with zeros; strip them from the result, or start the prefix at the first non-zero digit." },
      { q: "Largest number divisible by 5?", a: "Divisibility by 5 also depends only on the last digit (0 or 5), so the same right-to-left scan works." },
    ],
  },
  starter: `function largestOddNumber(num: string): string {

}`,
  tests: [
    { args: ["52"], expected: "5" },
    { args: ["4206"], expected: "", label: "No odd digit" },
    { args: ["35427"], expected: "35427", label: "Already odd" },
    { args: ["7"], expected: "7", label: "Single digit" },
    { args: ["10"], expected: "1" },
    { args: ["2468"], expected: "" },
  ],
};

export default note;
