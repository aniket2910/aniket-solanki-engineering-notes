import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "permutations",
  pattern: "Backtracking with a used[] array",
  topics: ["Array", "Backtracking"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "Apple", "LinkedIn", "Adobe"],
  gist: "Order matters now, so every position can take any unused element — track what's used instead of a start index.",
  statement: `List every order in which the numbers of \`nums\` can be arranged. All of them are **different**.`,
  constraints: ["1 ≤ nums.length ≤ 6", "-10 ≤ nums[i] ≤ 10", "All the integers of nums are unique"],
  examples: [
    { input: "nums = [1, 2, 3]", output: "[[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]", explain: "3! = 6 orderings." },
    { input: "nums = [0, 1]", output: "[[0, 1], [1, 0]]" },
  ],
  predict: [
    { input: "nums = [1]", output: "[[1]]", why: "One element, one ordering." },
    { input: "nums.length = 6 — how many permutations?", output: "720", why: "6! = 720. Factorial growth is why n stays tiny." },
    { input: "Can Subsets' start index be reused here?", output: "No", why: "A start index forbids going back to earlier elements, but [2, 1, 3] needs 1 after 2." },
  ],
  edgeCases: ["Single element", "Negative numbers", "Forgetting to unmark `used[i]` after the recursive call", "Pushing `path` instead of a copy"],
  hints: [
    "The first position can hold any of the n numbers, the second any of the remaining n − 1, and so on.",
    "Unlike subsets, the loop must start at 0 every time. What stops you from picking the same element twice?",
    "Keep a `used` boolean array. At each level loop over all i; skip used ones; mark, push, recurse, pop, unmark. Record when path.length === n.",
  ],
  approaches: [
    {
      name: "Insert into every gap",
      idea: "Build permutations of the first k numbers, then make permutations of k + 1 by inserting the next number into each of the k + 1 gaps of every existing permutation.",
      complexity: { time: "O(n · n!)", space: "O(n · n!)", why: "n! permutations at the end, each built by an O(n) splice copy." },
      code: `function permute(nums: number[]): number[][] {
  let perms: number[][] = [[]];
  for (const num of nums) {
    const next: number[][] = [];
    for (const p of perms) {
      for (let gap = 0; gap <= p.length; gap++) {
        next.push([...p.slice(0, gap), num, ...p.slice(gap)]);
      }
    }
    perms = next;
  }
  return perms;
}`,
    },
    {
      name: "Backtracking with used[]",
      idea: "Fill positions one at a time. At each level try every element that isn't already in the path: mark it used, push, recurse, then pop and unmark. When the path holds n elements, record a copy.",
      complexity: { time: "O(n · n!)", space: "O(n) extra", why: "n! leaves, each copied in O(n); internal nodes add a constant factor. The path, used[] and recursion depth are O(n)." },
      code: `function permute(nums: number[]): number[][] {
  const result: number[][] = [];
  const path: number[] = [];
  const used = new Array<boolean>(nums.length).fill(false);
  function backtrack(): void {
    if (path.length === nums.length) {
      result.push([...path]);
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      path.push(nums[i]);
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
  complexityTalk: `n! permutations of length n: the output is O(n · n!), so nothing beats it. With n ≤ 6 that's 720 answers; at n = 12 it would be 479 million, which is why the constraint is tiny.

The interviewer checks two things: that you know **why the start index doesn't work** for permutations (earlier elements must be reachable again), and that you **undo every change** after the recursive call. A missing \`used[i] = false\` produces only the first permutation.

A swap-based version (swap nums[start] with each nums[i], recurse on start + 1, swap back) avoids the used array and the path; it's worth mentioning as an O(1)-extra-memory variant.`,
  interview: {
    script: `"Order matters, so each position can take any element not used yet. I backtrack with a path and a used array. At each level I loop over all indices, skip the used ones, mark the index used, push the value, recurse, then pop and unmark. When the path length equals n, I push a copy. There are n factorial permutations of length n, so the time is O(n times n factorial), which matches the output size, and extra space is O(n) for the path, used array and recursion depth. An in-place alternative swaps each candidate into the current position and swaps it back."`,
    keywords: [
      { term: "n!", meaning: "Number of orderings of n distinct items." },
      { term: "used[] / visited", meaning: "Marks which elements are already in the path." },
      { term: "Undo (unchoose)", meaning: "Pop and unmark after the recursive call so siblings start clean." },
      { term: "Swap-based permutation", meaning: "Fix one position at a time by swapping, no extra arrays." },
    ],
    bonus: ["Contrast with Subsets: loop from 0 + used[] vs loop from start.", "Mention the swap version and Heap's algorithm.", "Mention Next Permutation for generating them one at a time in lexicographic order."],
    mistakes: ["Forgetting to unmark `used[i]`", "Using a start index (misses most permutations)", "Using `path.includes(x)` to check use — O(n) per check, and breaks when values repeat", "Pushing `path` itself"],
    followUps: [
      { q: "What if nums has duplicates?", a: "Permutations II: sort, and skip nums[i] if it equals nums[i − 1] and nums[i − 1] is not currently used." },
      { q: "Give only the k-th permutation?", a: "Use the factorial number system: the first digit's index is floor((k − 1) / (n − 1)!), and so on. O(n²) without generating the others." },
      { q: "Next permutation in lexicographic order?", a: "Find the rightmost i with nums[i] < nums[i + 1], swap it with the rightmost larger element after it, reverse the suffix. O(n)." },
    ],
  },
  starter: `function permute(nums: number[]): number[][] {

}`,
  tests: [
    { args: [[1, 2, 3]], expected: [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]] },
    { args: [[0, 1]], expected: [[0, 1], [1, 0]] },
    { args: [[1]], expected: [[1]], label: "Single element" },
    { args: [[5, -2, 0]], expected: [[5, -2, 0], [5, 0, -2], [-2, 5, 0], [-2, 0, 5], [0, 5, -2], [0, -2, 5]], label: "Negative number" },
  ],
};

export default note;
