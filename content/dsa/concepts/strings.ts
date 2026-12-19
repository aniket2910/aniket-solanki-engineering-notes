import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "strings",
  title: "Strings & character counting",
  why: "Every Strings problem in this section is one of six moves: count characters, walk two pointers, scan from the right, keep a balance or a stack, build a canonical key, or match a pattern. Name the move first and the code follows.",
  minutes: 9,
  sections: [
    {
      heading: "What a string costs in JavaScript",
      body: `A JavaScript string is an **immutable** sequence of UTF-16 code units. You can read \`s[i]\` in O(1), but you can't change it: every "edit" builds a new string.

| Operation | Cost | Note |
| :--- | :--- | :--- |
| \`s[i]\`, \`s.length\` | O(1) | random access like an array |
| \`s.slice(a, b)\`, \`s.substring\` | O(b − a) | copies the characters |
| \`a + b\` | O(len a + len b) | a new string every time |
| \`s.split("")\`, \`[...s]\` | O(n) | an array you *can* mutate |
| \`arr.join("")\` | O(total length) | one final build |
| \`s.includes(t)\`, \`indexOf\` | O(n · m) worst case | engines are fast in practice, but no guarantee |

**The point to say in an interview:** strings are immutable, so building a result with \`+=\` inside a loop can be O(n²) in the worst case. Collect the pieces in an array and \`join\` once. (V8 often optimises \`+=\` with ropes, but the array-and-join habit is the one interviewers recognise.)

When a problem says "in place" on a string (Reverse String II), convert to an array first: \`const arr = s.split("")\`.`,
    },
    {
      heading: "Move 1 — Count characters",
      body: `The most common string trick: replace "compare characters" with "compare counts".

\`\`\`ts
// Lowercase English letters only: a fixed array of 26 beats a Map.
const count = new Array(26).fill(0);
for (const ch of s) count[ch.charCodeAt(0) - 97]++;
\`\`\`

- **Fixed alphabet (26 letters):** an array of 26. O(1) space, because 26 doesn't grow with n.
- **Any characters (Unicode, mixed case):** a \`Map<string, number>\`.
- **Membership only:** a \`Set\` (Jewels and Stones).

Used by **Jewels and Stones**, **Find Most Frequent Vowel and Consonant**, **Valid Anagram**, **Sum of Beauty of All Substrings** and **Reorganize String**.`,
    },
    {
      heading: "Move 2 — Two pointers from both ends",
      body: `Start one pointer at the left, one at the right, and walk them toward each other. Each step settles one pair, so the scan is O(n) with O(1) extra space.

\`\`\`ts
let i = 0, j = s.length - 1;
while (i < j) {
  // skip, compare or swap s[i] and s[j]
  i++; j--;
}
\`\`\`

Used by **Valid Palindrome** (skip non-alphanumerics, compare lowercased) and **Reverse String II** (swap within each 2k block). **Reverse Words in a String** uses it twice: reverse everything, then reverse each word.`,
    },
    {
      heading: "Move 3 — Scan from the right",
      body: `When the answer is about the **end** of the string, start there and stop early instead of processing the whole input.

- **Length of Last Word:** skip trailing spaces, then count letters until the next space.
- **Largest Odd Number in a String:** a number is odd iff its last digit is odd, so find the rightmost odd digit and return the prefix up to it.

Both are O(n) worst case but usually touch only the tail, and neither needs \`split\` or \`trim\` (which allocate).`,
    },
    {
      heading: "Move 4 — A balance counter, or a stack when it nests",
      body: `For one kind of bracket (or two symbols that cancel), a single integer is enough: +1 for one side, −1 for the other.

- **Split a String in Balanced Strings:** count L as +1 and R as −1; every time the balance hits 0, one piece ends.
- **Minimum Add to Make Parentheses Valid:** track open brackets; an unmatched \`)\` costs one insertion, and whatever is still open at the end costs one each.

When the structure **nests and carries data** (a repeat count and a partial string), a counter isn't enough. Push the state you're in when you open a bracket and pop it when you close one.

- **Decode String:** on \`[\` push \`(currentString, repeatCount)\`; on \`]\` pop and set \`current = prev + current.repeat(k)\`.`,
    },
    {
      heading: "Move 5 — A canonical key",
      body: `To group or compare things that are "the same up to rearrangement", map each one to a **canonical form** and compare the forms.

- **Group Anagrams:** the key is the sorted word (\`"eat" → "aet"\`) or its 26-count signature (\`"1#0#0#…"\`). Words with equal keys go in the same bucket of a \`Map\`.
- **Isomorphic Strings:** the key is the "first-seen index" pattern: \`"egg" → [0, 1, 1]\`, \`"add" → [0, 1, 1]\`. Equal patterns mean an isomorphism exists. The two-map version checks the same thing letter by letter.
- **Longest Common Prefix:** after sorting the list, only the first and last strings need comparing.`,
    },
    {
      heading: "Move 6 — Build, simulate and match",
      body: `Some problems are just careful simulation: **Count and Say** reads the previous term as runs of equal digits and writes "count then digit". The skill is run-length encoding with an index loop and \`join\`.

**Reorganize String** is greedy on counts: if the most frequent letter appears more than ⌈n/2⌉ times, it's impossible; otherwise place it at even indices 0, 2, 4… and fill the rest in the remaining slots.

**Repeated String Match** is substring search: repeat \`a\` until it's at least as long as \`b\`, then try one more copy. \`includes\` is fine to say first; **KMP** (prefix function) or **Rabin–Karp** (rolling hash) make the search a guaranteed O(n + m).`,
    },
    {
      heading: "How to not get caught",
      body: `1. **Ask about the alphabet.** "Lowercase English only?" decides between an array of 26 and a Map, and whether \`charCodeAt(0) - 97\` is safe.
2. **Ask about case and spaces.** Valid Palindrome ignores both; Valid Anagram doesn't.
3. **Watch empty strings and leading/trailing/multiple spaces.** \`"  hello   world  ".split(" ")\` has empty strings in it; \`split(/\\s+/)\` after \`trim()\` doesn't.
4. **Say the cost of \`slice\`, \`+\` and \`includes\`.** They look O(1) in code but aren't.`,
    },
  ],
  keywords: [
    { term: "Immutable string", meaning: "Every edit builds a new string; use an array and join once." },
    { term: "Frequency array of 26", meaning: "O(1) space counts for a fixed lowercase alphabet." },
    { term: "Two pointers", meaning: "One from each end; each step settles a pair." },
    { term: "Balance counter", meaning: "+1 / −1 for matching symbols; a stack once it nests." },
    { term: "Canonical key", meaning: "Sorted word or count signature; equal keys mean the same group." },
    { term: "KMP / Rabin–Karp", meaning: "Substring search in guaranteed O(n + m)." },
  ],
  bonus: [
    "Say the alphabet assumption out loud before choosing an array of 26 over a Map.",
    "Mention that `+=` in a loop can be quadratic and that you'll join an array instead.",
    "For anagram keys, offer the O(k) count signature after the O(k log k) sorted key.",
    "Name KMP or Rabin–Karp when a problem reduces to substring search.",
  ],
  questions: [
    { q: "Why is an array of 26 counted as O(1) space?", a: "Its size depends on the alphabet, not on the input length. Doubling n doesn't change it, so it's constant extra space." },
    { q: "Why avoid `result += piece` in a loop?", a: "Strings are immutable, so each += can copy everything built so far — n appends cost O(n²) in the worst case. Pushing into an array and joining once is O(total length)." },
    { q: "When do you need a stack instead of a counter?", a: "When brackets nest and each level carries data you must restore — like Decode String's partial string and repeat count. A counter only knows depth, not what was at each depth." },
    { q: "How do you detect anagrams without sorting?", a: "Count characters: increment for one string, decrement for the other, and check every count is zero. O(n) time, O(1) space for a fixed alphabet." },
    { q: "What's the worst case of `s.includes(t)`?", a: "The language doesn't guarantee one; a naive search is O(n · m). KMP or Rabin–Karp guarantee O(n + m)." },
  ],
  recap: [
    "Strings are immutable: slice/+ copy; build with an array and join.",
    "Count with an array of 26 (fixed alphabet) or a Map (anything else).",
    "Two pointers from both ends for palindromes and reversals; scan from the right when the answer lives at the end.",
    "Counter for flat balance, stack once it nests (Decode String).",
    "Canonical keys group anagrams; greedy on counts reorganizes; KMP/Rabin–Karp for substring search.",
  ],
};

export default note;
