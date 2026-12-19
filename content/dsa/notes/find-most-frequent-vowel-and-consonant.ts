import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "find-most-frequent-vowel-and-consonant",
  pattern: "Frequency array + max scan",
  topics: ["String", "Hash Table", "Counting"],
  companies: ["Amazon", "Microsoft"],
  gist: "Count every letter case-insensitively into an array of 26, then scan it in alphabetical order so ties resolve themselves.",
  statement: `Given a string \`s\`, find the **most frequent vowel** and the **most frequent consonant** in it.

- Ignore digits, spaces and punctuation; only letters count.
- Counting is **case-insensitive** (\`"A"\` and \`"a"\` are the same letter); report the letter in lowercase.
- On a tie, pick the letter that comes **first alphabetically**.
- Vowels are a, e, i, o, u. Every other letter is a consonant.

Return \`{ vowel, consonant }\`, where each is \`{ char, count }\`, or \`null\` if no letter of that kind appears.`,
  constraints: ["0 ≤ s.length ≤ 10⁵", "s has letters, digits, spaces and punctuation"],
  examples: [
    { input: 's = "Hello World!!!"', output: '{ vowel: { char: "o", count: 2 }, consonant: { char: "l", count: 3 } }', explain: "Vowels: e×1, o×2. Consonants: h, w, r, d ×1 and l×3." },
    { input: 's = "aae e  "', output: '{ vowel: { char: "a", count: 2 }, consonant: null }', explain: "a and e both appear twice; a wins the tie. No consonants." },
  ],
  predict: [
    { input: 's = "BbAa"', output: '{ vowel: { char: "a", count: 2 }, consonant: { char: "b", count: 2 } }', why: "Case-insensitive: B and b are the same letter." },
    { input: 's = "123 !!"', output: "{ vowel: null, consonant: null }", why: "No letters at all." },
    { input: 's = "zzyy"', output: '{ vowel: null, consonant: { char: "y", count: 2 } }', why: "y and z tie at 2; y is first alphabetically. (y is a consonant here.)" },
  ],
  edgeCases: ["No vowels or no consonants → null for that side", "Empty string", "Mixed case", "Ties (alphabetical order wins)", "Digits and punctuation must be skipped"],
  hints: [
    "Before finding a maximum you need counts. How many different letters can there be?",
    "If you look at the counts in alphabetical order, how does a tie get resolved without extra code?",
    "Lowercase each character; if it's a–z, bump `count[code − 97]`. Then scan 0…25, keeping the best vowel and best consonant with a strict `>` so the earlier letter keeps ties.",
  ],
  approaches: [
    {
      name: "Map of counts, then sort",
      idea: "Count letters in a Map, split the entries into vowels and consonants, and sort each list by count descending then letter ascending. Take the first of each. Correct, but sorting is more machinery than a max needs.",
      complexity: { time: "O(n + k log k)", space: "O(k)", why: "One pass to count; k ≤ 26 distinct letters to sort, so effectively O(n)." },
      code: `type CharFreq = { char: string; count: number } | null;

function findMostFrequent(s: string): { vowel: CharFreq; consonant: CharFreq } {
  const counts = new Map<string, number>();
  for (const raw of s) {
    const ch = raw.toLowerCase();
    if (ch >= "a" && ch <= "z") counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  const best = (keep: (c: string) => boolean): CharFreq => {
    const list = [...counts].filter(([c]) => keep(c));
    list.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    return list.length ? { char: list[0][0], count: list[0][1] } : null;
  };
  const isVowel = (c: string) => "aeiou".includes(c);
  return { vowel: best(isVowel), consonant: best((c) => !isVowel(c)) };
}`,
    },
    {
      name: "Array of 26 + one alphabetical scan",
      idea: "Count into a fixed array of 26. Scan indices 0 to 25 once, tracking the best vowel and the best consonant. Because the scan is alphabetical and the comparison is strict (>), an earlier letter keeps a tie automatically.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass over s, one pass over 26 slots; the array size doesn't grow with n." },
      code: `type CharFreq = { char: string; count: number } | null;

function findMostFrequent(s: string): { vowel: CharFreq; consonant: CharFreq } {
  const count = new Array(26).fill(0);
  for (const raw of s) {
    const code = raw.toLowerCase().charCodeAt(0) - 97;
    if (code >= 0 && code < 26) count[code]++;
  }
  let vowel: CharFreq = null;
  let consonant: CharFreq = null;
  for (let i = 0; i < 26; i++) {
    if (count[i] === 0) continue;
    const char = String.fromCharCode(97 + i);
    if ("aeiou".includes(char)) {
      if (!vowel || count[i] > vowel.count) vowel = { char, count: count[i] };
    } else if (!consonant || count[i] > consonant.count) {
      consonant = { char, count: count[i] };
    }
  }
  return { vowel, consonant };
}`,
    },
  ],
  complexityTalk: `Counting is O(n) and unavoidable — every character could change the answer. The interesting part is what happens **after** counting: the alphabet is 26 letters, so anything you do to the counts is O(1). Sorting 26 entries is fine; scanning them once is cleaner and makes the tie rule fall out of the scan order.

The interviewer is probing two habits: choosing a fixed-size array for a fixed alphabet (O(1) space), and handling the tie rule and the null case without special-case code.`,
  interview: {
    script: `"I count letters case-insensitively into an array of 26, skipping anything that isn't a–z after lowercasing. That's O(n). Then I scan the 26 slots in alphabetical order, keeping the best vowel and the best consonant. I only replace the current best on a strictly greater count, so on a tie the earlier letter stays — that's exactly the alphabetical tie-break. If a side never gets set it stays null. O(n) time, O(1) space because the array is fixed at 26."`,
    keywords: [
      { term: "Frequency array", meaning: "26 counters indexed by charCode − 97." },
      { term: "Case-insensitive counting", meaning: "Lowercase before indexing." },
      { term: "Stable tie-break by scan order", meaning: "Strict > keeps the earlier letter." },
      { term: "O(1) space", meaning: "The array doesn't grow with the input." },
    ],
    bonus: ["Explain why the strict comparison is the tie-break.", "Mention the Map version for Unicode letters.", "Note that y is treated as a consonant and confirm that with the interviewer."],
    mistakes: ["Counting 'A' and 'a' separately", "Using >= in the scan, which picks the later letter on ties", "Returning a count of 0 instead of null when a side has no letters", "Counting digits or punctuation as consonants"],
    followUps: [
      { q: "Return the top k letters overall?", a: "Sort the 26 (letter, count) pairs by count then letter and take k — still O(n) overall because 26 is constant." },
      { q: "Support any Unicode letters?", a: "Use a Map and a Unicode letter test like `/\\p{L}/u`; the vowel set needs to be defined for the language." },
      { q: "Stream of characters, answer at any moment?", a: "Keep the 26 counts and recompute the max on demand in O(26), or maintain the current max incrementally since counts only increase." },
    ],
  },
  starter: `type CharFreq = { char: string; count: number } | null;

function findMostFrequent(s: string): { vowel: CharFreq; consonant: CharFreq } {

}`,
};

export default note;
