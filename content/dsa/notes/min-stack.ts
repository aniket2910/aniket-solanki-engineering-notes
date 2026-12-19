import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "min-stack",
  pattern: "Store the running minimum with each entry",
  topics: ["Stack", "Design"],
  companies: ["Amazon", "Bloomberg", "Microsoft", "Google", "Meta", "Apple", "Goldman Sachs", "Oracle"],
  gist: "A stack only changes at the top, so the minimum 'as of this entry' never goes stale — save it alongside each value.",
  statement: `Build a stack that can also tell you its smallest value, with **every operation in O(1)**:

- \`push(val)\`: put a value on top.
- \`pop()\`: remove the top value.
- \`top()\`: look at the top value.
- \`getMin()\`: the smallest value in the stack right now.`,
  constraints: ["-2³¹ ≤ val ≤ 2³¹ − 1", "pop, top and getMin are only called on a non-empty stack", "At most 3 × 10⁴ calls in total"],
  examples: [
    {
      input: `["MinStack","push","push","push","getMin","pop","top","getMin"]
[[],[-2],[0],[-3],[],[],[],[]]`,
      output: "[null,null,null,null,-3,null,0,-2]",
      explain: "After pushing −2, 0, −3 the min is −3. Pop removes −3; the top is 0 and the min goes back to −2.",
    },
  ],
  predict: [
    { input: "push(0), push(1), push(0), getMin(), pop(), getMin()", output: "0, 0", why: "Duplicate minimums: popping one 0 must leave the other counted. Storing the min per entry handles this for free." },
    { input: "push(5), push(3), push(7), pop(), pop(), getMin()", output: "5", why: "Once 3 is gone, the min reverts to what it was when 5 was on top." },
    { input: "Pairs stored after push(2), push(4), push(1)", output: "[2,2], [4,2], [1,1]", why: "Each entry is [value, min of everything at or below it]." },
  ],
  edgeCases: ["Duplicate minimum values", "Negative numbers and the 32-bit extremes", "Popping the current minimum", "Single element"],
  hints: [
    "Keeping one `min` variable works for push. What goes wrong on pop when the popped value was the minimum?",
    "When an element is on top, the elements below it never change until it's popped. So the minimum 'from here down' is fixed at push time.",
    "Store pairs `[val, minSoFar]` where `minSoFar = min(val, previous top's minSoFar)`. getMin reads the top pair's second field.",
  ],
  approaches: [
    {
      name: "Scan for the minimum",
      idea: "A plain array stack; getMin loops over every element. Push, pop and top are O(1), but getMin is O(n), which breaks the requirement.",
      complexity: { time: "getMin O(n), others O(1)", space: "O(n)", why: "getMin reads every element each call." },
      code: `class MinStack {
  private s: number[] = [];

  push(val: number): void {
    this.s.push(val);
  }

  pop(): void {
    this.s.pop();
  }

  top(): number {
    return this.s[this.s.length - 1];
  }

  getMin(): number {
    let m = Infinity;
    for (const v of this.s) m = Math.min(m, v);
    return m;
  }
}`,
    },
    {
      name: "Pairs of (value, min so far)",
      idea: "Each stack entry carries the minimum of itself and everything below it. Push computes it from the previous top in O(1); pop just discards the pair, and the new top already knows its own minimum.",
      complexity: { time: "O(1) for every operation", space: "O(n)", why: "Each operation reads or writes only the top entry; two numbers per element." },
      code: `class MinStack {
  private s: [number, number][] = [];

  push(val: number): void {
    const min = this.s.length ? Math.min(val, this.s[this.s.length - 1][1]) : val;
    this.s.push([val, min]);
  }

  pop(): void {
    this.s.pop();
  }

  top(): number {
    return this.s[this.s.length - 1][0];
  }

  getMin(): number {
    return this.s[this.s.length - 1][1];
  }
}`,
    },
  ],
  complexityTalk: `Everything is O(1) because a stack is only touched at its top, and the minimum of "this element and everything below" is decided at push time and never changes while that element is alive.

**Space tweak:** a separate \`mins\` stack that only grows when \`val <= currentMin\` saves memory when the minimum rarely changes. Use \`<=\`, not \`<\`, or duplicate minimums break on pop.

**O(1) extra space trick:** store \`2·val − min\` when a new minimum arrives, and decode on pop. It works, but it overflows 32-bit integers at the extremes — mention it as a curiosity, then prefer the pairs.

**Why not a heap?** A heap gives the min in O(1) but pop-from-the-middle is O(log n) and needs lazy deletion. The stack's LIFO order is what makes the simple answer possible.`,
  interview: {
    script: `"A single min variable breaks on pop, because if I pop the minimum I don't know the next one. But in a stack, the elements below the top never change while the top is there, so the minimum of 'this element and everything under it' is fixed when I push it. So each entry stores two things: the value and the minimum so far. Push computes min of the new value and the previous top's min. Pop just removes the pair, and the new top already carries the right minimum. top and getMin read the top pair. Every operation is O(1); space is O(n). To save memory I could keep a separate min stack that only grows when the value is less than or equal to the current min."`,
    keywords: [
      { term: "Auxiliary / min stack", meaning: "A parallel record of the minimum at each depth." },
      { term: "Snapshot at push time", meaning: "Elements below the top can't change, so their min can't go stale." },
      { term: "<= for duplicates", meaning: "Push to the min stack on equal values, or a duplicate min is lost on pop." },
    ],
    bonus: ["Explain why one variable fails (pop of the min).", "Offer the space-saving separate min stack with `<=`.", "Mention the 2·val − min encoding and its overflow risk."],
    mistakes: ["Single `min` variable, not restored on pop", "Separate min stack pushed only on `<` (duplicate minimums break)", "Initialising min to 0 instead of the first value", "getMin scanning the whole stack"],
    followUps: [
      { q: "Max stack with popMax()?", a: "popMax needs to remove from the middle: use a doubly linked list + a TreeMap (value → nodes) for O(log n), or two stacks with O(n) popMax." },
      { q: "Queue with O(1) getMin?", a: "Build it from two min-stacks (queue-with-two-stacks). The min is the smaller of the two tops' mins. Amortised O(1)." },
      { q: "Can you do it with O(1) extra space?", a: "Store encoded values: on a new min push 2·val − min and set min = val; on pop, if the stored value is below min, restore min = 2·min − stored. Watch for overflow." },
    ],
  },
  starter: `class MinStack {
  constructor() {

  }

  push(val: number): void {

  }

  pop(): void {

  }

  top(): number {

  }

  getMin(): number {

  }
}`,
};

export default note;
