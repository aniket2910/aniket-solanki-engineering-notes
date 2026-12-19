import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "reverse-words-in-a-string",
  pattern: "Scan words from the right (or reverse twice)",
  topics: ["String", "Two Pointers"],
  companies: ["Microsoft", "Amazon", "Meta", "Google", "Apple", "Bloomberg", "Walmart"],
  gist: "Collect the words while scanning from the right, skipping runs of spaces, and join them with single spaces. The in-place version reverses the whole buffer, then each word.",
  statement: `Given a string \`s\`, reverse the order of its **words**. A word is a run of non-space characters.

Return the words in reverse order joined by a **single space**, with no leading or trailing spaces — even if \`s\` has extra spaces between, before or after words.`,
  constraints: ["1 ≤ s.length ≤ 10⁴", "s has English letters, digits and spaces", "s has at least one word"],
  examples: [
    { input: 's = "the sky is blue"', output: '"blue is sky the"' },
    { input: 's = "  hello world  "', output: '"world hello"', explain: "Leading and trailing spaces are dropped." },
    { input: 's = "a good   example"', output: '"example good a"', explain: "Multiple spaces collapse to one." },
  ],
  predict: [
    { input: 's = "one"', output: '"one"', why: "A single word reversed is itself." },
    { input: 's = "   x   "', output: '"x"', why: "All the spaces go away." },
    { input: 's = "a b  c"', output: '"c b a"', why: "Words reverse; the letters inside each word don't." },
  ],
  edgeCases: ["Leading/trailing spaces", "Multiple spaces between words", "Single word", "Single character words"],
  hints: [
    "Splitting on a single space leaves empty strings. What would you need to filter?",
    "If you read the string from the right, in what order do the words appear?",
    "From `i = n − 1`: skip spaces; mark `end`; move left while not a space; push `s.slice(i + 1, end + 1)`. Join the pushed words with \" \".",
  ],
  approaches: [
    {
      name: "Trim, split, reverse, join",
      idea: "Trim the ends, split on runs of whitespace, reverse the array and join with single spaces. The idiomatic one-liner — say it first — but it hides several O(n) passes and allocations.",
      complexity: { time: "O(n)", space: "O(n)", why: "trim, split, reverse and join are each linear; the word array is O(n)." },
      code: `function reverseWords(s: string): string {
  return s.trim().split(/\\s+/).reverse().join(" ");
}`,
    },
    {
      name: "Right-to-left word scan",
      idea: "Walk from the end of the string. Skip spaces; when a word's last character is found, walk left to its first character, slice it out and collect it. Words come out already in reversed order, and extra spaces are never copied.",
      complexity: { time: "O(n)", space: "O(n)", why: "Each character is visited once; the output is O(n). (In-place on a mutable buffer: reverse all, then each word, for O(1) extra.)" },
      code: `function reverseWords(s: string): string {
  const words: string[] = [];
  let i = s.length - 1;
  while (i >= 0) {
    while (i >= 0 && s[i] === " ") i--;
    if (i < 0) break;
    const end = i;
    while (i >= 0 && s[i] !== " ") i--;
    words.push(s.slice(i + 1, end + 1));
  }
  return words.join(" ");
}`,
    },
  ],
  complexityTalk: `Every solution is O(n) time, and in JavaScript the output alone is O(n) space, so the interviewer isn't after a better Big-O here. They want to see you **handle the whitespace rules by hand** instead of leaning entirely on \`split(/\\s+/)\`, and they often ask the follow-up: "do it in place if the string were a mutable char array". The answer is the **reverse-twice trick**: reverse the whole buffer, then reverse each word, then compact the spaces — O(1) extra space.`,
  interview: {
    script: `"The one-liner is trim, split on whitespace, reverse, join — and I'd mention it. To show the mechanics, I scan from the right. I skip spaces, remember where a word ends, move left until a space or the start, and slice that word into a list. Because I'm reading right to left, the list is already in reversed order, so I join it with single spaces. Extra spaces never get copied. O(n) time and O(n) for the output. With a mutable char array I'd reverse the whole thing, then reverse each word, and compact spaces, for O(1) extra."`,
    keywords: [
      { term: "Right-to-left scan", meaning: "Words come out in reversed order naturally." },
      { term: "Reverse twice", meaning: "Reverse the whole buffer, then each word — in place." },
      { term: "Space compaction", meaning: "Collapse multiple spaces to one with a write pointer." },
    ],
    bonus: ["Give the one-liner and then the manual version.", "Describe the in-place reverse-twice trick for a char array.", "Mention `split(\" \")` leaves empty strings with multiple spaces."],
    mistakes: ["Using split(\" \") and keeping empty strings", "Reversing the letters of each word too", "Leaving a trailing space from building with +=", "Off-by-one in the slice bounds"],
    followUps: [
      { q: "Do it in place on a char array?", a: "Reverse the whole array, reverse each word, then compact with a write pointer so single spaces separate words; truncate the tail. O(1) extra." },
      { q: "Reverse Words in a String III (reverse letters in each word, keep order)?", a: "For each word, two-pointer swap its characters; spaces stay put." },
      { q: "What about tabs or newlines?", a: "Treat any whitespace as a separator: test with `/\\s/` instead of comparing to \" \"." },
    ],
  },
  starter: `function reverseWords(s: string): string {

}`,
  tests: [
    { args: ["the sky is blue"], expected: "blue is sky the" },
    { args: ["  hello world  "], expected: "world hello", label: "Leading and trailing spaces" },
    { args: ["a good   example"], expected: "example good a", label: "Multiple spaces" },
    { args: ["one"], expected: "one", label: "Single word" },
    { args: ["   x   "], expected: "x" },
  ],
};

export default note;
