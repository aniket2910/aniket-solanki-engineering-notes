import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "reverse-string-ii",
  pattern: "Two pointers inside fixed-size blocks",
  topics: ["String", "Two Pointers"],
  companies: ["Amazon", "Google", "Microsoft", "Adobe"],
  gist: "Jump through the string in steps of 2k and reverse the first k characters of each block with two pointers — the only trick is clamping the right end.",
  statement: `Walk through \`s\` in blocks of \`2k\` characters. In each block, flip the **first \`k\`** and leave the others alone. In a shorter last block, flip its first \`k\`, or everything if it has fewer than \`k\`.`,
  constraints: ["1 ≤ s.length ≤ 10⁴", "s has only lowercase English letters", "1 ≤ k ≤ 10⁴"],
  examples: [
    { input: 's = "abcdefg", k = 2', output: '"bacdfeg"', explain: 'Blocks "abcd" and "efg": reverse "ab" → "ba" and "ef" → "fe".' },
    { input: 's = "abcd", k = 2', output: '"bacd"' },
  ],
  predict: [
    { input: 's = "abc", k = 5', output: '"cba"', why: "Fewer than k characters left: reverse them all." },
    { input: 's = "abcdef", k = 1', output: '"abcdef"', why: "Reversing one character changes nothing." },
    { input: 's = "abcdefgh", k = 3', output: '"cbadefhg"', why: '"abc" → "cba", skip "def", then "gh" (fewer than k left) → "hg".' },
  ],
  edgeCases: ["k ≥ s.length (reverse everything)", "k = 1 (unchanged)", "Last block shorter than k", "Last block between k and 2k"],
  hints: [
    "Where does each block that gets reversed start? Write the start indices for k = 2.",
    "Strings are immutable. What should you turn the string into before swapping characters?",
    "Convert to an array. For `start = 0; start < n; start += 2k`, swap with `i = start`, `j = min(start + k − 1, n − 1)` moving inward. Join at the end.",
  ],
  approaches: [
    {
      name: "Slice, reverse and concatenate",
      idea: "Walk the string in steps of 2k. For each block, take the first k characters, reverse them with split/reverse/join, and append them plus the untouched next k. Readable, but it creates several temporary strings and arrays per block.",
      complexity: { time: "O(n)", space: "O(n)", why: "Every character is copied a constant number of times; temporaries and the result are O(n)." },
      code: `function reverseStr(s: string, k: number): string {
  const parts: string[] = [];
  for (let start = 0; start < s.length; start += 2 * k) {
    parts.push(s.slice(start, start + k).split("").reverse().join(""));
    parts.push(s.slice(start + k, start + 2 * k));
  }
  return parts.join("");
}`,
    },
    {
      name: "Char array + two-pointer swap per block",
      idea: "Turn the string into an array once. For every block start (0, 2k, 4k, …), set i to the start and j to the last index of the first k characters, clamped to the end of the string, and swap inward. Join once at the end.",
      complexity: { time: "O(n)", space: "O(n)", why: "Each character is swapped at most once; the array is required because JS strings are immutable (O(1) extra in a language with mutable strings)." },
      code: `function reverseStr(s: string, k: number): string {
  const chars = s.split("");
  for (let start = 0; start < chars.length; start += 2 * k) {
    let i = start;
    let j = Math.min(start + k - 1, chars.length - 1);
    while (i < j) {
      const tmp = chars[i];
      chars[i] = chars[j];
      chars[j] = tmp;
      i++;
      j--;
    }
  }
  return chars.join("");
}`,
    },
  ],
  complexityTalk: `Both versions are O(n); the difference is allocation and control. The slice version builds three temporary objects per block; the array version allocates once and swaps in place, which is what the problem is testing — the same two-pointer reversal as **Reverse String**, applied block by block.

Say plainly that the O(n) array is forced by JavaScript's immutable strings. In C++ or with a char array input it would be O(1) extra space.`,
  interview: {
    script: `"Strings are immutable in JS, so I convert to a char array first. Blocks that need reversing start at 0, 2k, 4k and so on. For each, the left pointer is the block start and the right pointer is start plus k minus one, clamped to the last index — that clamp handles the 'fewer than k left' rule. I swap inward until they meet, then join once at the end. Each character is touched at most once, so O(n) time, and O(n) space only for the array."`,
    keywords: [
      { term: "Two-pointer swap", meaning: "Reverse a range in place by swapping ends inward." },
      { term: "Clamp the right end", meaning: "min(start + k − 1, n − 1) handles the short last block." },
      { term: "Step by 2k", meaning: "Each loop iteration is one block." },
      { term: "Immutable strings", meaning: "Why the char array exists." },
    ],
    bonus: ["Point out the clamp covers both tail rules in one line.", "Mention the space would be O(1) with a mutable buffer.", "Reuse a shared `reverse(arr, i, j)` helper from Reverse String."],
    mistakes: ["Stepping by k instead of 2k", "Forgetting to clamp j, reading past the end", "Swapping characters on the string directly (no effect in JS)", "Building the result with += inside the loop"],
    followUps: [
      { q: "Reverse every k-group instead (no skipping)?", a: "Step by k instead of 2k; the swap code is unchanged." },
      { q: "Do it with O(1) extra space?", a: "Only possible if the input is a mutable array (like Reverse String's char[]). Then the same swaps work in place." },
      { q: "Reverse Nodes in k-Group on a linked list?", a: "Same block idea, but each block is reversed by pointer rewiring and reattached to the previous block's tail." },
    ],
  },
  starter: `function reverseStr(s: string, k: number): string {

}`,
  tests: [
    { args: ["abcdefg", 2], expected: "bacdfeg" },
    { args: ["abcd", 2], expected: "bacd" },
    { args: ["abc", 5], expected: "cba", label: "k larger than the string" },
    { args: ["abcdef", 1], expected: "abcdef", label: "k = 1" },
    { args: ["abcdefgh", 3], expected: "cbadefhg", label: "Short last block" },
  ],
};

export default note;
