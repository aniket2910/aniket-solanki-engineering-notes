import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "jewels-and-stones",
  pattern: "Hash set membership",
  topics: ["Hash Table", "String"],
  companies: ["Amazon", "Google", "Microsoft", "Adobe", "Apple"],
  gist: "Turn the jewels into a Set so each stone is checked in O(1) — the classic swap of a nested loop for a lookup table.",
  statement: `Each character of \`stones\` is a stone you own, and \`jewels\` lists which kinds are precious. Count your precious stones. Upper and lower case are **different kinds**.`,
  constraints: ["1 ≤ jewels.length, stones.length ≤ 50", "Only English letters", "All characters of jewels are unique"],
  examples: [
    { input: 'jewels = "aA", stones = "aAAbbbb"', output: "3", explain: "One a and two A are jewels; the b's aren't." },
    { input: 'jewels = "z", stones = "ZZ"', output: "0", explain: "Case matters: Z isn't z." },
  ],
  predict: [
    { input: 'jewels = "abc", stones = "aabbcc"', output: "6", why: "Every stone is a jewel." },
    { input: 'jewels = "b", stones = "aaa"', output: "0", why: "No stone matches." },
    { input: 'jewels = "Aa", stones = "aaaA"', output: "4", why: "Both cases are jewels here, so all four count." },
  ],
  edgeCases: ["Case sensitivity (a ≠ A)", "No stone is a jewel → 0", "Every stone is a jewel", "Repeated stones each count"],
  hints: [
    "For each stone you ask one yes/no question. What's the cost of that question right now?",
    "Which data structure answers \"is this character in the jewel list?\" in O(1)?",
    "Put every jewel into a `Set`. Loop over the stones and count those where `set.has(stone)`.",
  ],
  approaches: [
    {
      name: "Nested loops",
      idea: "For each stone, scan the jewels string to see if it's there. Simple, but every stone pays a scan of the jewels.",
      complexity: { time: "O(j · s)", space: "O(1)", why: "Each of the s stones scans up to j jewels." },
      code: `function numJewelsInStones(jewels: string, stones: string): number {
  let count = 0;
  for (const stone of stones) {
    for (const jewel of jewels) {
      if (stone === jewel) {
        count++;
        break;
      }
    }
  }
  return count;
}`,
    },
    {
      name: "Set of jewels",
      idea: "Build a Set from the jewels once, then each stone is a single O(1) lookup. The alphabet is 52 letters, so the Set never holds more than 52 entries.",
      complexity: { time: "O(j + s)", space: "O(j)", why: "One pass to build the Set, one pass over the stones; the Set has at most 52 entries, so it's O(1) in alphabet terms." },
      code: `function numJewelsInStones(jewels: string, stones: string): number {
  const jewelSet = new Set(jewels);
  let count = 0;
  for (const stone of stones) {
    if (jewelSet.has(stone)) count++;
  }
  return count;
}`,
    },
  ],
  complexityTalk: `At 50 × 50 the nested loop is fine, so the interviewer is really asking whether you **reach for a hash set by reflex** when a loop repeats the same membership question. O(j · s) → O(j + s) is the general lesson: pay once to build a lookup table, then every query is O(1).

Mention that the Set is bounded by the alphabet (52 letters), which is why some answers call its space O(1). A boolean array indexed by char code is the same idea without hashing.`,
  interview: {
    script: `"The naive way checks each stone against every jewel, O(j times s). Since it's the same membership question over and over, I put the jewels in a Set first — O(j). Then I loop over the stones and count the ones the Set contains, each lookup O(1). Total O(j plus s) time and O(j) space, which is really bounded by the 52 letters. Case matters, and a Set of the raw characters handles that naturally."`,
    keywords: [
      { term: "Hash set", meaning: "O(1) average membership test." },
      { term: "Precompute a lookup", meaning: "Pay once, answer each query in O(1)." },
      { term: "Bounded alphabet", meaning: "52 letters, so the Set is effectively O(1) space." },
    ],
    bonus: ["Offer a 128-length boolean array as a no-hashing alternative.", "Note that case sensitivity falls out of using raw characters.", "Mention the general pattern: replace a repeated inner scan with a table."],
    mistakes: ["Lowercasing the input (breaks case sensitivity)", "Building the Set from stones instead of jewels", "Counting distinct jewel types instead of stones"],
    followUps: [
      { q: "Do it without a Set?", a: "Use a boolean array of size 128 indexed by `charCodeAt`. Same O(j + s), no hashing." },
      { q: "Count how many of each jewel you have?", a: "Use a Map from jewel to count and increment it for each matching stone." },
      { q: "What if jewels could repeat?", a: "Nothing changes — the Set removes duplicates." },
    ],
  },
  starter: `function numJewelsInStones(jewels: string, stones: string): number {

}`,
  tests: [
    { args: ["aA", "aAAbbbb"], expected: 3 },
    { args: ["z", "ZZ"], expected: 0, label: "Case sensitive" },
    { args: ["abc", "aabbcc"], expected: 6, label: "All jewels" },
    { args: ["b", "aaa"], expected: 0, label: "No jewels" },
    { args: ["Aa", "aaaA"], expected: 4 },
  ],
};

export default note;
