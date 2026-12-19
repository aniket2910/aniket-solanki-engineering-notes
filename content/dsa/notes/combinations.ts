import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "combinations",
  pattern: "Backtracking with a size limit and pruning",
  topics: ["Backtracking"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg", "Adobe"],
  gist: "Subsets, but only the ones of size k — and stop early when there aren't enough numbers left to reach k.",
  statement: `List every way to choose \`k\` different numbers out of \`1, 2, …, n\`. Order does not matter, neither inside a choice nor between choices.`,
  constraints: ["1 ≤ n ≤ 20", "1 ≤ k ≤ n"],
  examples: [
    { input: "n = 4, k = 2", output: "[[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]", explain: "C(4, 2) = 6. [2, 1] is the same combination as [1, 2]." },
    { input: "n = 1, k = 1", output: "[[1]]" },
  ],
  predict: [
    { input: "n = 3, k = 3", output: "[[1, 2, 3]]", why: "Only one way to choose all of them." },
    { input: "n = 4, k = 1", output: "[[1], [2], [3], [4]]", why: "Every single number on its own." },
    { input: "n = 5, k = 3 — how many?", output: "10", why: "C(5, 3) = 5! / (3! · 2!) = 10." },
  ],
  edgeCases: ["k = n → exactly one combination", "k = 1 → n single-element combinations", "Order inside a combination doesn't matter", "Recursing into branches that can't reach size k (slow, not wrong)"],
  hints: [
    "This is the Subsets tree, but you only keep nodes at depth k.",
    "Pick numbers in increasing order (start from the last pick + 1) so [2, 1] never appears.",
    "Prune: if path has `len` items, you still need `k − len` more, so the loop variable i can only go up to `n − (k − len) + 1`.",
  ],
  approaches: [
    {
      name: "All subsets, keep size k",
      idea: "Generate all 2ⁿ subsets of [1..n] with a bitmask and keep those with exactly k bits set. Correct but wasteful: n = 20, k = 2 builds a million subsets to keep 190.",
      complexity: { time: "O(n · 2ⁿ)", space: "O(k · C(n, k))", why: "Every mask is scanned in O(n), regardless of k." },
      code: `function combine(n: number, k: number): number[][] {
  const result: number[][] = [];
  for (let mask = 0; mask < 1 << n; mask++) {
    const combo: number[] = [];
    for (let j = 0; j < n; j++) if (mask & (1 << j)) combo.push(j + 1);
    if (combo.length === k) result.push(combo);
  }
  return result;
}`,
    },
    {
      name: "Backtracking with pruning",
      idea: "Build combinations in increasing order. When the path reaches size k, record a copy and return. Otherwise try every next number i from `start`, but stop at `n − (k − path.length) + 1`: beyond that there aren't enough numbers left to fill the path.",
      complexity: { time: "O(k · C(n, k))", space: "O(k) extra", why: "With pruning, every branch explored leads to an answer, and each answer is copied in O(k). Recursion depth is k." },
      code: `function combine(n: number, k: number): number[][] {
  const result: number[][] = [];
  const path: number[] = [];
  function backtrack(start: number): void {
    if (path.length === k) {
      result.push([...path]);
      return;
    }
    const need = k - path.length;
    for (let i = start; i <= n - need + 1; i++) {
      path.push(i);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(1);
  return result;
}`,
    },
  ],
  complexityTalk: `There are C(n, k) answers of length k, so O(k · C(n, k)) is the floor. Without pruning the recursion still visits dead branches (e.g. starting a size-3 combination at n − 1), and the cost drifts toward the 2ⁿ of the full Subsets tree.

The pruning bound \`i ≤ n − (k − path.length) + 1\` is what the interviewer is looking for. Derive it out loud: "I need \`need\` more numbers, all larger than i, so i itself can be at most n − need + 1."`,
  interview: {
    script: `"This is subsets restricted to size k. I backtrack with a start index so numbers are always increasing, which avoids reordered duplicates. When the path has k numbers, I push a copy and return. To avoid dead branches I prune: if I still need 'need' numbers, the next pick can be at most n minus need plus 1, otherwise there aren't enough larger numbers left. With that, every branch produces an answer, so the time is O(k times C(n, k)), and extra space is O(k) for the path and recursion."`,
    keywords: [
      { term: "C(n, k)", meaning: "n choose k: the number of answers." },
      { term: "Pruning", meaning: "Cutting branches that can't lead to an answer." },
      { term: "Increasing order", meaning: "start = i + 1 makes each combination appear once." },
      { term: "Base case at depth k", meaning: "Only leaves of size k are answers." },
    ],
    bonus: ["Derive the pruning bound instead of stating it.", "Mention the alternative recursion: include i or skip i, two branches per number.", "Note that k > n/2 could be solved by choosing the n − k numbers to leave out."],
    mistakes: ["Pushing `path` instead of a copy", "Starting the loop at 0 when the range is 1..n", "Off-by-one in the pruning bound (cuts valid answers)", "Not returning after recording size k (keeps growing the path)"],
    followUps: [
      { q: "Combinations that sum to a target?", a: "Combination Sum III: same template with numbers 1–9 and a running sum; prune when the sum exceeds the target." },
      { q: "Just count them?", a: "C(n, k) = n! / (k!(n − k)!), computed iteratively as a running product to avoid huge factorials, or with Pascal's triangle." },
    ],
  },
  starter: `function combine(n: number, k: number): number[][] {

}`,
  tests: [
    { args: [4, 2], expected: [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]] },
    { args: [1, 1], expected: [[1]], label: "Smallest input" },
    { args: [3, 3], expected: [[1, 2, 3]], label: "k equals n" },
    { args: [4, 1], expected: [[1], [2], [3], [4]], label: "k = 1" },
    { args: [5, 3], expected: [[1, 2, 3], [1, 2, 4], [1, 2, 5], [1, 3, 4], [1, 3, 5], [1, 4, 5], [2, 3, 4], [2, 3, 5], [2, 4, 5], [3, 4, 5]] },
  ],
};

export default note;
