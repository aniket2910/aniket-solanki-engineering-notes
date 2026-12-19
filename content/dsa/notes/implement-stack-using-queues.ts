import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "implement-stack-using-queues",
  pattern: "Rotate the queue after every push",
  topics: ["Stack", "Queue", "Design"],
  companies: ["Amazon", "Microsoft", "Google", "Bloomberg", "Adobe", "Apple"],
  gist: "Build LIFO out of FIFO — pick which operation pays the O(n) cost, and say why.",
  statement: `Build a stack (last in, first out) out of **queues**. \`MyStack\` needs:

- \`push(x)\`: put a value on top.
- \`pop()\`: remove and return the top value.
- \`top()\`: look at the top value.
- \`empty()\`: is there nothing in it?

Use the queues only as queues: add at the back, read or remove at the front, and check the size.`,
  constraints: ["1 ≤ x ≤ 9", "At most 100 calls to push, pop, top and empty", "pop and top are only called on a non-empty stack"],
  examples: [
    {
      input: `["MyStack","push","push","top","pop","empty"]
[[],[1],[2],[],[],[]]`,
      output: "[null,null,null,2,2,false]",
      explain: "Push 1, push 2. The top is 2; pop returns 2; 1 is still there, so empty is false.",
    },
  ],
  predict: [
    { input: "push(1), push(2), push(3), pop(), top()", output: "pop → 3, top → 2", why: "Last in, first out: 3 leaves first, 2 is now on top." },
    { input: "push(5), pop(), empty()", output: "pop → 5, empty → true", why: "The only element is gone." },
    { input: "Queue after push(1), push(2), push(3) with the rotate approach", output: "front → [3, 2, 1] ← back", why: "Each push moves every older element behind the new one, so the newest is always at the front." },
  ],
  edgeCases: ["Pop down to empty, then push again", "top() must not remove", "One element only", "Alternating push and pop"],
  hints: [
    "A queue gives you the oldest element. A stack must give you the newest. After a push, where do you want the newest element to sit?",
    "If the newest element is always at the front of the queue, pop and top become plain queue operations. How can a push move it there?",
    "Push x to the back, then dequeue and re-enqueue the other size − 1 elements. Now x is at the front: pop = dequeue, top = peek.",
  ],
  approaches: [
    {
      name: "Two queues, costly pop",
      idea: "Push is a plain enqueue into `q1`. To pop, move all but the last element of `q1` into `q2`; the one left is the top. Then swap the queues. Push is O(1), pop and top are O(n).",
      complexity: { time: "push O(1), pop/top O(n)", space: "O(n)", why: "Every pop shuffles n − 1 elements across to the other queue." },
      code: `class MyStack {
  private q1: number[] = [];
  private q2: number[] = [];

  push(x: number): void {
    this.q1.push(x);
  }

  pop(): number {
    while (this.q1.length > 1) this.q2.push(this.q1.shift()!);
    const top = this.q1.shift()!;
    [this.q1, this.q2] = [this.q2, this.q1];
    return top;
  }

  top(): number {
    const top = this.pop();
    this.q1.push(top);
    return top;
  }

  empty(): boolean {
    return this.q1.length === 0;
  }
}`,
    },
    {
      name: "One queue, rotate on push",
      idea: "Enqueue x, then rotate the queue size − 1 times (dequeue from the front, enqueue at the back). The newest element ends up at the front, so the queue's front order is exactly the stack's top-down order. Pop and top are O(1).",
      complexity: { time: "push O(n), pop/top/empty O(1)", space: "O(n)", why: "Each push rotates the n − 1 older elements once; the other operations touch only the front." },
      code: `class MyStack {
  private q: number[] = [];

  push(x: number): void {
    this.q.push(x);
    for (let i = 0; i < this.q.length - 1; i++) this.q.push(this.q.shift()!);
  }

  pop(): number {
    return this.q.shift()!;
  }

  top(): number {
    return this.q[0];
  }

  empty(): boolean {
    return this.q.length === 0;
  }
}`,
    },
  ],
  complexityTalk: `A queue can only hand back its oldest element, so one side has to pay O(n) to reverse the order. The real question is **which side pays**.

- **Costly pop** suits push-heavy workloads.
- **Costly push** (rotate) suits read-heavy workloads: \`top\` and \`pop\` are O(1), and the stack is always in "ready" order.

There is no O(1)-for-everything answer with queues alone — unlike Queue-using-Stacks, where amortisation saves the day, because here each pop needs a fresh O(n) shuffle.

**JavaScript note:** \`Array.prototype.shift\` is O(n) itself on large arrays. In an interview, say "assume a real queue with O(1) dequeue" or build one with a head index or linked list.`,
  interview: {
    script: `"A queue gives the oldest element and a stack needs the newest, so one operation has to reverse the order. I'll make push pay for it. I enqueue the new element, then rotate the queue size minus one times — dequeue from the front and enqueue at the back — so the new element ends up at the front. That keeps the whole queue in stack order: pop is a dequeue, top is a peek, empty checks the size, all O(1). Push is O(n). If the workload were push-heavy, I'd flip it: O(1) push and an O(n) pop that drains into a second queue."`,
    keywords: [
      { term: "LIFO vs FIFO", meaning: "Stack returns the newest; queue returns the oldest." },
      { term: "Rotation", meaning: "Dequeue + enqueue n − 1 times to bring the newest to the front." },
      { term: "Cost placement", meaning: "Choose whether push or pop pays O(n), based on the workload." },
    ],
    bonus: ["Offer both trade-offs and pick based on read vs write frequency.", "Do it with one queue, not two.", "Point out that JS `shift()` is not O(1) and how to fix it."],
    mistakes: ["Rotating `size` times instead of `size − 1` (the new element goes back to the end)", "Using array `pop()` — that is a stack operation, not allowed", "top() that removes the element", "Forgetting to swap queues in the two-queue version"],
    followUps: [
      { q: "Which is better, costly push or costly pop?", a: "Depends on the ratio. If tops and pops dominate, rotate on push; if pushes dominate and pops are rare, enqueue on push and shuffle on pop." },
      { q: "Can it be done with O(1) for every operation?", a: "Not with plain queues: each pop of the newest element needs the n − 1 older ones moved out of the way. Use a deque or a real stack." },
      { q: "Implement a queue with stacks?", a: "Two stacks: push into `in`, pop from `out`, and refill `out` from `in` only when `out` is empty. Amortised O(1)." },
    ],
  },
  starter: `class MyStack {
  constructor() {

  }

  push(x: number): void {

  }

  pop(): number {

  }

  top(): number {

  }

  empty(): boolean {

  }
}`,
};

export default note;
