import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "isomorphic-strings",
  pattern: "Two-way character mapping",
  topics: ["Hash Table", "String"],
  companies: ["Amazon", "Google", "LinkedIn", "Microsoft", "Bloomberg", "Adobe"],
  gist: "A valid mapping must be a one-to-one function in both directions. Keep a map from s to t and one from t to s, and fail on the first conflict.",
  statement: `Can you turn \`s\` into \`t\` with a letter-for-letter code? The code must be consistent:

- a letter is always swapped for the same letter,
- two different letters never become the same one,
- a letter may stand for itself.

Return \`true\` if such a code exists.`,
  constraints: ["1 ≤ s.length ≤ 5 × 10⁴", "t.length === s.length", "s and t are any valid ASCII characters"],
  examples: [
    { input: 's = "egg", t = "add"', output: "true", explain: "e → a, g → d." },
    { input: 's = "foo", t = "bar"', output: "false", explain: "o would have to map to both a and r." },
    { input: 's = "paper", t = "title"', output: "true" },
  ],
  predict: [
    { input: 's = "badc", t = "baba"', output: "false", why: "b→b, a→a, then d→b clashes: b is already the image of b. Only a reverse check catches it." },
    { input: 's = "ab", t = "aa"', output: "false", why: "a and b can't both map to a." },
    { input: 's = "a", t = "z"', output: "true", why: "One character maps to one character." },
  ],
  edgeCases: ["Two characters mapping to one (\"ab\" → \"aa\")", "One character mapping to two (\"aa\" → \"ab\")", "Characters mapping to themselves", "Single character"],
  hints: [
    "Write down the mapping for \"egg\" → \"add\". What two rules could a pair of characters break?",
    "A map from s to t catches one rule. Which mistake does it miss? Try s = \"ab\", t = \"aa\".",
    "Keep `sToT` and `tToS`. For each i: if `sToT` has s[i] with a different value, or `tToS` has t[i] with a different value, return false; otherwise set both.",
  ],
  approaches: [
    {
      name: "Compare first-seen patterns",
      idea: "Replace each character with the index where it first appears: \"egg\" → [0, 1, 1], \"add\" → [0, 1, 1]. Two strings are isomorphic iff their patterns are equal. Clear, but builds two arrays and uses indexOf, which makes it quadratic.",
      complexity: { time: "O(n²)", space: "O(n)", why: "indexOf scans up to n characters for each of n positions; two pattern arrays of length n." },
      code: `function isIsomorphic(s: string, t: string): boolean {
  const pattern = (str: string) => [...str].map((ch) => str.indexOf(ch)).join(",");
  return pattern(s) === pattern(t);
}`,
    },
    {
      name: "Two maps, one pass",
      idea: "The mapping must be consistent from s to t and from t to s. Keep both maps; at each index, a stored mapping that disagrees with the current pair is a conflict. If the scan finishes, a bijection exists.",
      complexity: { time: "O(n)", space: "O(k)", why: "One pass with O(1) map operations; k ≤ 128 distinct ASCII characters, so O(1) in alphabet terms." },
      code: `function isIsomorphic(s: string, t: string): boolean {
  if (s.length !== t.length) return false;
  const sToT = new Map<string, string>();
  const tToS = new Map<string, string>();
  for (let i = 0; i < s.length; i++) {
    const a = s[i];
    const b = t[i];
    if (sToT.has(a) && sToT.get(a) !== b) return false;
    if (tToS.has(b) && tToS.get(b) !== a) return false;
    sToT.set(a, b);
    tToS.set(b, a);
  }
  return true;
}`,
    },
  ],
  complexityTalk: `With 5 × 10⁴ characters, the indexOf pattern version is up to 2.5 × 10⁹ steps in the worst case — too slow. The two-map version is a single O(n) pass. (The pattern idea can also be O(n) if first-seen indices are stored in a map, which is the same work as the two maps.)

The real probe is **correctness**: a single map catches "one character mapped to two" but not "two characters mapped to one". Interviewers often hand you \`"badc"\` / \`"baba"\` or \`"ab"\` / \`"aa"\` to see whether you check both directions.`,
  interview: {
    script: `"The replacement has to be a bijection: each s character goes to one t character, and no two s characters share a t character. One map only enforces the first rule, so I keep two — s to t and t to s. For each index, if either map already has an entry for the current character that disagrees with the current pair, I return false. Otherwise I record both directions. If I finish, it's isomorphic. O(n) time, and the maps are bounded by the 128 ASCII characters."`,
    keywords: [
      { term: "Bijection", meaning: "One-to-one in both directions." },
      { term: "Two maps", meaning: "s→t catches one-to-many; t→s catches many-to-one." },
      { term: "First-seen pattern", meaning: "Canonical form: egg → 0,1,1." },
    ],
    bonus: ["Give the \"ab\"/\"aa\" counterexample to show why one map isn't enough.", "Mention the canonical-pattern view and that it groups isomorphic strings.", "Use arrays of 256 instead of Maps for ASCII speed."],
    mistakes: ["Checking only s → t", "Comparing character counts (frequency profiles can match without a valid mapping)", "Using an object keyed by character without considering inherited keys like 'constructor'"],
    followUps: [
      { q: "Word Pattern: pattern \"abba\" vs \"dog cat cat dog\"?", a: "Same two-map check, with letters on one side and words on the other. Also check the word count equals the pattern length." },
      { q: "Group strings that are isomorphic to each other?", a: "Map each string to its first-seen pattern key and bucket by key in a Map, like Group Anagrams." },
      { q: "Can it be done with one map?", a: "Yes: keep the s→t map and a Set of t characters already used. A new s character whose target is already used is a conflict." },
    ],
  },
  starter: `function isIsomorphic(s: string, t: string): boolean {

}`,
  tests: [
    { args: ["egg", "add"], expected: true },
    { args: ["foo", "bar"], expected: false, label: "One-to-many" },
    { args: ["paper", "title"], expected: true },
    { args: ["badc", "baba"], expected: false, label: "Many-to-one (needs the reverse map)" },
    { args: ["ab", "aa"], expected: false },
    { args: ["a", "z"], expected: true, label: "Single character" },
  ],
};

export default note;
