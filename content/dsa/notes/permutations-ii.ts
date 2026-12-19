import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "permutations-ii",
  pattern: "Backtracking: sort, used[], skip a duplicate unless its twin is in the path",
  topics: ["Array", "Backtracking", "Sorting"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "LinkedIn"],
  gist: "Permutations with repeated values: among equal values, always use them in their original order, so each distinct arrangement is built once.",
  statement: `List every **different** order in which the numbers of \`nums\` can be arranged. The list **may contain repeats**, and swapping two equal numbers does not make a new order.`,
  constraints: ["1 ≤ nums.length ≤ 8", "-10 ≤ nums[i] ≤ 10"],
  examples: [
    { input: "nums = [1, 1, 2]", output: "[[1, 1, 2], [1, 2, 1], [2, 1, 1]]", explain: "3! = 6 orderings, but swapping the two 1s gives the same list, so 6 / 2! = 3." },
    { input: "nums = [1, 2, 3]", output: "[[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]", explain: "No duplicates: same as Permutations." },
  ],
  predict: [
    { input: "nums = [2, 2, 2]", output: "[[2, 2, 2]]", why: "3! / 3! = 1." },
    { input: "nums = [1, 1, 2, 2] — how many?", output: "6", why: "4! / (2! · 2!) = 24 / 4 = 6." },
    { input: "nums = [3, 1, 1] — does the input order matter?", output: "No", why: "Sort first; the answer is the same set as for [1, 1, 3]." },
  ],
  edgeCases: ["All values equal → one permutation", "No duplicates → n! permutations", "Unsorted input (sort before the skip check)", "Skip condition with the wrong used[] polarity"],
  hints: [
    "Run plain Permutations on [1, 1, 2]. Each answer appears twice. Why?",
    "Label the two 1s as 1a and 1b. If you only allow 1b to be placed after 1a is already placed, each arrangement is built exactly once.",
    "Sort. In the loop: `if (used[i]) continue; if (i > 0 && nums[i] === nums[i − 1] && !used[i − 1]) continue;` then mark, push, recurse, pop, unmark.",
  ],
  approaches: [
    {
      name: "All permutations, dedupe with a Set",
      idea: "Generate every permutation with the used[] template and add each one to a map keyed by its string form, so repeats collapse. Correct, but it builds all n! orderings even when most are duplicates — for [2 × 8] it builds 40,320 to keep one.",
      complexity: { time: "O(n · n!)", space: "O(n · n!)", why: "All n! leaves are built and stringified, regardless of duplicates." },
      code: `function permuteUnique(nums: number[]): number[][] {
  const seen = new Map<string, number[]>();
  const path: number[] = [];
  const used = new Array<boolean>(nums.length).fill(false);
  function dfs(): void {
    if (path.length === nums.length) {
      seen.set(path.join(","), [...path]);
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      path.push(nums[i]);
      dfs();
      path.pop();
      used[i] = false;
    }
  }
  dfs();
  return [...seen.values()];
}`,
    },
    {
      name: "Sort + used[] + skip unused twin",
      idea: "Sort so equal values sit together. Treat equal values as if they must be placed in index order: nums[i] may be placed only if its equal left neighbour nums[i − 1] is already in the path. If the neighbour is unused, placing nums[i] now would start a branch that the neighbour already started, so skip it.",
      complexity: { time: "O(n · n!)", space: "O(n) extra", why: "Worst case (all distinct) is n! leaves; with duplicates only the distinct permutations are built. Path, used[] and depth are O(n)." },
      code: `function permuteUnique(nums: number[]): number[][] {
  const sorted = [...nums].sort((a, b) => a - b);
  const result: number[][] = [];
  const path: number[] = [];
  const used = new Array<boolean>(sorted.length).fill(false);
  function backtrack(): void {
    if (path.length === sorted.length) {
      result.push([...path]);
      return;
    }
    for (let i = 0; i < sorted.length; i++) {
      if (used[i]) continue;
      if (i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1]) continue;
      used[i] = true;
      path.push(sorted[i]);
      backtrack();
      path.pop();
      used[i] = false;
    }
  }
  backtrack();
  return result;
}`,
    },
  ],
  complexityTalk: `The number of distinct permutations is n! / (c₁! · c₂! · …), where cᵢ are the counts of each value. The skip version does work proportional to that number; the Set version always does n! work. Same worst case, very different behaviour on inputs with many repeats.

The condition interviewers poke at is \`!used[i − 1]\`. It reads as: "the previous equal value is **not** in the current path, so this is a sibling at the same level — skip it." (\`used[i − 1]\` without the \`!\` also produces correct results but prunes much later, exploring many dead branches; say that if asked.)`,
  interview: {
    script: `"It's Permutations with a used array, plus duplicate handling. I sort so equal values are adjacent. Then, for each candidate i, besides skipping used indices, I skip nums[i] if it equals nums[i minus 1] and nums[i minus 1] is not currently used. That forces equal values to be placed in their index order: the second 1 can only go in after the first 1 is already in the path. So every distinct arrangement is built exactly once and no Set is needed. Time is O(n times n factorial) in the worst case and proportional to the number of unique permutations otherwise; extra space is O(n)."`,
    keywords: [
      { term: "Multiset permutation", meaning: "n! / (c₁! c₂! …) distinct orderings." },
      { term: "Relative order of equal elements", meaning: "Equal values are placed in index order, so swaps among them aren't counted twice." },
      { term: "!used[i − 1]", meaning: "The twin is a sibling at this level, not an ancestor — skip." },
    ],
    bonus: ["Give the multiset-permutation count formula.", "Explain why !used[i − 1] prunes earlier than used[i − 1].", "Mention a counts-map version: loop over distinct values with remaining count > 0 — no sort or used[] needed."],
    mistakes: ["Forgetting to sort", "Using a Set and calling it optimal", "Checking nums[i] === nums[i − 1] without the used[] condition (drops valid answers like [1, 1, 2])", "Not unmarking used[i]"],
    followUps: [
      { q: "Another way without the skip rule?", a: "Count each value in a map. At each level loop over distinct values with count > 0: decrement, push, recurse, pop, increment. Distinct values per level means no duplicates." },
      { q: "Next permutation with duplicates?", a: "The standard next-permutation algorithm already handles duplicates if it uses ≥ / ≤ comparisons correctly." },
    ],
  },
  starter: `function permuteUnique(nums: number[]): number[][] {

}`,
  tests: [
    { args: [[1, 1, 2]], expected: [[1, 1, 2], [1, 2, 1], [2, 1, 1]] },
    { args: [[1, 2, 3]], expected: [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]], label: "No duplicates" },
    { args: [[2, 2, 2]], expected: [[2, 2, 2]], label: "All equal" },
    { args: [[2, 1, 2, 1]], expected: [[1, 1, 2, 2], [1, 2, 1, 2], [1, 2, 2, 1], [2, 1, 1, 2], [2, 1, 2, 1], [2, 2, 1, 1]], label: "Unsorted with two pairs" },
    { args: [[0]], expected: [[0]], label: "Single element" },
  ],
};

export default note;
