import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "stacks-and-queues",
  title: "Stacks, queues & the monotonic stack",
  why: "The ten Stack and Queue problems use four ideas: LIFO matching, building one structure from another, the monotonic stack, and BFS with a queue. Spot which one a problem needs and the code is short.",
  minutes: 8,
  sections: [
    {
      heading: "Two access rules",
      body: `A **stack** gives back the newest item (last in, first out). A **queue** gives back the oldest (first in, first out). Both do their core operations in O(1).

| Operation | Stack (JS array) | Queue |
| :--- | :--- | :--- |
| Add | \`push\` O(1) | enqueue at the back O(1) |
| Remove | \`pop\` O(1) — newest | dequeue at the front O(1) — oldest |
| Peek | \`a[a.length - 1]\` | \`q[head]\` |

**JavaScript trap:** \`Array.prototype.shift()\` is O(n) on large arrays, because every element moves down one slot. For a real queue, keep a \`head\` index and read \`q[head++]\`, or process BFS level by level into a fresh array (as in **Rotting Oranges**). Saying this out loud is a cheap way to show depth.

**Which one to reach for:** "the most recent unfinished thing" → stack. "Things in the order they arrived" or "spread outward step by step" → queue.`,
    },
    {
      heading: "Pattern 1 — LIFO matching",
      body: `When the most recently opened thing must close first, a stack holds the open things.

\`\`\`ts
const pair: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
const stack: string[] = [];
for (const ch of s) {
  if (ch in pair) {
    if (stack.pop() !== pair[ch]) return false; // wrong type or nothing open
  } else stack.push(ch);
}
return stack.length === 0; // nothing left unclosed
\`\`\`

- **Valid Parentheses:** the stack holds unmatched openers.
- **Remove Outermost Parentheses:** one bracket type and a valid input, so the stack only ever holds '(' — its size (a depth counter) is all you need.
- **Evaluate Reverse Polish Notation:** the stack holds operands; each operator pops two (the first pop is the **right** operand) and pushes the result.

**Rule of thumb:** if a stack only ever holds one kind of item, replace it with a counter.`,
    },
    {
      heading: "Pattern 2 — Build one structure from another",
      body: `Design questions that check whether you understand the cost of each operation.

- **Queue using two stacks:** push into \`in\`; pop from \`out\`, refilling \`out\` from \`in\` only when \`out\` is empty. Pouring reverses order, so LIFO twice is FIFO. Each element moves at most once: **amortised O(1)**.
- **Stack using queues:** after each push, rotate the queue size − 1 times so the newest is at the front. Push is O(n), pop/top O(1). No amortised trick exists here — say which operation pays and why.
- **Min Stack:** store \`[value, minSoFar]\` per entry. Elements below the top never change while it's there, so the minimum saved at push time never goes stale. Everything O(1).

**Amortised vs worst case:** amortised O(1) means n operations cost O(n) in total; one single call may still be O(n). Interviewers like hearing the difference.`,
    },
    {
      heading: "Pattern 3 — The monotonic stack",
      body: `"For each element, find the next (or previous) greater/smaller element." The brute force scans right from every element: O(n²). A monotonic stack does it in one pass.

The stack holds the elements **still waiting** for their answer, kept in decreasing order (for "next greater"). When a new value arrives, it is the answer for every smaller value on top: pop them and record it. Then push the new value.

\`\`\`ts
const answer = new Array(nums.length).fill(-1);
const stack: number[] = []; // indexes, values decreasing bottom → top
for (let i = 0; i < nums.length; i++) {
  while (stack.length && nums[stack[stack.length - 1]] < nums[i]) {
    answer[stack.pop()!] = nums[i]; // or i - index for a distance
  }
  stack.push(i);
}
\`\`\`

**Why it's O(n):** each index is pushed once and popped at most once, so the inner \`while\` runs at most n times over the whole scan. Count pushes and pops, not loop nesting.

**Store indexes, not values:** an index gives both the value and the position, and survives duplicates.

| Problem | Twist |
| :--- | :--- |
| **Next Greater Element I** | Run over nums2, save answers in a map, look up nums1. |
| **Daily Temperatures** | Answer is a distance: \`i − index\`. Pop on strictly warmer. |
| **Next Greater Element II** | Circular: loop 2n times with \`i % n\`, push only in the first pass. |

**Variations:** next *smaller* → increasing stack, pop while top > x. *Previous* greater → scan right to left, or read the stack top before pushing. Largest Rectangle in Histogram and Trapping Rain Water are the hard cousins.`,
    },
    {
      heading: "Pattern 4 — Queue-driven BFS",
      body: `A queue processes things in the order they were discovered, so BFS visits cells in order of distance. On an unweighted grid, **BFS level = number of steps**.

**Multi-source BFS** puts every starting point in the queue at distance 0. **Rotting Oranges** seeds all rotten oranges at once; each level is one minute.

\`\`\`ts
let level = sources; // every source at distance 0
let steps = 0;
while (level.length) {
  const next = [];
  for (const [r, c] of level) {
    for (const [dr, dc] of dirs) {
      // skip out-of-bounds / visited; mark visited when ADDING to next
    }
  }
  level = next;
  steps++;
}
\`\`\`

**Mark a cell when it's enqueued, not when it's dequeued** — otherwise the same cell can be queued several times.`,
    },
    {
      heading: "Recognising the pattern",
      body: `| The problem says… | Reach for |
| :--- | :--- |
| Brackets, nesting, "undo", "most recent" | Stack (LIFO matching) |
| Evaluate an expression | Operand stack (plus an operator stack for infix) |
| Next / previous greater or smaller, "how many days until" | Monotonic stack of indexes |
| O(1) min/max alongside push/pop | Store the running min with each entry |
| Spread step by step, minimum moves, "minutes until" | BFS with a queue (multi-source if many starts) |
| "Implement X using Y" | State the cost of each operation and who pays |`,
    },
  ],
  keywords: [
    { term: "LIFO / FIFO", meaning: "Stack returns the newest item; queue returns the oldest." },
    { term: "Monotonic stack", meaning: "A stack kept sorted; elements pop when a new value answers them." },
    { term: "Amortised O(1)", meaning: "Total cost O(n) over n operations, even if one call is O(n)." },
    { term: "Multi-source BFS", meaning: "All starting points enter the queue at distance 0." },
    { term: "Auxiliary stack", meaning: "Extra per-entry state (like the running min) that can't go stale." },
  ],
  bonus: [
    "Justify monotonic-stack O(n) by counting pushes and pops.",
    "Mention that JS `shift()` is O(n) and how to avoid it.",
    "Replace a stack with a counter when it only ever holds one kind of item.",
    "Distinguish amortised from worst-case cost in design problems.",
  ],
  questions: [
    { q: "Why is a monotonic stack O(n) when it has a nested loop?", a: "Every element is pushed once and popped at most once. The inner while loop's total iterations across the whole scan are bounded by the number of pops, which is at most n." },
    { q: "Why store indexes in a monotonic stack?", a: "The index gives the value (one lookup) and the position (for distances), and it stays unique when values repeat." },
    { q: "Why is a queue from two stacks amortised O(1)?", a: "Each element is pushed onto `in`, moved once to `out`, and popped from `out`. Constant work per element over its lifetime, so n operations cost O(n)." },
    { q: "Why BFS rather than DFS for 'minimum minutes'?", a: "BFS on an unweighted graph reaches nodes in order of distance, so the first time a cell is reached is its shortest time. DFS has no such order." },
    { q: "How does Min Stack get O(1) getMin?", a: "Each entry stores the minimum of itself and everything below. Those elements can't change while the entry is on the stack, so the stored minimum stays correct." },
  ],
  recap: [
    "Stack = newest first (matching, undo, expressions); queue = oldest first (BFS, order of arrival).",
    "LIFO matching: push openers, pop and compare on closers, empty at the end.",
    "Design: queue from stacks is amortised O(1); stack from queues makes one side O(n); Min Stack saves the min per entry.",
    "Monotonic stack of indexes: pop what the new value answers, then push it — O(n) because each index pops once.",
    "Multi-source BFS: seed all sources, one level per step, mark on enqueue.",
  ],
};

export default note;
