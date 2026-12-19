import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "binary-search",
  title: "Binary search: predicates & boundaries",
  why: "All ten Binary Search problems are one idea — find where a yes/no test flips — applied to arrays, answer ranges, hidden APIs and slopes. One template, used correctly, removes almost every off-by-one bug.",
  minutes: 9,
  sections: [
    {
      heading: "What binary search really needs",
      body: `Binary search is usually taught as "find a value in a sorted array". The more useful view: **find the boundary of a monotonic predicate**.

A predicate \`P(i)\` is monotonic if it is false, false, …, false, true, true, …, true over the search range — it flips at most once. Binary search finds the first true in O(log n), because one test at mid tells you which side of the flip mid is on.

| Problem | Search range | Predicate P(i) |
| :--- | :--- | :--- |
| First Bad Version | versions 1..n | isBadVersion(i) |
| Find First & Last Position | indexes 0..n | nums[i] ≥ target |
| Square Root of X | answers 0..x | i·i > x (answer = first true − 1) |
| Find Minimum in Rotated Array | indexes | nums[i] ≤ nums[n − 1] |
| Peak in a Mountain Array | indexes | arr[i] > arr[i + 1] |
| Single Element in a Sorted Array | even indexes | nums[i] ≠ nums[i + 1] |
| Find k Closest Elements | window starts 0..n − k | x − arr[i] ≤ arr[i + k] − x |

**Sorted input is not required.** Find Peak Element works on an unsorted array, because "rising at mid" guarantees a peak to the right.`,
    },
    {
      heading: "Template A — exact match (lo <= hi)",
      body: `Use it when you're looking for one specific value and can stop as soon as you find it.

\`\`\`ts
let lo = 0, hi = n - 1;          // inclusive window
while (lo <= hi) {
  const mid = lo + Math.floor((hi - lo) / 2);
  if (nums[mid] === target) return mid;
  if (nums[mid] < target) lo = mid + 1;
  else hi = mid - 1;
}
return -1;
\`\`\`

Both moves skip mid (\`mid ± 1\`), so the window always shrinks. Used by **Binary Search**, **Guess Number Higher or Lower** (the API returns the comparison) and **Search in Rotated Sorted Array**.

To find the *last true* with this template, record mid as a candidate and keep going: **Square Root of X** saves mid whenever mid·mid ≤ x and moves right.`,
    },
    {
      heading: "Template B — first true (lo < hi, hi = mid)",
      body: `Use it when the answer is a boundary and mid might *be* the answer.

\`\`\`ts
let lo = 0, hi = n - 1;          // or hi = n if "past the end" is possible
while (lo < hi) {
  const mid = lo + Math.floor((hi - lo) / 2);
  if (P(mid)) hi = mid;          // mid could be the answer: keep it
  else lo = mid + 1;             // mid is definitely not: skip it
}
return lo;                       // lo === hi === first true
\`\`\`

**Why it terminates:** floor makes mid < hi, so \`hi = mid\` shrinks the window, and \`lo = mid + 1\` always moves forward. It also means \`mid + 1\` is always a valid index — which is why the slope problems can read \`nums[mid + 1]\` safely.

Used by **First Bad Version**, **Find Minimum in Rotated Sorted Array**, **Find Peak Element**, **Peak Index in a Mountain Array**, **Single Element in a Sorted Array**, **Find k Closest Elements** and the lower bound in **Find First and Last Position**.

**Never mix templates:** \`while (lo <= hi)\` with \`hi = mid\` loops forever when lo === hi.`,
    },
    {
      heading: "Pattern — Binary search on the answer",
      body: `When there's no array, search the range of possible answers. Ask: "if the answer were k, could I check it quickly, and does the check flip once?"

**Square Root of X:** the answer is in [0, x]; "k·k ≤ x" is true up to √x and false after. O(log x), at most 32 steps.

The same move solves Koko Eating Bananas (smallest speed that finishes in h hours), Capacity to Ship Packages, Split Array Largest Sum and Aggressive Cows: pick a range, write \`canDo(k)\`, find the first k where it's true. Total cost is O(log(range) × cost of canDo).`,
    },
    {
      heading: "Pattern — Half-sorted and slope searches",
      body: `Some arrays aren't fully sorted but still tell you which half to keep.

- **Rotated arrays:** at any mid, at least one of [lo, mid] or [mid, hi] has no drop, so it's sorted. **Search in Rotated Sorted Array** checks whether the target lies in the sorted half's range. **Find Minimum** compares nums[mid] with nums[hi]: greater means the drop (and the minimum) is to the right.
- **Slopes:** compare nums[mid] with nums[mid + 1]. Rising → a peak is to the right (the edge is −∞). **Find Peak Element** and **Peak Index in a Mountain Array** are the same four lines.
- **Parity:** in **Single Element in a Sorted Array**, pairs start at even indexes until the single element, then at odd ones. Check alignment at an even mid.

**Duplicates break half-sorted logic:** when nums[lo] === nums[mid] === nums[hi], you can't tell which side is sorted, so the worst case becomes O(n).`,
    },
    {
      heading: "The bugs to say out loud",
      body: `- **Overflow:** \`(lo + hi) / 2\` overflows 32-bit ints when both are near 2³¹ (it sat in Java's library for years). Write \`lo + (hi − lo) / 2\`. JS numbers don't overflow here, but say it.
- **Floor in JS:** \`(lo + hi) / 2\` is fractional; wrap it in \`Math.floor\`.
- **Inclusive vs exclusive hi:** \`hi = n − 1\` with \`<=\`; \`hi = n\` when the answer can be "past the end" (lower bound, insert position).
- **Off-by-one on the boundary:** decide before coding whether you want the first true or the last false, and whether mid can be the answer.
- **Expanding linearly after a match** is O(n) in the worst case — use two boundary searches instead (**Find First and Last Position**).

**Sanity check:** run the template on a one- and two-element input before calling it done. Almost every infinite loop shows up there.`,
    },
  ],
  keywords: [
    { term: "Monotonic predicate", meaning: "A test that flips from false to true once over the search range." },
    { term: "Lower bound / first true", meaning: "Leftmost index where the predicate holds (bisect_left)." },
    { term: "Binary search on the answer", meaning: "Search a range of candidate answers with a feasibility check." },
    { term: "Loop invariant", meaning: "\"If an answer exists, it's inside [lo, hi]\" — true before and after each step." },
    { term: "Overflow-safe midpoint", meaning: "lo + (hi − lo) / 2." },
  ],
  bonus: [
    "Phrase every problem as 'find where this predicate flips' before coding.",
    "Name the template (exact match vs first true) and why mid is or isn't kept.",
    "Mention binary search on the answer for optimisation problems.",
    "Point out where duplicates degrade the worst case to O(n).",
  ],
  questions: [
    { q: "Does binary search require sorted input?", a: "No — it requires a monotonic predicate, so a single test at mid tells you which half holds the answer. Find Peak Element is the classic unsorted example." },
    { q: "When do you use `hi = mid` versus `hi = mid − 1`?", a: "`hi = mid` when mid might be the answer (first-true searches, loop `lo < hi`). `hi = mid − 1` when mid has been checked and ruled out (exact match, loop `lo <= hi`)." },
    { q: "Why `lo + (hi − lo) / 2`?", a: "lo + hi can overflow a 32-bit integer when both are large. The difference can't. In JS it's about habit and clarity rather than correctness." },
    { q: "What is binary search on the answer?", a: "Searching the range of possible answers rather than an array: pick k, check feasibility in O(f), and keep the half that can still contain the best k. Total O(f · log range)." },
    { q: "Why does a rotated array with duplicates become O(n)?", a: "If nums[lo], nums[mid] and nums[hi] are all equal, nothing tells you which half is sorted, so you can only shrink by one element at a time." },
  ],
  recap: [
    "Binary search finds where a monotonic yes/no test flips — sortedness is one way to get that, not a requirement.",
    "Exact match: lo <= hi, move to mid ± 1, return on equality.",
    "First true: lo < hi, true → hi = mid, false → lo = mid + 1, answer is lo.",
    "No array? Search the answer range with a feasibility check (sqrt, Koko, ship capacity).",
    "Rotated → one half is sorted; slopes → walk uphill; parity → pairs shift after the single element.",
  ],
};

export default note;
