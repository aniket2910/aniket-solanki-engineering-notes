import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "sqrtx",
  pattern: "Binary search on the answer (last true)",
  topics: ["Math", "Binary Search"],
  companies: ["Amazon", "Microsoft", "Bloomberg", "Apple", "Google", "Meta", "Uber"],
  gist: "Search the answer range [0, x] for the largest k with k·k ≤ x — the first problem where there is no array to search.",
  statement: `Find the whole-number part of the square root of \`x\` (which is never negative): the largest integer whose square is not more than \`x\`. \`Math.sqrt\`, \`Math.pow\` and \`**\` are off limits.`,
  constraints: ["0 ≤ x ≤ 2³¹ − 1"],
  examples: [
    { input: "x = 4", output: "2" },
    { input: "x = 8", output: "2", explain: "√8 ≈ 2.828, rounded down to 2." },
  ],
  predict: [
    { input: "x = 0", output: "0", why: "The range collapses to [0, 0]." },
    { input: "x = 1", output: "1", why: "1·1 = 1 ≤ 1, and 2·2 = 4 > 1." },
    { input: "x = 2147483647", output: "46340", why: "46340² = 2,147,395,600 ≤ x and 46341² = 2,147,488,281 > x. In 32-bit languages mid·mid overflows here — compare mid ≤ x / mid instead." },
  ],
  edgeCases: ["x = 0 and x = 1", "Perfect squares", "Just below a perfect square (15 → 3)", "x = 2³¹ − 1 (overflow of mid·mid in typed languages)"],
  hints: [
    "The answer is some integer k between 0 and x. If k·k is too big, what do you know about every larger k?",
    "The condition k·k ≤ x is true for small k and false from some point on. You want the last k where it is still true.",
    "Binary search lo = 0, hi = x. If mid·mid ≤ x, record mid and go right (lo = mid + 1); otherwise hi = mid − 1. Return the recorded value.",
  ],
  approaches: [
    {
      name: "Count up",
      idea: "Try k = 1, 2, 3, … until k·k exceeds x; the answer is k − 1. Simple, but √x steps — about 46,000 at the top of the range.",
      complexity: { time: "O(√x)", space: "O(1)", why: "The loop stops once k passes √x." },
      code: `function mySqrt(x: number): number {
  let k = 0;
  while ((k + 1) * (k + 1) <= x) k++;
  return k;
}`,
    },
    {
      name: "Binary search on the answer",
      idea: "The predicate k·k ≤ x is monotonic: true, true, …, true, false, false. Binary search the range [0, x] for the last k where it holds. Each step either records mid as a candidate and searches higher, or discards mid and everything above it.",
      complexity: { time: "O(log x)", space: "O(1)", why: "The range [0, x] halves each step: at most 32 steps for a 32-bit x." },
      code: `function mySqrt(x: number): number {
  let lo = 0;
  let hi = x;
  let ans = 0;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (mid * mid <= x) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}`,
    },
  ],
  complexityTalk: `The brute force is O(√x) ≈ 46,000 steps — fast enough to pass, but the interviewer wants to see **binary search on the answer**: there's no array, only a range of candidate answers and a yes/no test that flips once. O(log x) is at most 32 iterations.

**Overflow:** in JavaScript, \`mid * mid\` is a double and is exact up to 2⁵³, so it's safe for x ≤ 2³¹. In Java/C++ with 32-bit ints it overflows; write \`mid <= x / mid\` or use a 64-bit type. Say this out loud even in JS.

**Newton's method** converges quadratically: \`r = (r + x / r) / 2\` starting from r = x, stopping when r·r ≤ x (with integer division). It's faster in practice; mention it as the bonus.`,
  interview: {
    script: `"The answer is an integer between 0 and x, and the test 'k squared is at most x' is true up to the answer and false after it — a monotonic predicate. So I binary search the answer range. lo is 0, hi is x. For each mid, if mid times mid is at most x, mid is a valid candidate, so I save it and look higher; otherwise I look lower. When the loop ends, the saved value is the largest valid k, which is the floor of the square root. That's O(log x) — at most 32 steps — and O(1) space. In a 32-bit language I'd compare mid against x divided by mid to avoid overflow. Newton's method is a faster alternative."`,
    keywords: [
      { term: "Binary search on the answer", meaning: "Search a range of candidate answers, not an array." },
      { term: "Monotonic predicate", meaning: "k·k ≤ x is true, then false — exactly one flip." },
      { term: "Last true", meaning: "Record mid when the test passes and keep searching right." },
      { term: "Newton's method", meaning: "r = (r + x/r) / 2, quadratic convergence." },
    ],
    bonus: ["Name the pattern: binary search on the answer.", "Address mid·mid overflow even in JS.", "Offer Newton's method as a faster alternative."],
    mistakes: ["Using Math.sqrt (disallowed)", "Returning lo instead of hi/ans (off by one)", "Overflow of mid·mid in 32-bit languages", "hi = x / 2 without handling x = 1 (answer 1 > 0)"],
    followUps: [
      { q: "Return the square root to 5 decimal places?", a: "Binary search on real numbers: loop a fixed number of times (say 50) or until hi − lo < 1e-6, moving lo or hi to mid." },
      { q: "Valid Perfect Square?", a: "Same search; return true if some mid has mid·mid === num exactly." },
      { q: "Koko Eating Bananas?", a: "Binary search on the answer again: speed k in [1, max pile], predicate 'can finish within h hours at speed k' is monotonic; find the first true." },
    ],
  },
  starter: `function mySqrt(x: number): number {

}`,
  tests: [
    { args: [4], expected: 2 },
    { args: [8], expected: 2, label: "Round down" },
    { args: [0], expected: 0, label: "Zero" },
    { args: [1], expected: 1, label: "One" },
    { args: [2147483647], expected: 46340, label: "Largest input" },
    { args: [15], expected: 3, label: "Just below a square" },
  ],
};

export default note;
