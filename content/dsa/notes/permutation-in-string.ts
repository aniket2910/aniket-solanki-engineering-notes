import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "permutation-in-string",
  pattern: "Fixed-size window + frequency match",
  topics: ["Hash Table", "Two Pointers", "String", "Sliding Window"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Bloomberg", "Oracle", "Yandex"],
  gist: "A permutation of s1 is any window of s2 with the same letter counts. Slide a window of length |s1| and update counts in O(1) per step.",
  statement: `Is there a continuous piece of \`s2\` that uses **exactly the letters of \`s1\`**, in any order? Return \`true\` or \`false\`.`,
  constraints: ["1 ≤ s1.length, s2.length ≤ 10⁴", "s1 and s2 consist of lowercase English letters"],
  examples: [
    { input: 's1 = "ab", s2 = "eidbaooo"', output: "true", explain: '"ba" is a permutation of "ab".' },
    { input: 's1 = "ab", s2 = "eidboaoo"', output: "false", explain: "b and a are never adjacent." },
  ],
  predict: [
    { input: 's1 = "abc", s2 = "ab"', output: "false", why: "s1 is longer than s2: no window fits." },
    { input: 's1 = "a", s2 = "a"', output: "true", why: "The whole string." },
    { input: 's1 = "aab", s2 = "abbab"', output: "false", why: "Windows abb, bba, bab: each has two b's and only one a." },
  ],
  edgeCases: ["s1 longer than s2", "Match at the very start or end", "Repeated letters in s1", "s1 equals s2"],
  hints: [
    "Two strings are permutations of each other exactly when what about them is equal?",
    "Every candidate substring has the same length as s1. How does the window's letter count change when it slides by one?",
    "Keep count arrays for s1 and the current window, plus `matches` = number of the 26 letters whose counts agree. Sliding changes two letters; update matches for each. Return true when matches === 26.",
  ],
  approaches: [
    {
      name: "Sort every window",
      idea: "Sort s1. For every window of length m in s2, sort it and compare. Correct but slow.",
      complexity: { time: "O((n − m) · m log m)", space: "O(m)", why: "n − m + 1 windows, each sorted." },
      code: `function checkInclusion(s1: string, s2: string): boolean {
  const target = s1.split("").sort().join("");
  for (let i = 0; i + s1.length <= s2.length; i++) {
    if (s2.slice(i, i + s1.length).split("").sort().join("") === target) return true;
  }
  return false;
}`,
    },
    {
      name: "Sliding window, compare 26 counts each step",
      idea: "Keep two count arrays. Slide the window by adding the incoming letter and removing the outgoing one, then compare all 26 counts.",
      complexity: { time: "O(26 · n)", space: "O(26)", why: "n slides, 26 comparisons each." },
      code: `function checkInclusion(s1: string, s2: string): boolean {
  const m = s1.length;
  if (m > s2.length) return false;
  const need = new Array<number>(26).fill(0);
  const have = new Array<number>(26).fill(0);
  for (let i = 0; i < m; i++) {
    need[s1.charCodeAt(i) - 97]++;
    have[s2.charCodeAt(i) - 97]++;
  }
  const same = () => need.every((v, i) => v === have[i]);
  if (same()) return true;
  for (let r = m; r < s2.length; r++) {
    have[s2.charCodeAt(r) - 97]++;
    have[s2.charCodeAt(r - m) - 97]--;
    if (same()) return true;
  }
  return false;
}`,
    },
    {
      name: "Sliding window with a matches counter",
      idea: "Track how many of the 26 letters currently have equal counts. Each slide changes exactly two letters; for each, check whether it moved into or out of agreement and adjust matches. The window is a permutation exactly when matches is 26.",
      complexity: { time: "O(n)", space: "O(26)", why: "Setup is O(m + 26); each slide is O(1)." },
      code: `function checkInclusion(s1: string, s2: string): boolean {
  const m = s1.length;
  if (m > s2.length) return false;
  const need = new Array<number>(26).fill(0);
  const have = new Array<number>(26).fill(0);
  for (let i = 0; i < m; i++) {
    need[s1.charCodeAt(i) - 97]++;
    have[s2.charCodeAt(i) - 97]++;
  }
  let matches = 0;
  for (let c = 0; c < 26; c++) if (need[c] === have[c]) matches++;
  for (let r = m; r < s2.length; r++) {
    if (matches === 26) return true;
    const add = s2.charCodeAt(r) - 97;
    have[add]++;
    if (have[add] === need[add]) matches++;
    else if (have[add] === need[add] + 1) matches--;
    const drop = s2.charCodeAt(r - m) - 97;
    have[drop]--;
    if (have[drop] === need[drop]) matches++;
    else if (have[drop] === need[drop] - 1) matches--;
  }
  return matches === 26;
}`,
    },
  ],
  complexityTalk: `"Permutation" is a red herring: generating m! permutations is hopeless. The insight is **anagram = equal letter counts**, and a fixed-length window can update counts in O(1) per slide.

O(26n) is already linear for a fixed alphabet. The matches counter makes each slide truly O(1) and is the version that generalises to large alphabets, where comparing whole count maps each step would cost O(alphabet).`,
  interview: {
    script: `"A substring is a permutation of s1 exactly when it has the same letter counts, and it must have the same length as s1. So I slide a window of length m over s2. I keep a count array for s1 and one for the window. Instead of comparing all 26 counts every step, I maintain a matches counter: how many letters currently agree. Each slide adds one letter and removes one, and for each I check whether that letter just became equal or just stopped being equal. When matches hits 26, I return true. That's O(n) time and O(1) space for a fixed alphabet."`,
    keywords: [
      { term: "Anagram ⇔ equal frequencies", meaning: "Order doesn't matter, counts do." },
      { term: "Fixed-size window", meaning: "Window length is always |s1|." },
      { term: "Matches counter", meaning: "Incrementally tracks how many letters agree." },
    ],
    bonus: ["Reject generating permutations right away and say why.", "Mention Find All Anagrams in a String is the same loop collecting indices.", "Guard m > n first."],
    mistakes: ["Forgetting to check the very last window after the loop", "Changing matches when a count moves from unequal to a different unequal value", "Not handling s1 longer than s2"],
    followUps: [
      { q: "Find All Anagrams in a String?", a: "Same window; push the left index every time matches is 26." },
      { q: "Minimum Window Substring?", a: "Variable window: grow until all required counts are covered, then shrink from the left while still covered, recording the smallest." },
    ],
  },
  starter: `function checkInclusion(s1: string, s2: string): boolean {

}`,
  tests: [
    { args: ["ab", "eidbaooo"], expected: true },
    { args: ["ab", "eidboaoo"], expected: false },
    { args: ["abc", "ab"], expected: false, label: "s1 longer than s2" },
    { args: ["adc", "dcda"], expected: true, label: "Match in the last window" },
    { args: ["aab", "abbab"], expected: false, label: "Repeated letters" },
  ],
};

export default note;
