import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "last-stone-weight",
  pattern: "Max-heap simulation",
  topics: ["Array", "Heap (Priority Queue)"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg", "Adobe"],
  gist: "Repeatedly take the two heaviest: exactly what a max-heap does in O(log n) instead of re-sorting each round.",
  statement: `\`stones\` holds the weights of some stones. Keep taking the **two heaviest** and knocking them together:

- equal weights: both are gone,
- different weights: the lighter one is gone, and the heavier one loses that much weight.

Return the weight of the stone that remains, or \`0\` if nothing does.`,
  constraints: ["1 ≤ stones.length ≤ 30", "1 ≤ stones[i] ≤ 1000"],
  examples: [
    { input: "stones = [2, 7, 4, 1, 8, 1]", output: "1", explain: "8,7 → 1 · 4,2 → 2 · 2,1 → 1 · 1,1 → 0 · left with [1]." },
    { input: "stones = [1]", output: "1" },
  ],
  predict: [
    { input: "stones = [2, 2]", output: "0", why: "Equal stones destroy each other." },
    { input: "stones = [10, 4, 2]", output: "4", why: "10,4 → 6; 6,2 → 4." },
    { input: "stones = [3, 3, 3]", output: "3", why: "Two 3s cancel, one remains." },
  ],
  edgeCases: ["Single stone", "Two equal stones (answer 0)", "All stones equal (parity decides)", "One very heavy stone"],
  hints: [
    "Each round needs the two largest values. What does re-sorting every round cost?",
    "After smashing, a new value goes back in and the two largest are needed again: insert + extract-max, repeatedly.",
    "Use a max-heap. While it has more than one stone: pop y, pop x; if y > x push y − x. Return the top, or 0 if empty.",
  ],
  approaches: [
    {
      name: "Sort every round",
      idea: "Sort descending, smash the first two, put the remainder back, repeat. Fine for n ≤ 30, but each round is a full sort.",
      complexity: { time: "O(n² log n)", space: "O(n)", why: "Up to n rounds, each an O(n log n) sort." },
      code: `function lastStoneWeight(stones: number[]): number {
  const a = [...stones];
  while (a.length > 1) {
    a.sort((p, q) => q - p);
    const y = a.shift()!;
    const x = a.shift()!;
    if (y !== x) a.push(y - x);
  }
  return a.length ? a[0] : 0;
}`,
    },
    {
      name: "Max-heap",
      idea: "Build a max-heap of all stones. Each round pops the two heaviest in O(log n) and pushes the difference back if non-zero. The heap keeps the order without re-sorting.",
      complexity: { time: "O(n log n)", space: "O(n)", why: "At most n − 1 rounds, each a constant number of O(log n) heap operations." },
      code: `class MaxHeap {
  private a: number[] = [];
  get size() {
    return this.a.length;
  }
  push(v: number) {
    const a = this.a;
    a.push(v);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p] >= a[i]) break;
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
        if (l < a.length && a[l] > a[m]) m = l;
        if (r < a.length && a[r] > a[m]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

function lastStoneWeight(stones: number[]): number {
  const heap = new MaxHeap();
  for (const s of stones) heap.push(s);
  while (heap.size > 1) {
    const y = heap.pop();
    const x = heap.pop();
    if (y !== x) heap.push(y - x);
  }
  return heap.size ? heap.pop() : 0;
}`,
    },
  ],
  complexityTalk: `With n ≤ 30 anything passes, so the question is a **data-structure recognition** test: "repeatedly take the largest, then put something back" is the definition of a priority queue.

Heap ops are O(log n), so the whole simulation is O(n log n). Building the heap by n pushes is O(n log n); bottom-up heapify would be O(n), a nice aside.

Because the weights are ≤ 1000, a counting-array (bucket) approach is also possible: walk weights from high to low, O(n + W).`,
  interview: {
    script: `"Every round I need the two heaviest stones, and then I may insert a new one — that's exactly a max-heap's job. I push all stones into a max-heap. While there's more than one stone, I pop the heaviest y and the next x. If they differ I push y minus x back; if equal, both are gone. When the loop ends I return the remaining stone or 0. Each round is O(log n), so it's O(n log n) overall with O(n) space. JavaScript has no heap, so I write a small array-based max-heap."`,
    keywords: [
      { term: "Priority queue", meaning: "Repeatedly extract the max while inserting new values." },
      { term: "Simulation", meaning: "Follow the rules exactly; the data structure makes it fast." },
      { term: "Heapify O(n)", meaning: "Bottom-up build is linear, faster than n pushes." },
    ],
    bonus: ["Mention bottom-up heapify is O(n).", "Mention the bucket-count alternative given small weights.", "Contrast with Last Stone Weight II (a DP / subset-sum problem, not a heap)."],
    mistakes: ["Forgetting to return 0 when the heap empties", "Pushing 0 back when the stones are equal (harmless but extra work)", "Using a min-heap", "Array sort comparator returning a boolean"],
    followUps: [
      { q: "Last Stone Weight II (any two stones)?", a: "It becomes partitioning stones into two groups with the smallest difference: a subset-sum DP up to total/2." },
      { q: "Simulate with weights up to 1000 and n huge?", a: "Count stones per weight and walk from the heaviest bucket down: O(n + W)." },
    ],
  },
  starter: `function lastStoneWeight(stones: number[]): number {

}`,
  tests: [
    { args: [[2, 7, 4, 1, 8, 1]], expected: 1 },
    { args: [[1]], expected: 1, label: "Single stone" },
    { args: [[2, 2]], expected: 0, label: "Equal stones cancel" },
    { args: [[10, 4, 2]], expected: 4 },
    { args: [[3, 3, 3]], expected: 3, label: "Odd count of equal stones" },
  ],
};

export default note;
