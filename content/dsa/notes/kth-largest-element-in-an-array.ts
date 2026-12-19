import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "kth-largest-element-in-an-array",
  pattern: "Min-heap of size k / Quickselect",
  topics: ["Array", "Divide and Conquer", "Sorting", "Heap (Priority Queue)", "Quickselect"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Apple", "Bloomberg", "LinkedIn", "Spotify", "Goldman Sachs"],
  gist: "Keep only the k largest seen so far in a min-heap: its top is the kth largest. Or partition like quicksort and recurse into one side only.",
  statement: `Imagine \`nums\` sorted from big to small. Return the value in place **\`k\`** (counting from 1, with repeats taking their own places). Can you do it without actually sorting?`,
  constraints: ["1 ≤ k ≤ nums.length ≤ 10⁵", "-10⁴ ≤ nums[i] ≤ 10⁴"],
  examples: [
    { input: "nums = [3, 2, 1, 5, 6, 4], k = 2", output: "5" },
    { input: "nums = [3, 2, 3, 1, 2, 4, 5, 5, 6], k = 4", output: "4", explain: "Sorted descending: 6, 5, 5, 4, … — duplicates count." },
  ],
  predict: [
    { input: "nums = [1], k = 1", output: "1", why: "Only element." },
    { input: "nums = [2, 2, 2], k = 2", output: "2", why: "Not distinct: the second largest of three 2s is 2." },
    { input: "nums = [7, 6, 5, 4], k = 4", output: "4", why: "k = n is the minimum." },
  ],
  edgeCases: ["k = 1 (the max)", "k = n (the min)", "All values equal", "Negative numbers", "Already sorted input (quickselect worst case without random pivots)"],
  hints: [
    "Sorting answers it in O(n log n). Do you really need everything in order, or just one position?",
    "If you held the k largest numbers seen so far, which of them is the answer, and which one would a new bigger number kick out?",
    "A min-heap of size k: push each number; if the size exceeds k, pop the smallest. At the end the heap's top is the kth largest. For average O(n), partition around a random pivot and recurse into the side containing index n − k.",
  ],
  approaches: [
    {
      name: "Sort",
      idea: "Sort descending and return index k − 1. One line, and a perfectly good first answer.",
      complexity: { time: "O(n log n)", space: "O(log n) to O(n)", why: "The sort; space depends on the engine's sort." },
      code: `function findKthLargest(nums: number[], k: number): number {
  return [...nums].sort((a, b) => b - a)[k - 1];
}`,
    },
    {
      name: "Min-heap of size k",
      idea: "Stream the numbers through a min-heap capped at k. Whenever it grows past k, drop its smallest. The heap then holds the k largest, and the smallest of those, the top, is the answer.",
      complexity: { time: "O(n log k)", space: "O(k)", why: "n pushes/pops on a heap of size ≤ k." },
      code: `class MinHeap {
  private a: number[] = [];
  get size() {
    return this.a.length;
  }
  peek() {
    return this.a[0];
  }
  push(v: number) {
    const a = this.a;
    a.push(v);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p] <= a[i]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        let m = i;
        const l = 2 * i + 1;
        const r = l + 1;
        if (l < a.length && a[l] < a[m]) m = l;
        if (r < a.length && a[r] < a[m]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

function findKthLargest(nums: number[], k: number): number {
  const heap = new MinHeap();
  for (const x of nums) {
    heap.push(x);
    if (heap.size > k) heap.pop();
  }
  return heap.peek();
}`,
    },
    {
      name: "Quickselect (random pivot, three-way partition)",
      idea: "The answer sits at index n − k of the sorted array. Partition around a random pivot into < pivot, = pivot, > pivot. If the target index falls in the equal block, done; otherwise continue in the one side that contains it. Only one side is ever processed, so the work halves on average.",
      complexity: { time: "O(n) average, O(n²) worst", space: "O(1)", why: "n + n/2 + n/4 + … ≈ 2n on average; a random pivot makes the worst case unlikely, and the three-way split keeps all-equal input linear." },
      code: `function findKthLargest(nums: number[], k: number): number {
  const a = [...nums];
  const target = a.length - k;
  let lo = 0;
  let hi = a.length - 1;
  while (lo < hi) {
    const pivot = a[lo + Math.floor(Math.random() * (hi - lo + 1))];
    // Dutch flag: [lo, lt) < pivot, [lt, i) = pivot, (gt, hi] > pivot
    let lt = lo;
    let gt = hi;
    let i = lo;
    while (i <= gt) {
      if (a[i] < pivot) {
        [a[lt], a[i]] = [a[i], a[lt]];
        lt++;
        i++;
      } else if (a[i] > pivot) {
        [a[gt], a[i]] = [a[i], a[gt]];
        gt--;
      } else i++;
    }
    if (target < lt) hi = lt - 1;
    else if (target > gt) lo = gt + 1;
    else return pivot;
  }
  return a[lo];
}`,
    },
  ],
  complexityTalk: `Three answers, three trade-offs, and naming them is the interview:

| Approach | Time | Space | When |
| :--- | :--- | :--- | :--- |
| Sort | O(n log n) | O(n) | baseline |
| Min-heap of size k | O(n log k) | O(k) | k ≪ n, or a **stream** that can't be held in memory |
| Quickselect | O(n) avg | O(1) | all data in memory, fastest on average |

Quickselect's O(n²) worst case comes from bad pivots (sorted input with a fixed pivot) or many duplicates with a two-way partition. A random pivot plus a three-way partition fixes both in practice; median-of-medians guarantees O(n) but is rarely worth writing.

**Why a min-heap for the k largest?** The heap must evict the *weakest* candidate quickly, and the weakest of the k largest is the smallest one.`,
  interview: {
    script: `"Sorting works in n log n, but I only need one position. The first improvement is a min-heap capped at size k: I push every number and pop whenever the size passes k, so the heap always holds the k largest seen so far, and its minimum, the top, is the kth largest. That's O(n log k) time and O(k) space, and it works on a stream. If all the data is in memory, quickselect does better on average: the answer belongs at index n − k in sorted order, so I partition around a random pivot into less, equal and greater, and continue only in the part containing that index. That's O(n) on average, O(1) extra space; the random pivot and the three-way split protect against the O(n²) cases like sorted input or many duplicates."`,
    keywords: [
      { term: "Min-heap of size k", meaning: "Top is the smallest of the k largest: the answer." },
      { term: "Quickselect", meaning: "Quicksort that recurses into one side only: O(n) average." },
      { term: "Three-way partition", meaning: "< / = / > pivot; keeps duplicates from causing O(n²)." },
      { term: "Index n − k", meaning: "Where the kth largest sits in ascending order." },
    ],
    bonus: ["Lay out all three approaches with their trade-offs.", "Explain why the heap is a MIN-heap.", "Mention median-of-medians for a guaranteed O(n)."],
    mistakes: ["Using a max-heap of all n and popping k times (O(n + k log n), fine but misses the point)", "Fixed first-element pivot on sorted input (O(n²))", "Off-by-one: target index n − k vs k − 1", "Counting distinct values"],
    followUps: [
      { q: "Data arrives as a stream?", a: "Min-heap of size k: each new value is O(log k); that's Kth Largest Element in a Stream." },
      { q: "Top k elements, not just the kth?", a: "The min-heap's contents at the end, or quickselect then take everything right of n − k." },
      { q: "Why is quickselect O(n) on average?", a: "Each partition is linear and a random pivot shrinks the range by a constant fraction on average: n + n/2 + n/4 + … = 2n." },
    ],
  },
  starter: `function findKthLargest(nums: number[], k: number): number {

}`,
  tests: [
    { args: [[3, 2, 1, 5, 6, 4], 2], expected: 5 },
    { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expected: 4, label: "Duplicates count" },
    { args: [[1], 1], expected: 1, label: "Single element" },
    { args: [[2, 2, 2], 2], expected: 2, label: "All equal" },
    { args: [[7, 6, 5, 4], 4], expected: 4, label: "k = n" },
    { args: [[-1, -5, 3, 0], 1], expected: 3, label: "k = 1, negatives" },
  ],
};

export default note;
