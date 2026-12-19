import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "top-k-frequent-elements",
  pattern: "Count, then min-heap of size k / bucket sort",
  topics: ["Array", "Hash Table", "Divide and Conquer", "Sorting", "Heap (Priority Queue)", "Bucket Sort", "Counting"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Apple", "Bloomberg", "Uber", "Oracle", "Yelp"],
  gist: "Count frequencies, then pick the k largest counts. A size-k heap does it in O(n log k); bucketing by count does it in O(n).",
  statement: `Return the \`k\` values that appear **most often** in \`nums\`, in any order. There is never a tie for the last place. Do better than O(n log n).`,
  constraints: ["1 ≤ nums.length ≤ 10⁵", "-10⁴ ≤ nums[i] ≤ 10⁴", "k is in [1, number of distinct elements]", "The answer is unique"],
  examples: [
    { input: "nums = [1, 1, 1, 2, 2, 3], k = 2", output: "[1, 2]" },
    { input: "nums = [1], k = 1", output: "[1]" },
  ],
  predict: [
    { input: "nums = [4, 4, -1, -1, -1, 7], k = 1", output: "[-1]", why: "-1 appears three times." },
    { input: "nums = [5, 6, 7], k = 3", output: "[5, 6, 7] (any order)", why: "k equals the number of distinct values: return them all." },
    { input: "nums = [2, 2, 3, 3, 3, 1], k = 2", output: "[3, 2]", why: "Counts 3:3, 2:2, 1:1." },
  ],
  edgeCases: ["k equals the number of distinct values", "Single element", "Negative numbers", "One value dominating"],
  hints: [
    "First turn the array into something about frequencies. What structure counts in one pass?",
    "Now you need the k largest counts. Sorting all distinct values costs O(m log m). Can a heap of size k do better?",
    "A frequency is between 1 and n. Make buckets[f] = values occurring f times, then walk f from n down, collecting until you have k. That's O(n).",
  ],
  approaches: [
    {
      name: "Count, then sort by count",
      idea: "Build a frequency map, sort its entries by count descending, take the first k keys. Clear and correct, but O(m log m) for m distinct values, which the problem asks to beat.",
      complexity: { time: "O(n + m log m)", space: "O(m)", why: "One counting pass, then a sort of m entries." },
      code: `function topKFrequent(nums: number[], k: number): number[] {
  const freq = new Map<number, number>();
  for (const x of nums) freq.set(x, (freq.get(x) ?? 0) + 1);
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, k)
    .map(([v]) => v);
}`,
    },
    {
      name: "Count, then min-heap of size k",
      idea: "Push [count, value] pairs into a min-heap keyed by count, popping whenever its size exceeds k. The k survivors are the most frequent. Best when k ≪ m.",
      complexity: { time: "O(n + m log k)", space: "O(m + k)", why: "Counting is O(n); m heap operations on a heap of size ≤ k." },
      code: `function topKFrequent(nums: number[], k: number): number[] {
  const freq = new Map<number, number>();
  for (const x of nums) freq.set(x, (freq.get(x) ?? 0) + 1);
  const heap: number[][] = []; // [count, value], min-heap by count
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
    const last = heap.pop()!;
    if (!heap.length) return;
    heap[0] = last;
    let i = 0;
    for (;;) {
      let m = i;
      const l = 2 * i + 1;
      const r = l + 1;
      if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
      if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
      if (m === i) return;
      swap(i, m);
      i = m;
    }
  };
  for (const [value, count] of freq) {
    push([count, value]);
    if (heap.length > k) pop();
  }
  return heap.map(([, value]) => value);
}`,
    },
    {
      name: "Count, then bucket by frequency",
      idea: "A count is at most n, so index buckets by count: buckets[c] holds every value seen exactly c times. Walk c from n down to 1, collecting values until k are taken. No comparison sort at all.",
      complexity: { time: "O(n)", space: "O(n)", why: "Counting, bucketing and the walk are each linear; n + 1 buckets." },
      code: `function topKFrequent(nums: number[], k: number): number[] {
  const freq = new Map<number, number>();
  for (const x of nums) freq.set(x, (freq.get(x) ?? 0) + 1);
  const buckets: number[][] = Array.from({ length: nums.length + 1 }, () => []);
  for (const [value, count] of freq) buckets[count].push(value);
  const out: number[] = [];
  for (let c = nums.length; c >= 1 && out.length < k; c--) {
    for (const v of buckets[c]) {
      out.push(v);
      if (out.length === k) break;
    }
  }
  return out;
}`,
    },
  ],
  complexityTalk: `"Better than O(n log n)" is the explicit hint. Two answers satisfy it:

- **Heap of size k:** O(n + m log k). Great when k is small; also works when counts arrive as a stream.
- **Bucket sort by frequency:** O(n). Works because frequencies are bounded integers 1..n, so they can be array indices.

Quickselect on the distinct values by count is a third option (O(m) average). Mention it, but bucket sort is simpler to write correctly.`,
  interview: {
    script: `"First I count frequencies with a hash map in one pass. Then I need the k values with the highest counts. Sorting the entries would be m log m. A min-heap of size k gets that to m log k: I push each count-value pair and pop the smallest when the heap exceeds k, so the survivors are the top k. Even better: a frequency can only be between 1 and n, so I can bucket values by their count — bucket c holds everything seen exactly c times — and walk from the highest bucket down until I've collected k values. That's O(n) time and O(n) space."`,
    keywords: [
      { term: "Frequency map", meaning: "Value → count, one pass." },
      { term: "Min-heap of size k", meaning: "Keeps the k largest counts; O(m log k)." },
      { term: "Bucket sort", meaning: "Counts are bounded by n, so index by count: O(n)." },
    ],
    bonus: ["Present heap and bucket answers with when each is better.", "Mention quickselect as the O(m) average alternative.", "Point out the heap is keyed by count, not value."],
    mistakes: ["Heap keyed by value instead of count", "Max-heap of all m then popping k (works, O(m + k log m))", "Bucket array of size n instead of n + 1 (count n overflows)", "Returning counts instead of values"],
    followUps: [
      { q: "Top K Frequent Words with ties broken alphabetically?", a: "Heap ordered by (count, then reverse alphabetical) so the weakest pops first, or sort with a two-key comparator." },
      { q: "A stream too large for memory?", a: "Approximate: Count-Min Sketch for counts plus a heap of size k (heavy hitters), or Misra–Gries." },
    ],
  },
  starter: `function topKFrequent(nums: number[], k: number): number[] {

}`,
  tests: [
    { args: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2] },
    { args: [[1], 1], expected: [1], label: "Single element" },
    { args: [[4, 4, -1, -1, -1, 7], 1], expected: [-1], label: "Negative value wins" },
    { args: [[5, 6, 7], 3], expected: [5, 6, 7], label: "k = number of distinct values" },
    { args: [[2, 2, 3, 3, 3, 1], 2], expected: [3, 2] },
  ],
};

export default note;
