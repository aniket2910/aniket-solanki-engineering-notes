import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "daily-temperatures",
  pattern: "Monotonic decreasing stack of indexes",
  topics: ["Array", "Stack", "Monotonic Stack"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Bloomberg", "Uber", "Salesforce", "Zomato"],
  gist: "Next greater element, but the answer is a distance — so the stack must hold indexes, not values.",
  statement: `\`temperatures\` has one reading per day. For every day, work out **how many days you must wait** for a strictly warmer one. Use \`0\` when a warmer day never comes.`,
  constraints: ["1 ≤ temperatures.length ≤ 10⁵", "30 ≤ temperatures[i] ≤ 100"],
  examples: [
    { input: "temperatures = [73, 74, 75, 71, 69, 72, 76, 73]", output: "[1, 1, 4, 2, 1, 1, 0, 0]", explain: "Day 2 (75) waits until day 6 (76): 4 days." },
    { input: "temperatures = [30, 40, 50, 60]", output: "[1, 1, 1, 0]" },
    { input: "temperatures = [30, 60, 90]", output: "[1, 1, 0]" },
  ],
  predict: [
    { input: "temperatures = [70, 70, 71]", output: "[2, 1, 0]", why: "Equal isn't warmer. Pop only on strictly greater, so the first 70 waits for 71." },
    { input: "temperatures = [90, 80, 70]", output: "[0, 0, 0]", why: "Strictly decreasing: nothing is ever popped." },
    { input: "Stack of indexes after [73, 74, 75, 71, 69]", output: "[2, 3, 4]", why: "0 and 1 were answered; 75, 71, 69 are still waiting (decreasing temperatures)." },
  ],
  edgeCases: ["Equal temperatures (not warmer)", "Strictly decreasing (all zeros)", "Strictly increasing (all ones except the last)", "Single day", "10⁵ days — O(n²) is too slow"],
  hints: [
    "This is 'next greater element' with a twist: you need how far away it is. What must you remember about each waiting day so you can compute that?",
    "Store indexes in the stack, not temperatures. You can always read the temperature through the index.",
    "Keep a stack of indexes with decreasing temperatures. For each day i, while temperatures[top] < temperatures[i], pop and set answer[top] = i − top. Then push i. Unpopped days keep 0.",
  ],
  approaches: [
    {
      name: "Scan forward from each day",
      idea: "For each day, walk right until a warmer day appears. Simple and correct, but O(n²) on a decreasing run — about 5 × 10⁹ steps at n = 10⁵.",
      complexity: { time: "O(n²)", space: "O(1) extra", why: "Each of n days may scan up to n days ahead." },
      code: `function dailyTemperatures(temperatures: number[]): number[] {
  const n = temperatures.length;
  const answer = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (temperatures[j] > temperatures[i]) {
        answer[i] = j - i;
        break;
      }
    }
  }
  return answer;
}`,
    },
    {
      name: "Monotonic stack of indexes",
      idea: "The stack holds indexes of days still waiting for a warmer day, with temperatures decreasing from bottom to top. Each new day pops every colder waiting day and fills in the distance i − index. Then it waits itself.",
      complexity: { time: "O(n)", space: "O(n)", why: "Every index is pushed once and popped at most once. The stack can hold n indexes on a decreasing input." },
      code: `function dailyTemperatures(temperatures: number[]): number[] {
  const answer = new Array(temperatures.length).fill(0);
  const stack: number[] = [];
  for (let i = 0; i < temperatures.length; i++) {
    while (stack.length && temperatures[stack[stack.length - 1]] < temperatures[i]) {
      const j = stack.pop()!;
      answer[j] = i - j;
    }
    stack.push(i);
  }
  return answer;
}`,
    },
  ],
  complexityTalk: `At n = 10⁵ the brute force is up to ~5 × 10⁹ comparisons on a decreasing input — far too slow. The monotonic stack is O(n) because each index is pushed and popped at most once, so the inner \`while\` runs at most n times over the whole scan.

**Store indexes, not values** — the general rule for monotonic stacks. From an index you get both the value and the position; from a value you lose the position.

**O(1) extra space alternative:** scan from the right and "jump" using already-computed answers: from day i, look at j = i + 1 and keep jumping \`j += answer[j]\` while temperatures[j] ≤ temperatures[i] (stop if answer[j] is 0). Still amortised O(n). Good to mention as a bonus; the stack is the expected answer.`,
  interview: {
    script: `"For each day I need the distance to the next warmer day — that's next greater element with distances, so I'll keep a monotonic stack of indexes. The stack holds days still waiting for something warmer, with temperatures decreasing from bottom to top. For each new day, while the day on top of the stack is colder, I pop it and its answer is the current index minus its index. Then I push the current day. Days never popped stay zero. Each index is pushed once and popped at most once, so it's O(n) time and O(n) space, versus O(n squared) for scanning forward from every day."`,
    keywords: [
      { term: "Monotonic decreasing stack", meaning: "Waiting days, coldest on top." },
      { term: "Indexes, not values", meaning: "Distance needs the position; the value is one lookup away." },
      { term: "Strictly greater", meaning: "Equal temperatures don't count as warmer: pop on `<`, not `<=`." },
    ],
    bonus: ["State the push/pop amortised argument.", "Mention the right-to-left jump trick with O(1) extra space.", "Name it as a variant of Next Greater Element."],
    mistakes: ["Storing temperatures instead of indexes", "Popping on `<=` (treats equal as warmer)", "Initialising answer with −1 instead of 0", "Calling it O(n²) because of the nested loop"],
    followUps: [
      { q: "Stock Span problem?", a: "Same idea backwards: for each price, pop previous days with price ≤ today and add their spans. Distance to the previous greater element." },
      { q: "Largest Rectangle in Histogram?", a: "Monotonic increasing stack of indexes: when a bar pops, the current index is its right boundary and the new top is its left boundary; area = height × width. O(n)." },
      { q: "Do it without a stack?", a: "Right to left, jump with j += answer[j] while temperatures[j] ≤ temperatures[i]. Amortised O(n), O(1) extra." },
    ],
  },
  starter: `function dailyTemperatures(temperatures: number[]): number[] {

}`,
  tests: [
    { args: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] },
    { args: [[30, 40, 50, 60]], expected: [1, 1, 1, 0] },
    { args: [[30, 60, 90]], expected: [1, 1, 0] },
    { args: [[70, 70, 71]], expected: [2, 1, 0], label: "Equal is not warmer" },
    { args: [[90, 80, 70]], expected: [0, 0, 0], label: "Strictly decreasing" },
    { args: [[50]], expected: [0], label: "Single day" },
  ],
};

export default note;
