import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "implement-queue-using-stacks",
  pattern: "Two stacks, lazy transfer (amortised O(1))",
  topics: ["Stack", "Queue", "Design"],
  companies: ["Amazon", "Microsoft", "Meta", "Google", "Bloomberg", "Apple", "Oracle"],
  gist: "Pouring one stack into another reverses it — do it only when the output stack is empty, and every element moves at most once.",
  statement: `Build a queue (first in, first out) out of **two stacks**. \`MyQueue\` needs:

- \`push(x)\`: join at the back.
- \`pop()\`: remove and return the front value.
- \`peek()\`: look at the front value.
- \`empty()\`: is there nothing in it?

Touch the stacks only from the top: push, pop, peek and size. **Follow-up:** get every operation to **amortised O(1)**.`,
  constraints: ["1 ≤ x ≤ 9", "At most 100 calls to push, pop, peek and empty", "pop and peek are only called on a non-empty queue"],
  examples: [
    {
      input: `["MyQueue","push","push","peek","pop","empty"]
[[],[1],[2],[],[],[]]`,
      output: "[null,null,null,1,1,false]",
      explain: "1 went in first, so it's at the front for both peek and pop.",
    },
  ],
  predict: [
    { input: "push(1), push(2), pop(), push(3), pop(), pop()", output: "1, 2, 3", why: "FIFO order is kept even though 3 arrives after `out` was filled: 3 waits in `in` until `out` is empty." },
    { input: "push(1), push(2), push(3), then the first pop()", output: "1 — and `out` now holds [3, 2] (top is 2)", why: "The transfer reverses [1,2,3] into [3,2,1]; pop takes 1 and leaves 2 on top." },
    { input: "How many times does one element move between stacks in total?", output: "At most once", why: "It moves in → out once, then leaves from `out`. That's the amortised O(1) argument." },
  ],
  edgeCases: ["Push after a partial drain (must not refill `out` early)", "Pop until empty, then push again", "peek must not remove", "Single element"],
  hints: [
    "Pour a stack of plates into another stack. What happens to the order?",
    "Keep an input stack for pushes and an output stack for pops. When should elements move from input to output?",
    "Only transfer when the output stack is empty — then move everything. If you transfer while `out` still has elements, newer items would jump ahead of older ones.",
  ],
  approaches: [
    {
      name: "Costly push (keep one stack in queue order)",
      idea: "On every push, move everything from `s1` to `s2`, push x onto `s1`, and move everything back. The oldest element is always on top of `s1`, so pop and peek are O(1), but every push is O(n).",
      complexity: { time: "push O(n), pop/peek O(1)", space: "O(n)", why: "Each push shuttles all n elements out and back." },
      code: `class MyQueue {
  private s1: number[] = [];
  private s2: number[] = [];

  push(x: number): void {
    while (this.s1.length) this.s2.push(this.s1.pop()!);
    this.s1.push(x);
    while (this.s2.length) this.s1.push(this.s2.pop()!);
  }

  pop(): number {
    return this.s1.pop()!;
  }

  peek(): number {
    return this.s1[this.s1.length - 1];
  }

  empty(): boolean {
    return this.s1.length === 0;
  }
}`,
    },
    {
      name: "Input and output stacks, transfer lazily",
      idea: "Push goes onto `in`. Pop and peek read from `out`; if `out` is empty, pour all of `in` into it first, which reverses the order so the oldest is on top. Each element is pushed and popped at most twice in its lifetime.",
      complexity: { time: "Amortised O(1) per operation (worst single pop O(n))", space: "O(n)", why: "Every element crosses from `in` to `out` exactly once, so n operations do O(n) total work." },
      code: `class MyQueue {
  private in: number[] = [];
  private out: number[] = [];

  push(x: number): void {
    this.in.push(x);
  }

  private shift(): void {
    if (this.out.length === 0) {
      while (this.in.length) this.out.push(this.in.pop()!);
    }
  }

  pop(): number {
    this.shift();
    return this.out.pop()!;
  }

  peek(): number {
    this.shift();
    return this.out[this.out.length - 1];
  }

  empty(): boolean {
    return this.in.length === 0 && this.out.length === 0;
  }
}`,
    },
  ],
  complexityTalk: `**Amortised analysis** is the whole point of this question. A single pop can cost O(n) when \`out\` is empty and \`in\` holds n elements. But that transfer pays for the next n pops, which are O(1). Count per element: pushed onto \`in\`, popped from \`in\`, pushed onto \`out\`, popped from \`out\` — **four operations, ever**. So n queue operations cost O(n) total, O(1) each on average.

Say clearly: amortised O(1) is not worst-case O(1). If an interviewer needs a hard per-operation bound (real-time systems), this design doesn't give it.

Contrast with Stack-using-Queues: there, every pop of the newest element forces a fresh O(n) shuffle, so no amortised trick exists.`,
  interview: {
    script: `"I'll use two stacks: an input stack for pushes and an output stack for pops. Pouring one stack into another reverses the order, which turns LIFO into FIFO. Push just goes onto input. For pop or peek, if output is empty I move everything from input into output, so the oldest element lands on top; then I pop or peek output. The key rule is to transfer only when output is empty, otherwise newer elements would cut in front. Each element moves from input to output exactly once, so although one pop can be O(n), the total over n operations is O(n) — amortised O(1) per operation, O(n) space."`,
    keywords: [
      { term: "Amortised O(1)", meaning: "Average cost over a sequence; an occasional O(n) step is paid for by many O(1) steps." },
      { term: "Lazy transfer", meaning: "Refill the output stack only when it is empty." },
      { term: "Reversal by pouring", meaning: "Stack → stack reverses order; LIFO twice is FIFO." },
    ],
    bonus: ["Explain amortised cost with the 'each element moves once' argument.", "Distinguish amortised from worst-case.", "Reuse one helper for pop and peek."],
    mistakes: ["Transferring on every pop even when `out` is non-empty (breaks order)", "empty() checking only one stack", "Moving elements back from `out` to `in` after each pop (O(n) every time)", "peek() that pops"],
    followUps: [
      { q: "Is it worst-case O(1)?", a: "No. A pop right after many pushes is O(n). The guarantee is amortised: n operations take O(n) total." },
      { q: "Where does this show up for real?", a: "Functional languages build immutable queues this way (Okasaki's two-list queue), and it's the basis of a 'min-queue' built from two min-stacks." },
      { q: "Build a queue that reports its minimum in O(1)?", a: "Make both stacks min-stacks (each entry stores the running min). The queue's minimum is min(in.min, out.min)." },
    ],
  },
  starter: `class MyQueue {
  constructor() {

  }

  push(x: number): void {

  }

  pop(): number {

  }

  peek(): number {

  }

  empty(): boolean {

  }
}`,
};

export default note;
