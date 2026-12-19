import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "kth-smallest-element-in-a-sorted-matrix",
  pattern: "k-way merge with a min-heap / binary search on value",
  topics: ["Array", "Binary Search", "Sorting", "Heap (Priority Queue)", "Matrix"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Apple", "Uber", "Bloomberg", "Adobe"],
  gist: "Rows are sorted lists: merge them with a heap and stop at the kth pop. Or binary-search the answer's value and count how many entries are ≤ it.",
  statement: `In an \`n × n\` matrix, values grow along **every row and down every column**. If you listed all of them in order, repeats included, which value would be in place \`k\`?

Use less than O(n²) memory.`,
  constraints: ["1 ≤ n ≤ 300", "-10⁹ ≤ matrix[i][j] ≤ 10⁹", "Rows and columns are sorted non-decreasing", "1 ≤ k ≤ n²"],
  examples: [
    { input: "matrix = [[1,5,9],[10,11,13],[12,13,15]], k = 8", output: "13", explain: "Sorted: 1, 5, 9, 10, 11, 12, 13, 13, 15 — the 8th is 13." },
    { input: "matrix = [[-5]], k = 1", output: "-5" },
  ],
  predict: [
    { input: "matrix = [[1,2],[1,3]], k = 2", output: "1", why: "Sorted: 1, 1, 2, 3. Duplicates count." },
    { input: "matrix = [[1,2],[3,4]], k = 4", output: "4", why: "k = n² is the bottom-right corner." },
    { input: "matrix = [[1,3,5],[6,7,12],[11,14,14]], k = 6", output: "11", why: "Sorted: 1, 3, 5, 6, 7, 11, … — the 6th comes from row 2, before row 1 is done." },
  ],
  edgeCases: ["1 × 1 matrix", "k = 1 (top-left) and k = n² (bottom-right)", "Duplicates across rows", "Negative values", "Answer in a later row while earlier rows still have values"],
  hints: [
    "Each row is a sorted list. What classic problem merges n sorted lists?",
    "Put the first element of every row in a min-heap. Pop the smallest, push the next element from the same row. The kth pop is the answer.",
    "For less memory: binary-search on the value range [matrix[0][0], matrix[n−1][n−1]]. For a guess mid, count entries ≤ mid in O(n) by walking from the bottom-left corner. Find the smallest mid with count ≥ k.",
  ],
  approaches: [
    {
      name: "Flatten and sort",
      idea: "Copy all n² values into one array, sort, return index k − 1. Simple, but O(n²) memory, which the problem asks to avoid.",
      complexity: { time: "O(n² log n)", space: "O(n²)", why: "Sorting n² values." },
      code: `function kthSmallest(matrix: number[][], k: number): number {
  return matrix.flat().sort((a, b) => a - b)[k - 1];
}`,
    },
    {
      name: "k-way merge with a min-heap",
      idea: "Seed a min-heap with [value, row, col] for the first column (only min(n, k) rows are needed). Pop k − 1 times, each time pushing the next element of the popped row. The top is then the kth smallest.",
      complexity: { time: "O(k log min(n, k))", space: "O(min(n, k))", why: "k pops/pushes on a heap holding at most one entry per row." },
      code: `function kthSmallest(matrix: number[][], k: number): number {
  const n = matrix.length;
  const heap: number[][] = []; // [value, row, col]
  const swap = (i: number, j: number) => ([heap[i], heap[j]] = [heap[j], heap[i]]);
  const push = (item: number[]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0 && heap[(i - 1) >> 1][0] > heap[i][0]) {
      swap(i, (i - 1) >> 1);
      i = (i - 1) >> 1;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        let m = i;
        const l = 2 * i + 1;
        const r = l + 1;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        swap(i, m);
        i = m;
      }
    }
    return top;
  };
  for (let r = 0; r < Math.min(n, k); r++) push([matrix[r][0], r, 0]);
  for (let i = 0; i < k - 1; i++) {
    const [, r, c] = pop();
    if (c + 1 < n) push([matrix[r][c + 1], r, c + 1]);
  }
  return heap[0][0];
}`,
    },
    {
      name: "Binary search on the value",
      idea: "The answer lies between the top-left and bottom-right values. For a guess mid, count entries ≤ mid using the staircase walk from the bottom-left (move up when too big, else add row+1 and move right): O(n). The smallest mid with count ≥ k is the answer, and it is always an actual matrix value.",
      complexity: { time: "O(n · log(max − min))", space: "O(1)", why: "About 32 iterations for a 2·10⁹ range, each an O(n) staircase count." },
      code: `function kthSmallest(matrix: number[][], k: number): number {
  const n = matrix.length;
  const countAtMost = (x: number) => {
    let count = 0;
    let row = n - 1;
    let col = 0;
    while (row >= 0 && col < n) {
      if (matrix[row][col] <= x) {
        count += row + 1;
        col++;
      } else row--;
    }
    return count;
  };
  let lo = matrix[0][0];
  let hi = matrix[n - 1][n - 1];
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (countAtMost(mid) >= k) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}`,
    },
  ],
  complexityTalk: `Flattening uses O(n²) memory: 9 × 10⁴ values here, but the problem rules it out explicitly.

The heap merge uses only the row structure: O(k log n) time, O(n) space. It's the most general answer (it works for any n sorted lists) and the one most interviewers expect first.

Binary search on the value uses both row and column sortedness through the staircase count, giving O(n log range) time and **O(1)** space. Why the result is a real matrix value: lo converges to the smallest x with count(x) ≥ k; if x weren't in the matrix, count(x − 1) would equal count(x), contradicting minimality.

\`Math.floor((hi − lo) / 2)\` handles negative ranges correctly; \`(lo + hi) >> 1\` would overflow 32 bits with values near ±10⁹.`,
  interview: {
    script: `"Each row is sorted, so this is merging n sorted lists and stopping at the kth element. I put the first element of each row into a min-heap as value, row, column. Then I pop k − 1 times, and each time I push the next element from the same row. After that, the heap's top is the kth smallest. That's O(k log n) time and O(n) space. If they want constant space, I binary-search on the value instead: for a candidate value I can count how many entries are at most that value in O(n) by walking a staircase from the bottom-left corner, and I find the smallest value whose count reaches k. That's O(n log of the value range) with O(1) space."`,
    keywords: [
      { term: "k-way merge", meaning: "Min-heap holding the current head of each sorted list." },
      { term: "Binary search on the answer", meaning: "Search the value range, not indices." },
      { term: "Staircase count", meaning: "Count ≤ x in a row/column-sorted matrix in O(n)." },
    ],
    bonus: ["Seed only min(n, k) rows.", "Explain why the binary-search answer is always a matrix value.", "Avoid (lo + hi) >> 1 with large negative values."],
    mistakes: ["Pushing both right and down neighbours without a visited set (duplicates)", "Binary search with lo ≤ hi and returning the wrong bound", "Counting with a full O(n²) scan per guess", "Using >> 1 on values beyond 32-bit range"],
    followUps: [
      { q: "Merge k Sorted Lists?", a: "The same heap of list heads: O(N log k)." },
      { q: "Find K Pairs with Smallest Sums?", a: "Treat pairs (i, j) as a sorted matrix nums1[i] + nums2[j]; heap-merge from the first column." },
      { q: "Search a 2D Matrix II?", a: "The same staircase walk from a corner: O(m + n)." },
    ],
  },
  starter: `function kthSmallest(matrix: number[][], k: number): number {

}`,
  tests: [
    { args: [[[1, 5, 9], [10, 11, 13], [12, 13, 15]], 8], expected: 13 },
    { args: [[[-5]], 1], expected: -5, label: "1 × 1" },
    { args: [[[1, 2], [1, 3]], 2], expected: 1, label: "Duplicates" },
    { args: [[[1, 2], [3, 4]], 4], expected: 4, label: "k = n²" },
    { args: [[[1, 3, 5], [6, 7, 12], [11, 14, 14]], 6], expected: 11, label: "Answer from a later row" },
    { args: [[[-1000000000, 0], [1, 1000000000]], 3], expected: 1, label: "Wide value range" },
  ],
};

export default note;
