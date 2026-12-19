import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "two-pointers-sliding-window",
  title: "Two pointers & sliding windows",
  why: "Every problem in this section turns an O(n²) pair or subarray search into O(n) by proving that one pointer never has to move backward. Learn the four shapes and the proof behind each.",
  minutes: 9,
  sections: [
    {
      heading: "The one idea: never move backward",
      body: `A brute force over pairs (i, j) or subarrays [i, j] is O(n²). Two-pointer techniques get O(n) because **each pointer only moves forward** (or only inward), so the total number of moves is at most 2n.

That only works when a move can be **justified**: some argument shows that every pair or window skipped could not have been the answer. Interviewers listen for that argument, not just the code.

| Shape | Pointers | Proof that skipping is safe | Problems |
| :--- | :--- | :--- | :--- |
| Opposite ends | l → … ← r | the moved element can't pair with anything left | Two Sum II, Container With Most Water, 3Sum, Trapping Rain Water |
| Same direction | i, j both → | greedy earliest match never loses | Is Subsequence, Find First Occurrence |
| Variable window | left, right → | a window that broke the rule stays broken if it grows | Longest Substring Without Repeating, Character Replacement |
| Fixed window | right, right − k → | each slide changes exactly two elements | Permutation in String, Sliding Window Maximum |

Two Sum (unsorted) is the exception that teaches the rule: without sorted order there is no safe move, so a **hash map** replaces the second pointer.`,
    },
    {
      heading: "Pattern 1 — Opposite-end pointers on sorted (or bounded) data",
      body: `Start at both ends and move one pointer inward each step.

\`\`\`ts
let l = 0, r = n - 1;
while (l < r) {
  const value = f(l, r);
  if (isAnswer(value)) return …;
  if (needBigger(value)) l++;
  else r--;
}
\`\`\`

- **Two Sum II:** sum too small → nums[l] is already paired with the biggest value, so it pairs with nothing: \`l++\`.
- **3Sum:** sort, fix i, run Two Sum II on the rest; skip duplicate values at i, l and r.
- **Container With Most Water:** the shorter wall caps the area; any narrower pair using it is worse, so move the shorter one.
- **Trapping Rain Water:** keep leftMax and rightMax; the side with the smaller max knows its water level exactly, so settle that side and move it.`,
    },
    {
      heading: "Pattern 2 — Same-direction pointers over two sequences",
      body: `One pointer per sequence, both only moving forward.

- **Is Subsequence:** j scans t; i advances on s only on a match. Matching the earliest occurrence leaves the most of t for the rest.
- **Find First Occurrence (strStr):** the brute force slides a window and compares, O(n·m) worst case. **KMP** keeps the text pointer moving forward only by precomputing, for the pattern, the longest proper prefix that is also a suffix; on a mismatch the pattern pointer falls back to that length instead of restarting.`,
    },
    {
      heading: "Pattern 3 — Variable-size sliding window",
      body: `Grow the window with \`right\` every step. When the window breaks its rule, shrink from \`left\` until it's valid again. Record the best valid window.

\`\`\`ts
let left = 0;
for (let right = 0; right < n; right++) {
  add(s[right]);
  while (!valid()) remove(s[left++]);
  best = Math.max(best, right - left + 1);
}
\`\`\`

- **Longest Substring Without Repeating:** rule = all characters distinct. With a last-seen map, left can **jump** to one past the previous copy (guard with \`prev >= left\`).
- **Longest Repeating Character Replacement:** rule = \`length − maxFreq ≤ k\`. Using \`if\` instead of \`while\` makes the window slide without shrinking, which is why a stale maxFreq is safe.

The template finds the **longest** valid window. For the **shortest** (Minimum Window Substring, Minimum Size Subarray Sum), shrink while the window is still valid and record inside the inner loop.`,
    },
    {
      heading: "Pattern 4 — Fixed-size window",
      body: `The window is always k wide. Each slide adds \`s[right]\` and removes \`s[right − k]\`, so the state must be updatable in O(1).

- **Permutation in String:** state = 26 letter counts plus a \`matches\` counter of how many letters agree. Anagram ⇔ equal counts.
- **Sliding Window Maximum:** a max can't be "un-added" from a plain counter, so keep a **monotonic decreasing deque** of indices. A new value evicts every smaller value behind it (they can never win again); the front expires when its index leaves the window. Each index enters and leaves once: amortised O(1).

In JavaScript, never use \`Array.shift()\` for the deque: it's O(n). Use a head index or a ring buffer.`,
    },
    {
      heading: "Choosing in the first minute",
      body: `- **Sorted input + pair/triplet sum** → opposite-end pointers.
- **Unsorted + pair sum, indices needed** → hash map of complements.
- **"Longest/shortest substring/subarray such that …"** → variable window.
- **"Every window of size k"** → fixed window; if the per-window answer is a max/min, monotonic deque.
- **"Is A inside B, order kept"** → same-direction pointers.

A window only works when the rule is **monotonic**: if [l, r] breaks it, so does every larger window with the same l. With negative numbers in a sum-based rule this fails, and the tool becomes prefix sums plus a hash map instead.`,
    },
  ],
  keywords: [
    { term: "Elimination argument", meaning: "Why a pointer move can't skip the answer." },
    { term: "Window invariant", meaning: "The rule every window [left, right] satisfies; say it out loud." },
    { term: "Amortised O(n)", meaning: "Each pointer moves at most n times in total, even if one step moves many." },
    { term: "Monotonic deque", meaning: "Keeps only candidates that can still be the window's max or min." },
    { term: "Frequency counts", meaning: "The O(1)-updatable state behind anagram and replacement windows." },
  ],
  bonus: [
    "State why each pointer move is safe before coding it.",
    "Point out when a window fails (negative numbers in a sum rule) and name prefix sums as the fallback.",
    "Flag Array.shift() as O(n) in a JS deque.",
  ],
  questions: [
    { q: "Why does Two Sum II need sorted input for two pointers?", a: "The move rule relies on order: if nums[l] + nums[r] is too small, nums[l] is already with the largest partner, so it can be discarded. Without order no such proof exists." },
    { q: "In Container With Most Water, why move the shorter wall?", a: "The shorter wall caps the height. Every other pair using it is narrower and no taller, so it can't beat the current area." },
    { q: "Variable window vs fixed window?", a: "Variable: the window size is the answer, grown on the right and shrunk on the left when a rule breaks. Fixed: the size is given, each slide adds one element and removes one." },
    { q: "Why is the monotonic deque O(n) when one step can pop many items?", a: "Each index is pushed once and popped at most once, so total pops ≤ n over the whole run." },
    { q: "When does the sliding window technique fail?", a: "When the validity rule isn't monotonic in window size, for example subarray sum = k with negative numbers. Use prefix sums and a hash map." },
  ],
  recap: [
    "Pointers only move forward, so O(n); each move must be justified.",
    "Opposite ends: Two Sum II, 3Sum, Container With Most Water, Trapping Rain Water.",
    "Same direction: Is Subsequence, strStr (KMP keeps the text pointer moving forward).",
    "Variable window: grow right, shrink left on a broken rule — Longest Substring, Character Replacement.",
    "Fixed window: counts (Permutation in String) or a monotonic deque (Sliding Window Maximum).",
  ],
};

export default note;
