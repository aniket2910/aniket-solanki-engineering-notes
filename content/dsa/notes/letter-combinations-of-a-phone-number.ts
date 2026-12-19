import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "letter-combinations-of-a-phone-number",
  pattern: "Backtracking: one level per digit, one branch per letter",
  topics: ["Hash Table", "String", "Backtracking"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Uber", "Apple", "Bloomberg", "Atlassian"],
  gist: "A cartesian product: each digit position chooses one of its 3 or 4 letters. Depth = number of digits, branching = letters per digit.",
  statement: `Old phone keypads put letters on the digits:

\`2: abc  3: def  4: ghi  5: jkl  6: mno  7: pqrs  8: tuv  9: wxyz\`

For a string of digits \`2\` to \`9\`, list **every word** you could be typing with one letter per digit. Any order is fine.`,
  constraints: ["0 ≤ digits.length ≤ 4", "digits[i] is a digit in the range ['2', '9']"],
  examples: [
    { input: 'digits = "23"', output: '["ad","ae","af","bd","be","bf","cd","ce","cf"]', explain: "3 letters × 3 letters = 9 strings." },
    { input: 'digits = ""', output: "[]", explain: "No digits means no combinations — not [\"\"]." },
  ],
  predict: [
    { input: 'digits = "2"', output: '["a","b","c"]', why: "One level, three branches." },
    { input: 'digits = "79" — how many?', output: "16", why: "7 and 9 both have 4 letters: 4 × 4." },
    { input: 'digits = "234" — length of each string?', output: "3", why: "One letter per digit; every leaf is at depth 3." },
  ],
  edgeCases: ['Empty input → [] (not [""])', "Digits 7 and 9 have four letters", "Single digit", "Maximum length 4 → at most 4⁴ = 256 strings"],
  hints: [
    "For \"23\", the first letter is one of a/b/c and the second one of d/e/f. Draw that as a tree.",
    "Each level of the recursion handles one digit; each branch is one of that digit's letters. When do you have a complete string?",
    "`backtrack(i, path)`: if i === digits.length push path; else for each letter of map[digits[i]] call backtrack(i + 1, path + letter). Return [] for empty input first.",
  ],
  approaches: [
    {
      name: "Iterative expansion",
      idea: "Start with [\"\"]. For each digit, replace the list with every existing string extended by each of that digit's letters. After the last digit, the list holds every combination. Handle the empty input separately.",
      complexity: { time: "O(4ⁿ · n)", space: "O(4ⁿ · n)", why: "Up to 4ⁿ strings of length n; each level rebuilds the whole list." },
      code: `function letterCombinations(digits: string): string[] {
  if (digits.length === 0) return [];
  const map: Record<string, string> = { "2": "abc", "3": "def", "4": "ghi", "5": "jkl", "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz" };
  let result: string[] = [""];
  for (const d of digits) {
    const next: string[] = [];
    for (const prefix of result) for (const ch of map[d]) next.push(prefix + ch);
    result = next;
  }
  return result;
}`,
    },
    {
      name: "Backtracking",
      idea: "Recurse over digit positions. At position i, try each letter mapped to digits[i], add it to the path, and move to i + 1. When i reaches the end, the path is a complete combination. Only one path array is live at a time.",
      complexity: { time: "O(4ⁿ · n)", space: "O(n) extra", why: "At most 4ⁿ leaves, each joined into a string of length n. Recursion depth and path are n (output not counted)." },
      code: `function letterCombinations(digits: string): string[] {
  if (digits.length === 0) return [];
  const map: Record<string, string> = { "2": "abc", "3": "def", "4": "ghi", "5": "jkl", "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz" };
  const result: string[] = [];
  const path: string[] = [];
  function backtrack(i: number): void {
    if (i === digits.length) {
      result.push(path.join(""));
      return;
    }
    for (const ch of map[digits[i]]) {
      path.push(ch);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return result;
}`,
    },
  ],
  complexityTalk: `The output has up to 4ⁿ strings of length n, so O(n · 4ⁿ) is unavoidable (3ⁿ for digits without 7 or 9). With n ≤ 4 that's at most 256 strings — trivial.

The point of the problem is recognising a **cartesian product**: unlike Subsets or Combinations, there is no start index and no used set, because every level picks from a **different** set of choices. The tree's depth is fixed (n) and every leaf is an answer.

The trap the interviewer watches for is the empty string: returning \`[""]\` instead of \`[]\`.`,
  interview: {
    script: `"This is a cartesian product of the letter sets, so I'll backtrack with one recursion level per digit. At level i I loop over the letters for digits[i], append one to the path, recurse to i plus 1, and remove it. When i reaches the end of the digits, the path is a full combination and I join it into the result. Empty input returns an empty list up front. There are up to 4 to the n combinations of length n, so time is O(n times 4 to the n) and extra space is O(n) for the recursion. An iterative version that expands a list digit by digit works just as well."`,
    keywords: [
      { term: "Cartesian product", meaning: "One choice from each set, in order." },
      { term: "Fixed-depth recursion", meaning: "Depth = number of digits; every leaf is an answer." },
      { term: "Branching factor", meaning: "3 or 4 letters per digit → up to 4ⁿ leaves." },
    ],
    bonus: ["Mention the BFS/queue (iterative) version.", "Say why there's no start index or used array here.", "Handle the empty input explicitly and say why."],
    mistakes: ['Returning [""] for empty input', "Using string concatenation inside a loop without restoring (fine with immutable strings, wrong with a shared array)", "Hard-coding 3 letters per digit (7 and 9 have 4)"],
    followUps: [
      { q: "Only return combinations that are valid dictionary words?", a: "Put the dictionary in a trie and walk the trie alongside the recursion, pruning when no word has the current prefix." },
      { q: "Generate them lazily?", a: "Use a generator, or treat the combination as a mixed-radix counter and increment it — O(n) per next string, O(n) memory." },
    ],
  },
  starter: `function letterCombinations(digits: string): string[] {

}`,
  tests: [
    { args: ["23"], expected: ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"] },
    { args: [""], expected: [], label: "Empty input" },
    { args: ["2"], expected: ["a", "b", "c"], label: "Single digit" },
    { args: ["79"], expected: ["pw", "px", "py", "pz", "qw", "qx", "qy", "qz", "rw", "rx", "ry", "rz", "sw", "sx", "sy", "sz"], label: "Four-letter digits" },
  ],
};

export default note;
