import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "first-bad-version",
  pattern: "Binary search for the first true (lower bound)",
  topics: ["Binary Search", "Interactive"],
  companies: ["Meta", "Amazon", "Microsoft", "Google", "LinkedIn", "Apple", "Bloomberg"],
  gist: "Versions go good, good, …, bad, bad — find the boundary with the fewest API calls. This is `git bisect`.",
  statement: `Releases are numbered \`1\` to \`n\`. At some release a bug was introduced, and **every release after it has the bug too**.

\`isBadVersion(v)\` tells you whether release \`v\` has the bug. Find the release that introduced it, with as few calls as you can.`,
  constraints: ["1 ≤ bad ≤ n ≤ 2³¹ − 1"],
  examples: [
    { input: "n = 5, bad = 4", output: "4", explain: "isBadVersion(3) → false, isBadVersion(5) → true, isBadVersion(4) → true. So 4 is the first bad version." },
    { input: "n = 1, bad = 1", output: "1" },
  ],
  predict: [
    { input: "n = 5, bad = 1", output: "1", why: "Every version is bad; the search keeps moving hi left until it reaches 1." },
    { input: "n = 2, bad = 2", output: "2", why: "mid = 1 is good, so lo = 2 = hi." },
    { input: "Calls needed for n = 2³¹ − 1", output: "About 31", why: "One call per halving." },
  ],
  edgeCases: ["bad = 1 (everything bad)", "bad = n (only the last)", "n = 1", "n = 2³¹ − 1 (overflow of lo + hi in 32-bit languages)"],
  hints: [
    "If version mid is bad, could the first bad version be after mid?",
    "If mid is bad, the answer is mid or something to its left — so don't throw mid away. If mid is good, the answer is strictly to its right.",
    "lo = 1, hi = n, loop while lo < hi: bad → hi = mid; good → lo = mid + 1. When lo === hi, that's the first bad version.",
  ],
  approaches: [
    {
      name: "Check every version",
      idea: "Call isBadVersion(1), (2), … and return the first true. Up to n calls — far too many for n near 2³¹.",
      complexity: { time: "O(n)", space: "O(1)", why: "One API call per version until the first bad one." },
      code: `function firstBadVersion(n: number): number {
  for (let v = 1; v <= n; v++) if (isBadVersion(v)) return v;
  return n;
}`,
    },
    {
      name: "Binary search for the first true",
      idea: "isBadVersion is false, false, …, true, true. Keep [lo, hi] such that the first bad version is always inside. A bad mid could be the answer, so hi = mid (keep it); a good mid can't, so lo = mid + 1. When the range is a single version, it's the answer.",
      complexity: { time: "O(log n)", space: "O(1)", why: "The range halves each call: at most about 31 calls." },
      code: `function firstBadVersion(n: number): number {
  let lo = 1;
  let hi = n;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (isBadVersion(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}`,
    },
  ],
  complexityTalk: `As with Guess Number, the cost is **API calls** (each could be a full build and test run). Linear is up to n calls; binary search is ⌈log₂ n⌉.

**The template matters.** This is the "first true" or **lower-bound** form: \`while (lo < hi)\`, \`hi = mid\` on true, \`lo = mid + 1\` on false. It terminates because mid is always strictly less than hi (floor), so \`hi = mid\` shrinks the range, and \`lo = mid + 1\` always moves forward.

Mixing templates causes the classic bugs: \`while (lo <= hi)\` with \`hi = mid\` loops forever when lo === hi.

**Overflow:** this exact problem is the textbook place where \`(lo + hi) / 2\` overflows in Java, since n can be 2³¹ − 1.`,
  interview: {
    script: `"The versions are good up to some point and bad after it, so isBadVersion is a monotonic predicate and I binary search for the first true. I keep lo at 1 and hi at n, with the invariant that the first bad version is always between them. If mid is bad, mid might be the first, so hi becomes mid — I keep it. If mid is good, the answer is strictly after it, so lo becomes mid plus 1. I loop while lo is less than hi; when they meet, that's the first bad version. Midpoint is lo plus half the gap to avoid overflow. O(log n) calls — about 31 at most — and O(1) space. This is exactly what git bisect does."`,
    keywords: [
      { term: "Lower bound / first true", meaning: "Find the leftmost position where the predicate holds." },
      { term: "hi = mid (keep the candidate)", meaning: "A true mid might be the answer." },
      { term: "while (lo < hi)", meaning: "Ends with lo === hi = the answer; no extra variable." },
      { term: "git bisect", meaning: "Real-world binary search over commits." },
    ],
    bonus: ["Name the lower-bound template and its termination argument.", "Mention git bisect.", "Mention overflow — this is the problem where it bites in Java."],
    mistakes: ["hi = mid − 1 on a bad mid (can skip the answer)", "while (lo <= hi) with hi = mid (infinite loop)", "(lo + hi) / 2 overflow", "Calling isBadVersion(mid) twice"],
    followUps: [
      { q: "What if isBadVersion were very expensive and you could run calls in parallel?", a: "k-ary search: test k − 1 evenly spaced versions at once and keep the segment containing the boundary; log base k rounds." },
      { q: "Search Insert Position?", a: "Same template with predicate nums[i] ≥ target, and hi = n (the answer can be past the end)." },
      { q: "Find the last good version?", a: "First bad − 1, or search for the last false directly." },
    ],
  },
  starter: `/**
 * The isBadVersion API is already defined for you.
 * declare function isBadVersion(version: number): boolean
 */
function firstBadVersion(n: number): number {

}`,
  tests: [
    { args: [5, 4], expected: 4 },
    { args: [1, 1], expected: 1, label: "n = 1" },
    { args: [5, 1], expected: 1, label: "Everything bad" },
    { args: [2, 2], expected: 2, label: "Only the last is bad" },
    { args: [2147483647, 1], expected: 1, label: "Huge n, answer at the start" },
  ],
};

export default note;
