import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "guess-number-higher-or-lower",
  pattern: "Binary search against a hidden API",
  topics: ["Binary Search", "Interactive"],
  companies: ["Google", "Amazon", "Microsoft", "Bloomberg", "Meta"],
  gist: "Plain binary search, except the comparison comes from someone else's function — read its return codes carefully.",
  statement: `A secret number lies between \`1\` and \`n\`. You can call \`guess(num)\`, which returns:

- \`-1\` if your number is **too big**,
- \`1\` if your number is **too small**,
- \`0\` if you found it.

Return the secret number.`,
  constraints: ["1 ≤ n ≤ 2³¹ − 1", "1 ≤ pick ≤ n"],
  examples: [
    { input: "n = 10, pick = 6", output: "6" },
    { input: "n = 1, pick = 1", output: "1" },
    { input: "n = 2, pick = 1", output: "1" },
  ],
  predict: [
    { input: "n = 10, pick = 6 — the first guess", output: "guess(5) → 1", why: "mid = 5 is lower than the pick, so the API says 1 (go higher)." },
    { input: "n = 2147483647, pick = 2147483647 — how many guesses at most?", output: "31", why: "⌈log₂(2³¹)⌉ ≈ 31 halvings." },
    { input: "What does guess(num) = −1 mean?", output: "Your guess is too high — search left", why: "The sign describes the guess relative to the pick, which is easy to read backwards." },
  ],
  edgeCases: ["n = 1", "pick = 1 or pick = n", "n = 2³¹ − 1 (lo + hi overflows in 32-bit languages)"],
  hints: [
    "Each call to guess tells you more than right/wrong — it tells you which side the pick is on.",
    "This is binary search where the 'array' is 1..n and the comparison is the API call.",
    "lo = 1, hi = n. r = guess(mid): 0 → return mid; −1 (guess too high) → hi = mid − 1; 1 (too low) → lo = mid + 1. Use lo + (hi − lo) / 2.",
  ],
  approaches: [
    {
      name: "Guess every number",
      idea: "Call guess(1), guess(2), … until it returns 0. Up to n calls — two billion in the worst case.",
      complexity: { time: "O(n)", space: "O(1)", why: "Each number from 1 to the pick is tried once." },
      code: `function guessNumber(n: number): number {
  for (let i = 1; i <= n; i++) if (guess(i) === 0) return i;
  return -1;
}`,
    },
    {
      name: "Binary search",
      idea: "Keep the range [lo, hi] that must contain the pick. Guess the middle. The API's answer tells you which half to keep. The range halves every call.",
      complexity: { time: "O(log n)", space: "O(1)", why: "Each guess halves the range: at most about 31 calls for n = 2³¹ − 1." },
      code: `function guessNumber(n: number): number {
  let lo = 1;
  let hi = n;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const r = guess(mid);
    if (r === 0) return mid;
    if (r < 0) hi = mid - 1;
    else lo = mid + 1;
  }
  return -1;
}`,
    },
  ],
  complexityTalk: `The cost here is **API calls**, not CPU time — think of each guess as a network request. Linear guessing can take two billion calls; binary search takes at most about 31.

**Overflow:** \`(lo + hi) / 2\` with lo and hi near 2³¹ overflows in Java/C++. \`lo + (hi − lo) / 2\` never does. In JS numbers are doubles so it doesn't overflow, but write the safe form anyway and say why.

**Ternary search** (two probes, keep one third) sounds faster but costs 2 calls to cut the range to 1/3, i.e. log base √3 ≈ 1.73 — worse than binary search's 1 call per halving.`,
  interview: {
    script: `"This is binary search where the comparison is an API call. I keep lo at 1 and hi at n — the pick is always inside that range. I guess the middle, computed as lo plus half the gap so it can't overflow. If guess returns 0, that's the answer. If it returns minus one, my guess was too high, so hi becomes mid minus 1. If it returns 1, my guess was too low, so lo becomes mid plus 1. Each call halves the range, so it's O(log n) calls — about 31 for the largest n — and O(1) space."`,
    keywords: [
      { term: "Interactive / hidden API", meaning: "The comparison is a function you call, not an array read." },
      { term: "Overflow-safe midpoint", meaning: "lo + (hi − lo) / 2." },
      { term: "Minimise calls", meaning: "Each call is the expensive unit; log₂ n of them." },
    ],
    bonus: ["Restate the API's return codes before coding.", "Explain why ternary search is worse.", "Mention overflow even though JS is safe."],
    mistakes: ["Reading −1 as 'pick is lower than my guess, go right' (backwards)", "(lo + hi) / 2 overflow in typed languages", "Calling guess(mid) twice per iteration", "Forgetting Math.floor in JS"],
    followUps: [
      { q: "Guess Number Higher or Lower II (minimise the money paid in the worst case)?", a: "Interval DP: cost[i][j] = min over k of k + max(cost[i][k−1], cost[k+1][j]). O(n³)." },
      { q: "What if the answers can lie once?", a: "Harder (Ulam's game). You need extra guesses to re-verify; the plain binary search can be fooled." },
      { q: "First Bad Version?", a: "Same structure, but the predicate is boolean and you need the first true, so keep a candidate and search left." },
    ],
  },
  starter: `/**
 * The guess API is already defined for you.
 * @return -1 if num is higher than the picked number
 *          1 if num is lower than the picked number
 *          0 if num is equal to the picked number
 * declare function guess(num: number): number
 */
function guessNumber(n: number): number {

}`,
  tests: [
    { args: [10, 6], expected: 6 },
    { args: [1, 1], expected: 1, label: "n = 1" },
    { args: [2, 1], expected: 1, label: "Pick is the smallest" },
    { args: [2, 2], expected: 2, label: "Pick is the largest" },
    { args: [2147483647, 1], expected: 1, label: "Huge n, answer at the start" },
  ],
};

export default note;
