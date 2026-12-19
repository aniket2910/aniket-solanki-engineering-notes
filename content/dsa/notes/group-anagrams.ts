import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "group-anagrams",
  pattern: "Canonical key → hash map buckets",
  topics: ["Array", "Hash Table", "String", "Sorting"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "Apple", "Uber", "Goldman Sachs", "Salesforce"],
  gist: "Give every word a key that's identical for all its anagrams (sorted letters or a 26-count signature), and bucket words by key in a Map.",
  statement: `Put the words of \`strs\` into groups so that words made of **exactly the same letters** end up together. Neither the order of the groups nor the order inside them matters.`,
  constraints: ["1 ≤ strs.length ≤ 10⁴", "0 ≤ strs[i].length ≤ 100", "strs[i] has only lowercase English letters"],
  examples: [
    { input: 'strs = ["eat", "tea", "tan", "ate", "nat", "bat"]', output: '[["bat"], ["nat", "tan"], ["ate", "eat", "tea"]]' },
    { input: 'strs = [""]', output: '[[""]]' },
    { input: 'strs = ["a"]', output: '[["a"]]' },
  ],
  predict: [
    { input: 'strs = ["ab", "ba", "abc"]', output: '[["ab", "ba"], ["abc"]]', why: "Different lengths can't be anagrams; \"abc\" is alone." },
    { input: 'strs = ["", ""]', output: '[["", ""]]', why: "Both empty strings share the empty key." },
    { input: 'strs = ["aab", "aba", "abb"]', output: '[["aab", "aba"], ["abb"]]', why: "Same letters isn't enough — counts must match too." },
  ],
  edgeCases: ["Empty strings", "Duplicate words (both go in the group)", "Same letters, different counts", "All words in one group", "Every word alone"],
  hints: [
    "How would you check whether two words are anagrams? Now, how can you avoid comparing every pair?",
    "Find a value you can compute from a word alone that's the same for all its anagrams and different otherwise.",
    "Key = the word's letters sorted (or its 26 counts joined with '#'). `map.get(key)?.push(word)` or start a new group. Return `[...map.values()]`.",
  ],
  approaches: [
    {
      name: "Sorted-word key",
      idea: "Sorting a word's letters gives the same string for all its anagrams. Use that sorted string as a Map key and push each word into its bucket. Short and the most common answer.",
      complexity: { time: "O(n · k log k)", space: "O(n · k)", why: "n words, each sorted in O(k log k) where k is the word length; the map stores every word and key." },
      code: `function groupAnagrams(strs: string[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const word of strs) {
    const key = word.split("").sort().join("");
    const bucket = groups.get(key);
    if (bucket) bucket.push(word);
    else groups.set(key, [word]);
  }
  return [...groups.values()];
}`,
    },
    {
      name: "Count-signature key",
      idea: "Replace the sort with a count: 26 counters joined into a string like \"1#0#0#…\". Anagrams have identical counts, so they get identical keys, and building a key is linear in the word length.",
      complexity: { time: "O(n · k)", space: "O(n · k)", why: "Each word is counted in O(k) and its key built in O(26); the map stores every word." },
      code: `function groupAnagrams(strs: string[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const word of strs) {
    const count = new Array(26).fill(0);
    for (let i = 0; i < word.length; i++) count[word.charCodeAt(i) - 97]++;
    const key = count.join("#");
    const bucket = groups.get(key);
    if (bucket) bucket.push(word);
    else groups.set(key, [word]);
  }
  return [...groups.values()];
}`,
    },
  ],
  complexityTalk: `The pairwise approach — compare every word with every group — is O(n² · k) and dies at 10⁴ words. Hashing a **canonical key** makes grouping a single pass: equal keys collide in the Map by design.

Between the two keys: sorting is O(k log k) per word, counting is O(k + 26). With k ≤ 100 the difference is small; say the counting key is asymptotically better and the sorted key is simpler to read. The separator in \`count.join("#")\` matters: without it, counts like [1, 11] and [11, 1] could produce the same string.`,
  interview: {
    script: `"Anagrams share the same letters with the same counts, so I give each word a canonical key and group by it in a hash map. The simplest key is the sorted letters, which costs k log k per word. Better is a count signature: count the 26 letters and join the counts with a separator, which is O(k). I look up the key and push the word into its bucket, or start a new one. At the end I return the map's values. O(n times k) time, O(n times k) space for the groups."`,
    keywords: [
      { term: "Canonical key", meaning: "A value every anagram maps to identically." },
      { term: "Hash-map bucketing", meaning: "Group by key in one pass." },
      { term: "Count signature", meaning: "26 counts joined — O(k) instead of O(k log k)." },
      { term: "Separator", meaning: "Keeps different count sequences from colliding as strings." },
    ],
    bonus: ["Explain why the separator in the count key is necessary.", "Compare the two keys' costs honestly (k ≤ 100 makes sort fine).", "Mention a prime-product key and why overflow makes it risky."],
    mistakes: ["Joining counts without a separator", "Using an object with keys like 'constructor' (Map is safer)", "Comparing every pair of words", "Forgetting empty strings form a valid group"],
    followUps: [
      { q: "Unicode words?", a: "Sort with for...of characters, or build the count signature from a Map with sorted keys." },
      { q: "Only return groups of size > 1?", a: "Filter the map's values by length before returning." },
      { q: "Stream of words arriving over time?", a: "Keep the Map alive and insert each word as it arrives; each insert is O(k)." },
    ],
  },
  starter: `function groupAnagrams(strs: string[]): string[][] {

}`,
  tests: [
    { args: [["eat", "tea", "tan", "ate", "nat", "bat"]], expected: [["bat"], ["nat", "tan"], ["ate", "eat", "tea"]] },
    { args: [[""]], expected: [[""]], label: "Single empty string" },
    { args: [["a"]], expected: [["a"]], label: "Single word" },
    { args: [["ab", "ba", "abc"]], expected: [["ab", "ba"], ["abc"]] },
    { args: [["aab", "aba", "abb"]], expected: [["aab", "aba"], ["abb"]], label: "Same letters, different counts" },
  ],
};

export default note;
