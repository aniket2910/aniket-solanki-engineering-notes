import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "sliding-window-maximum",
  pattern: "Monotonic decreasing deque",
  topics: ["Array", "Queue", "Sliding Window", "Heap (Priority Queue)", "Monotonic Queue"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Apple", "Bloomberg", "Uber", "Citadel"],
  gist: "A smaller element behind a bigger, newer one can never be a window max again. Drop it, and the deque's front is always the answer.",
  statement: `A frame that shows \`k\` neighbouring numbers moves over \`nums\`, one step at a time from left to right. Write down the **biggest number in the frame** at every stop.`,
  constraints: ["1 ≤ nums.length ≤ 10⁵", "-10⁴ ≤ nums[i] ≤ 10⁴", "1 ≤ k ≤ nums.length"],
  examples: [
    { input: "nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3", output: "[3, 3, 5, 5, 6, 7]" },
    { input: "nums = [1], k = 1", output: "[1]" },
  ],
  predict: [
    { input: "nums = [9, 8, 7, 6], k = 2", output: "[9, 8, 7]", why: "Decreasing input: the max leaves the window each time, so the deque's front expires." },
    { input: "nums = [1, 2, 3, 4], k = 4", output: "[4]", why: "One window covering everything." },
    { input: "nums = [4, 4, 4], k = 2", output: "[4, 4]", why: "Equal values: popping ties (or keeping them) both work if expiry is by index." },
  ],
  edgeCases: ["k = 1 (output equals input)", "k = n (single max)", "Strictly decreasing input (expiry from the front)", "Strictly increasing input", "Duplicates"],
  hints: [
    "If a new element arrives that is larger than some older element in the window, can that older element ever be a maximum again?",
    "So you only need the candidates that are larger than everything after them: a decreasing sequence. Which data structure lets you remove from both ends?",
    "Keep a deque of indices with decreasing values. For each i: pop the back while nums[back] ≤ nums[i]; push i; drop the front if it is ≤ i − k; once i ≥ k − 1, output nums[front].",
  ],
  approaches: [
    {
      name: "Scan every window",
      idea: "For each window, scan its k elements for the max. O(n·k): 10¹⁰ in the worst case.",
      complexity: { time: "O(n · k)", space: "O(1) extra", why: "n − k + 1 windows, k work each." },
      code: `function maxSlidingWindow(nums: number[], k: number): number[] {
  const out: number[] = [];
  for (let i = 0; i + k <= nums.length; i++) {
    let max = -Infinity;
    for (let j = i; j < i + k; j++) max = Math.max(max, nums[j]);
    out.push(max);
  }
  return out;
}`,
    },
    {
      name: "Max-heap with lazy deletion",
      idea: "Push [value, index] into a max-heap. Before reading the top, pop entries whose index has left the window. The heap may hold stale entries, but they are removed when they reach the top.",
      complexity: { time: "O(n log n)", space: "O(n)", why: "n pushes and at most n pops, each O(log n); stale entries can pile up to n." },
      code: `function maxSlidingWindow(nums: number[], k: number): number[] {
  const heap: number[][] = [];
  const up = (i: number) => {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] >= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const down = (i: number) => {
    for (;;) {
      let m = i;
      const l = 2 * i + 1;
      const r = l + 1;
      if (l < heap.length && heap[l][0] > heap[m][0]) m = l;
      if (r < heap.length && heap[r][0] > heap[m][0]) m = r;
      if (m === i) return;
      [heap[m], heap[i]] = [heap[i], heap[m]];
      i = m;
    }
  };
  const pop = () => {
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      down(0);
    }
  };
  const out: number[] = [];
  for (let i = 0; i < nums.length; i++) {
    heap.push([nums[i], i]);
    up(heap.length - 1);
    if (i >= k - 1) {
      while (heap[0][1] <= i - k) pop();
      out.push(heap[0][0]);
    }
  }
  return out;
}`,
    },
    {
      name: "Monotonic deque",
      idea: "Keep indices whose values are strictly decreasing from front to back. A new value evicts every smaller-or-equal value at the back (they can never win again), and the front is evicted when it slides out of the window. The front is always the current max.",
      complexity: { time: "O(n)", space: "O(k)", why: "Each index is pushed once and popped at most once; the deque holds at most k indices." },
      code: `function maxSlidingWindow(nums: number[], k: number): number[] {
  const dq: number[] = new Array(nums.length);
  let head = 0;
  let tail = 0;
  const out: number[] = [];
  for (let i = 0; i < nums.length; i++) {
    while (tail > head && nums[dq[tail - 1]] <= nums[i]) tail--;
    dq[tail++] = i;
    if (dq[head] <= i - k) head++;
    if (i >= k - 1) out.push(nums[dq[head]]);
  }
  return out;
}`,
    },
  ],
  complexityTalk: `n = 10⁵ with k up to n makes O(n·k) a timeout. The heap gets O(n log n) and is a fine intermediate answer. The deque is the optimum: **amortised O(1)** per element because each index enters and leaves the deque once, even though one step may pop many.

JavaScript note: \`Array.shift()\` is O(n), so a deque built on shift can quietly become O(n·k). Use a head index (as above) or a ring buffer.`,
  interview: {
    script: `"If a new number is bigger than an older one in the window, the older one can never be a maximum again, since the new one is bigger and stays longer. So I keep a deque of indices whose values are decreasing. For each new index I pop from the back while those values are less than or equal to the new value, then push the new index. If the front index has slid out of the window, I drop it from the front. Once the first full window is formed, the front is the max. Every index is pushed and popped at most once, so it's O(n) total, with O(k) space. In JavaScript I use a head pointer rather than shift, which is O(n)."`,
    keywords: [
      { term: "Monotonic deque", meaning: "Values decrease front to back; the front is the max." },
      { term: "Dominated element", meaning: "Older and smaller than a newer element: useless forever." },
      { term: "Amortised O(1)", meaning: "Each index enters and leaves once." },
      { term: "Store indices, not values", meaning: "Needed to know when the front expires." },
    ],
    bonus: ["Mention the heap version and why the deque beats it.", "Warn about Array.shift being O(n) in JS.", "Mention the block-prefix/suffix-max O(n) alternative."],
    mistakes: ["Storing values instead of indices (can't detect expiry)", "Expiry check `< i − k` instead of `<= i − k`", "Outputting before the first window is full", "Using shift() in a hot loop"],
    followUps: [
      { q: "Sliding window minimum?", a: "Same deque with the comparison flipped (increasing deque)." },
      { q: "Shortest Subarray with Sum at Least K?", a: "Monotonic deque over prefix sums: pop the front while prefix[i] − prefix[front] ≥ K, pop the back while prefix[back] ≥ prefix[i]." },
      { q: "Sliding window median?", a: "Two heaps (max-heap low half, min-heap high half) with lazy deletion, O(n log k)." },
    ],
  },
  starter: `function maxSlidingWindow(nums: number[], k: number): number[] {

}`,
  tests: [
    { args: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expected: [3, 3, 5, 5, 6, 7] },
    { args: [[1], 1], expected: [1], label: "Single element" },
    { args: [[9, 8, 7, 6], 2], expected: [9, 8, 7], label: "Decreasing (front expires)" },
    { args: [[1, 2, 3, 4], 4], expected: [4], label: "k = n" },
    { args: [[4, 4, 4], 2], expected: [4, 4], label: "Duplicates" },
    { args: [[1, -1], 1], expected: [1, -1], label: "k = 1" },
  ],
};

export default note;
