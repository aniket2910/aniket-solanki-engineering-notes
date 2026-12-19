import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "kth-largest-element-in-a-stream",
  pattern: "Min-heap capped at k",
  topics: ["Tree", "Design", "Binary Search Tree", "Heap (Priority Queue)", "Data Stream"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "Adobe", "Box"],
  gist: "The kth largest is the smallest of the top k. Keep exactly the top k in a min-heap, and every add is one push and maybe one pop.",
  statement: `Numbers keep arriving, and after each one you must know the **kth largest so far** (repeats count separately).

- \`KthLargest(k, nums)\`: set up with \`k\` and the numbers already seen.
- \`add(val)\`: take in one more number and return the current kth largest.

By the time an answer is read, at least \`k\` numbers have been seen.`,
  constraints: ["0 ≤ nums.length ≤ 10⁴", "1 ≤ k ≤ nums.length + 1", "-10⁴ ≤ val ≤ 10⁴", "At most 10⁴ calls to add"],
  examples: [
    {
      input: `["KthLargest","add","add","add","add","add"]
[[3,[4,5,8,2]],[3],[5],[10],[9],[4]]`,
      output: "[null,4,5,5,8,8]",
      explain: "Top 3 after each add: {4,5,8} → {5,5,8} → {5,8,10} → {8,9,10} → {8,9,10}.",
    },
  ],
  predict: [
    { input: "KthLargest(1, []), add(-3)", output: "-3", why: "Starts empty; the first value is the only one, so it's the 1st largest." },
    { input: "KthLargest(2, [0]), add(-1), add(1)", output: "-1, then 0", why: "Top 2 = {0, −1}, then {1, 0}." },
    { input: "KthLargest(3, [5, 5, 5]), add(1)", output: "5", why: "1 is smaller than the heap top, so it's pushed then immediately popped." },
  ],
  edgeCases: ["Empty starting nums (heap smaller than k at first)", "k = 1 (running max)", "Duplicates", "Values smaller than every current top-k member", "Negative values"],
  hints: [
    "After each add, only the k largest values seen so far can ever matter. Everything smaller is dead forever. Why?",
    "Among those k values, the answer is the smallest. Which structure keeps the smallest on top and evicts it cheaply?",
    "Min-heap of size k. In the constructor push every number, popping whenever size > k. In add: push val, pop if size > k, return the top.",
  ],
  approaches: [
    {
      name: "Sorted array with binary-search insert",
      idea: "Keep all values sorted. add binary-searches the insert position and splices it in, then reads index length − k. Lookups are O(1), but splice shifts elements: O(n) per add, and memory grows with the whole stream.",
      complexity: { time: "O(n) per add", space: "O(n)", why: "splice shifts up to n elements; every value is kept." },
      code: `class KthLargest {
  private k: number;
  private a: number[] = [];

  constructor(k: number, nums: number[]) {
    this.k = k;
    for (const x of nums) this.insert(x);
  }

  private insert(v: number) {
    let lo = 0;
    let hi = this.a.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.a[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    this.a.splice(lo, 0, v);
  }

  add(val: number): number {
    this.insert(val);
    return this.a[this.a.length - this.k];
  }
}`,
    },
    {
      name: "Min-heap of size k",
      idea: "Store only the k largest values in a min-heap. A new value goes in; if the heap now has k + 1 values, the smallest is popped because it can never be the kth largest again. The top is always the answer.",
      complexity: { time: "O(log k) per add, O(n log k) setup", space: "O(k)", why: "Each push/pop sifts through a heap of height log k; the heap never holds more than k + 1 values." },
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

class KthLargest {
  private k: number;
  private heap = new MinHeap();

  constructor(k: number, nums: number[]) {
    this.k = k;
    for (const x of nums) this.add(x);
  }

  add(val: number): number {
    this.heap.push(val);
    if (this.heap.size > this.k) this.heap.pop();
    return this.heap.peek();
  }
}`,
    },
  ],
  complexityTalk: `The sorted-array version has O(1) reads but O(n) inserts, and its memory grows with the whole stream. In a stream, **memory is the real constraint**: the heap keeps O(k) no matter how many values arrive.

Each add is O(log k). For k = 1 it's a running max; for small k it's effectively O(1).

A small optimisation worth mentioning: once the heap is full, if val ≤ top, the push+pop is a no-op. Return the top without touching the heap.`,
  interview: {
    script: `"Only the k largest values seen so far can ever be the answer; anything smaller is out for good, since values are never removed from the stream. Among those k, the answer is the smallest. So I keep a min-heap capped at size k. In the constructor I add each starting number the same way add does. In add, I push the value, and if the heap now has more than k items I pop the minimum. The top is then the kth largest. Each add is O(log k), memory is O(k) regardless of how long the stream runs. JavaScript has no built-in heap, so I'd write a small array-based one with sift-up and sift-down."`,
    keywords: [
      { term: "Bounded heap", meaning: "Capped at k; memory doesn't grow with the stream." },
      { term: "Min-heap for the k largest", meaning: "Evicts the weakest candidate in O(log k)." },
      { term: "Sift up / sift down", meaning: "Restore the heap property after push / pop." },
    ],
    bonus: ["Skip the heap work when val ≤ top and the heap is full.", "Reuse add in the constructor instead of duplicating logic.", "Mention a balanced BST / order-statistic tree if deletions were also needed."],
    mistakes: ["Using a max-heap and popping k times per add (O(k log n))", "Forgetting the heap can start smaller than k", "Re-sorting the array on every add (O(n log n) per call)"],
    followUps: [
      { q: "What if values could also be removed?", a: "A heap can't delete arbitrary values cheaply. Use an order-statistic tree, or two heaps with lazy deletion (a removal-count map)." },
      { q: "Running median of a stream?", a: "Two heaps: a max-heap for the lower half and a min-heap for the upper half, kept within one element in size." },
      { q: "Top k frequent words in a stream?", a: "Count map plus a min-heap of size k keyed by count (tie-break by word)." },
    ],
  },
  starter: `class KthLargest {
  constructor(k: number, nums: number[]) {

  }

  add(val: number): number {

  }
}`,
  tests: [
    {
      args: [
        ["KthLargest", "add", "add", "add", "add", "add"],
        [[3, [4, 5, 8, 2]], [3], [5], [10], [9], [4]],
      ],
      expected: [null, 4, 5, 5, 8, 8],
    },
    {
      args: [
        ["KthLargest", "add", "add", "add", "add", "add"],
        [[1, []], [-3], [-2], [-4], [0], [4]],
      ],
      expected: [null, -3, -2, -2, 0, 4],
      label: "Empty start, k = 1 (running max)",
    },
    {
      args: [
        ["KthLargest", "add", "add", "add", "add"],
        [[2, [0]], [-1], [1], [-2], [-4]],
      ],
      expected: [null, -1, 0, 0, 0],
      label: "Heap starts below k",
    },
    {
      args: [
        ["KthLargest", "add", "add", "add"],
        [[3, [5, 5, 5]], [1], [5], [6]],
      ],
      expected: [null, 5, 5, 5],
      label: "Duplicates and a value below the top",
    },
  ],
};

export default note;
