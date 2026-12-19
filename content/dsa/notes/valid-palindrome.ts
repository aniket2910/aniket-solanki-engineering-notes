import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "valid-palindrome",
  pattern: "Two pointers, skip what doesn't count",
  topics: ["String", "Two Pointers"],
  companies: ["Meta", "Amazon", "Microsoft", "Google", "Apple", "Bloomberg", "Uber"],
  gist: "Compare from both ends inward, skipping anything that isn't a letter or digit and ignoring case — no cleaned copy needed.",
  statement: `Drop everything from \`s\` except letters and digits, and ignore upper and lower case. Does what remains read the **same from both ends**? Return \`true\` or \`false\`.`,
  constraints: ["1 ≤ s.length ≤ 2 × 10⁵", "s consists of printable ASCII characters"],
  examples: [
    { input: 's = "A man, a plan, a canal: Panama"', output: "true", explain: 'Cleaned: "amanaplanacanalpanama".' },
    { input: 's = "race a car"', output: "false", explain: 'Cleaned: "raceacar" is not a palindrome.' },
    { input: 's = " "', output: "true", explain: "Nothing is left after cleaning; an empty string is a palindrome." },
  ],
  predict: [
    { input: 's = "0P"', output: "false", why: "Digits count: '0' ≠ 'p'. A classic trap for solutions that only keep letters." },
    { input: 's = ".,"', output: "true", why: "No alphanumerics at all: empty, so a palindrome." },
    { input: 's = "ab_a"', output: "true", why: "Underscore isn't alphanumeric; \"aba\" is a palindrome." },
  ],
  edgeCases: ["Only punctuation/spaces → true", "Digits mixed with letters (\"0P\")", "Mixed case", "Single character", "Underscore (not alphanumeric)"],
  hints: [
    "The simple version cleans the string and compares it to its reverse. What does that cost in memory?",
    "Can you compare the cleaned string without building it? Where would the two characters you compare first be?",
    "Pointers `i = 0`, `j = n − 1`. Move `i` right past non-alphanumerics, `j` left past them, compare lowercased characters, return false on a mismatch, then step both inward.",
  ],
  approaches: [
    {
      name: "Clean, reverse, compare",
      idea: "Lowercase the string, strip everything that isn't a–z or 0–9, and compare it with its reverse. Clear and correct, but it builds two extra strings of length up to n.",
      complexity: { time: "O(n)", space: "O(n)", why: "The cleaned copy and its reverse are both O(n)." },
      code: `function isPalindrome(s: string): boolean {
  const cleaned = s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return cleaned === cleaned.split("").reverse().join("");
}`,
    },
    {
      name: "Two pointers, skip in place",
      idea: "Walk one pointer from each end. Each pointer skips characters that aren't letters or digits. When both rest on alphanumerics, compare them lowercased; any mismatch means false. When they cross, every pair matched.",
      complexity: { time: "O(n)", space: "O(1)", why: "Each pointer moves only inward, so together they visit each character once; no copies." },
      code: `function isPalindrome(s: string): boolean {
  const isAlnum = (c: string) => (c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || (c >= "0" && c <= "9");
  let i = 0;
  let j = s.length - 1;
  while (i < j) {
    while (i < j && !isAlnum(s[i])) i++;
    while (i < j && !isAlnum(s[j])) j--;
    if (s[i].toLowerCase() !== s[j].toLowerCase()) return false;
    i++;
    j--;
  }
  return true;
}`,
    },
  ],
  complexityTalk: `Time is O(n) either way — every character may need to be checked. The interviewer is looking for **O(1) space**: 2 × 10⁵ characters means two extra 200 KB strings in the clean-and-reverse version, and the regex and reverse add constant-factor work too.

The two-pointer version also exits early on the first mismatch, which the copy version can't do — it pays for the full clean and reverse before comparing anything.`,
  interview: {
    script: `"The quick version lowercases, strips non-alphanumerics and compares with the reverse — O(n) time but O(n) extra space. To avoid the copies I use two pointers from the ends. Each one skips characters that aren't letters or digits, with an i < j guard so they can't cross. Then I compare the two characters lowercased; a mismatch returns false immediately. If the pointers meet, it's a palindrome. O(n) time, O(1) space."`,
    keywords: [
      { term: "Two pointers", meaning: "Compare mirrored characters from both ends." },
      { term: "Alphanumeric filter", meaning: "Letters and digits count; everything else is skipped." },
      { term: "Early exit", meaning: "Return false at the first mismatch." },
      { term: "O(1) space", meaning: "No cleaned copy is built." },
    ],
    bonus: ["Write an explicit isAlnum instead of a regex per character, and say why (speed, clarity).", "Mention the `\"0P\"` trap before coding.", "Bring up Valid Palindrome II (one deletion allowed) as the natural next step."],
    mistakes: ["Keeping only letters and dropping digits", "Forgetting the i < j guard in the skip loops (index out of range on all-punctuation input)", "Comparing without lowercasing", "Treating `_` as alphanumeric (\\w includes it)"],
    followUps: [
      { q: "Valid Palindrome II — may delete at most one character?", a: "Run the same two pointers; at the first mismatch, check whether s[i+1..j] or s[i..j−1] is a palindrome. O(n)." },
      { q: "Unicode letters (é, ß)?", a: "Use a Unicode-aware test like `/[\\p{L}\\p{N}]/u` and locale-aware lowercasing; ask the interviewer what counts." },
      { q: "Is a linked list a palindrome?", a: "Find the middle with slow/fast pointers, reverse the second half, compare, and restore." },
    ],
  },
  starter: `function isPalindrome(s: string): boolean {

}`,
  tests: [
    { args: ["A man, a plan, a canal: Panama"], expected: true },
    { args: ["race a car"], expected: false },
    { args: [" "], expected: true, label: "Only a space" },
    { args: ["0P"], expected: false, label: "Digit vs letter" },
    { args: [".,"], expected: true, label: "Only punctuation" },
    { args: ["ab_a"], expected: true, label: "Underscore skipped" },
  ],
};

export default note;
