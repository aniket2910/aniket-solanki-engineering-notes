import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "decode-ways",
  pattern: "1D linear DP with validity checks",
  topics: ["String", "Dynamic Programming"],
  companies: ["Meta", "Amazon", "Google", "Microsoft", "Uber", "Bloomberg", "Goldman Sachs", "Cisco"],
  gist: "Climbing Stairs where each 1-step and 2-step must be a valid code: one digit 1–9, or two digits 10–26. Zeros are the whole difficulty.",
  statement: `A message of letters was encoded with \`'A' → "1"\`, \`'B' → "2"\`, …, \`'Z' → "26"\`.

Given a string \`s\` of digits, return the **number of ways to decode** it. A code with a leading zero (like \`"06"\`) is invalid. Return \`0\` if there is no valid decoding.`,
  constraints: ["1 ≤ s.length ≤ 100", "s contains only digits, possibly with leading zeros"],
  examples: [
    { input: 's = "12"', output: "2", explain: '"AB" (1 2) or "L" (12).' },
    { input: 's = "226"', output: "3", explain: '"BZ" (2 26), "VF" (22 6), "BBF" (2 2 6).' },
    { input: 's = "06"', output: "0", explain: '"06" is not "6", and "0" alone maps to nothing.' },
  ],
  predict: [
    { input: 's = "10"', output: "1", why: 'Only "J" (10). The 0 cannot stand alone.' },
    { input: 's = "27"', output: "1", why: '27 > 26, so only "2" "7".' },
    { input: 's = "100"', output: "0", why: '"10" then "0", or "1" then "00": the last 0 can never be decoded.' },
  ],
  edgeCases: ["Leading '0' → 0", "'0' after 3–9 ('30') → 0", "'10' and '20' (the 0 must pair)", "Values 27–99 are single-digit only", "Long strings of 1s and 2s (Fibonacci growth)"],
  hints: [
    "Think of it as climbing stairs: you consume one digit or two digits at a time. When is each move allowed?",
    "One digit is valid if it isn't '0'. Two digits are valid if they form 10..26. ways(i) = (one valid ? ways(i − 1) : 0) + (two valid ? ways(i − 2) : 0).",
    "dp[0] = 1 (empty prefix). For i from 1 to n: check s[i − 1] and s[i − 2..i − 1]. Only two previous values are read, so roll two variables.",
  ],
  approaches: [
    {
      name: "Plain recursion",
      idea: "From position i, take one digit if it isn't '0', and take two digits if they form 10..26. Sum the ways from the remaining suffix. Exponential on strings like '1111…'.",
      complexity: { time: "O(2ⁿ)", space: "O(n)", why: "Two branches per position, depth n." },
      code: `function numDecodings(s: string): number {
  const ways = (i: number): number => {
    if (i === s.length) return 1;
    if (s[i] === "0") return 0;
    let total = ways(i + 1);
    if (i + 1 < s.length && Number(s.slice(i, i + 2)) <= 26) total += ways(i + 2);
    return total;
  };
  return ways(0);
}`,
    },
    {
      name: "Memoization",
      idea: "Cache ways(i) for each suffix start.",
      complexity: { time: "O(n)", space: "O(n)", why: "n + 1 suffixes, O(1) each." },
      code: `function numDecodings(s: string): number {
  const memo = new Array<number>(s.length + 1).fill(-1);
  const ways = (i: number): number => {
    if (i === s.length) return 1;
    if (s[i] === "0") return 0;
    if (memo[i] !== -1) return memo[i];
    let total = ways(i + 1);
    if (i + 1 < s.length && Number(s.slice(i, i + 2)) <= 26) total += ways(i + 2);
    return (memo[i] = total);
  };
  return ways(0);
}`,
    },
    {
      name: "Tabulation",
      idea: "dp[i] = ways to decode the first i characters. dp[0] = 1. A one-digit step is allowed if s[i − 1] ≠ '0'; a two-digit step if s[i − 2..i − 1] is 10..26.",
      complexity: { time: "O(n)", space: "O(n)", why: "One pass over n + 1 cells." },
      code: `function numDecodings(s: string): number {
  const n = s.length;
  const dp = new Array<number>(n + 1).fill(0);
  dp[0] = 1;
  for (let i = 1; i <= n; i++) {
    if (s[i - 1] !== "0") dp[i] += dp[i - 1];
    if (i >= 2) {
      const two = Number(s.slice(i - 2, i));
      if (two >= 10 && two <= 26) dp[i] += dp[i - 2];
    }
  }
  return dp[n];
}`,
    },
    {
      name: "Two rolling variables",
      idea: "dp[i] reads only dp[i − 1] and dp[i − 2]. Keep them as `prev1` and `prev2`.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass, two numbers." },
      code: `function numDecodings(s: string): number {
  let prev2 = 0; // dp[i - 2]
  let prev1 = 1; // dp[i - 1], starting with dp[0] = 1
  for (let i = 1; i <= s.length; i++) {
    let cur = s[i - 1] !== "0" ? prev1 : 0;
    if (i >= 2) {
      const two = (s.charCodeAt(i - 2) - 48) * 10 + (s.charCodeAt(i - 1) - 48);
      if (two >= 10 && two <= 26) cur += prev2;
    }
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
    },
  ],
  complexityTalk: `For n = 100 digits all '1', the number of decodings is Fibonacci(101) — over 5 × 10²⁰, so plain recursion is hopeless, while DP is 100 steps. (That value exceeds 2⁵³, so very long all-'1' inputs lose precision in a JS number; the LeetCode constraint guarantees the answer fits a 32-bit int.)

What is probed is **validity handling**: a step is not always allowed. The two rules — single digit ≠ '0', pair in 10..26 — and the base case dp[0] = 1 ("one way to decode nothing") are the whole problem. Get those right and it is Climbing Stairs.`,
  interview: {
    script: `"Let dp[i] be the number of ways to decode the first i characters, with dp[0] = 1 for the empty prefix. The last code is either one digit or two. One digit works if it isn't '0', contributing dp[i − 1]. Two digits work if they form a number from 10 to 26, contributing dp[i − 2]. So it's Climbing Stairs with conditions. A zero that can't pair with the previous digit makes everything after it 0. Only two previous values are read, so two variables: O(n) time, O(1) space."`,
    keywords: [
      { term: "dp[0] = 1", meaning: "One way to decode the empty prefix; anchors the sum." },
      { term: "Conditional transition", meaning: "Each step only counts if its code is valid." },
      { term: "10..26 window", meaning: "Two-digit codes; '0x' and '27+' are invalid." },
    ],
    bonus: ["List the zero cases: leading 0, '30', '00', and '10'/'20' which are fine.", "Tie it to Climbing Stairs explicitly.", "Mention Decode Ways II ('*' wildcards) as the harder variant."],
    mistakes: ["Treating '06' as 6", "Forgetting that '0' alone has no letter", "Using dp[0] = 0, which zeroes everything", "Comparing two-digit strings lexicographically ('3' < '26' is true as strings)"],
    followUps: [
      { q: "With '*' meaning any digit 1–9 (Decode Ways II)?", a: "Same DP, but each step multiplies by how many digits the wildcard can be: '*' alone → 9, '1*' → 9, '2*' → 6, '**' → 15. Take results mod 10⁹ + 7." },
      { q: "Return all the decodings?", a: "Backtracking over the same choices; output size can be exponential, so the DP count is the efficient answer." },
    ],
  },
  starter: `function numDecodings(s: string): number {

}`,
  tests: [
    { args: ["12"], expected: 2 },
    { args: ["226"], expected: 3 },
    { args: ["06"], expected: 0, label: "Leading zero" },
    { args: ["10"], expected: 1, label: "Zero must pair" },
    { args: ["100"], expected: 0, label: "Unpairable zero" },
    { args: ["11106"], expected: 2 },
  ],
};

export default note;
