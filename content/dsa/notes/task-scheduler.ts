import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "task-scheduler",
  pattern: "Greedy: the most frequent task sets the frame",
  topics: ["Array", "Hash Table", "Greedy", "Sorting", "Heap (Priority Queue)", "Counting"],
  companies: ["Meta", "Amazon", "Google", "Microsoft", "Uber", "Bloomberg", "Salesforce"],
  gist: "The most frequent task needs (maxFreq − 1) gaps of length n between its copies; everything else fills those gaps. Answer = max(tasks, (maxFreq − 1)(n + 1) + countOfMax).",
  statement: `Each letter in \`tasks\` is a job that takes one time slot. After running a job, the **same** letter must wait until at least \`n\` other slots have passed; a slot may also stay empty. The order is up to you.

What is the **smallest number of slots** that finishes everything?`,
  constraints: ["1 ≤ tasks.length ≤ 10⁴", "tasks[i] is an uppercase English letter", "0 ≤ n ≤ 100"],
  examples: [
    { input: 'tasks = ["A","A","A","B","B","B"], n = 2', output: "8", explain: "A B idle A B idle A B." },
    { input: 'tasks = ["A","C","A","B","D","B"], n = 1', output: "6", explain: "A B A B C D — enough variety that no idle is needed." },
  ],
  predict: [
    { input: 'tasks = ["A","A","A","B","B","B"], n = 3', output: "10", why: "(3 − 1) · (3 + 1) + 2 = 10: A B _ _ A B _ _ A B." },
    { input: 'tasks = ["A","A","A","A","A","A","B","C","D","E","F","G"], n = 2', output: "16", why: "(6 − 1) · 3 + 1 = 16. The six other tasks fill some of the 10 idle slots." },
    { input: 'tasks = ["A"], n = 5', output: "1", why: "One task, no cooldown needed after the last run." },
  ],
  edgeCases: ["n = 0 → answer is tasks.length", "Several tasks share the max frequency", "So many distinct tasks that no idle is needed", "Single task"],
  hints: [
    "Only the counts matter, not the letters. Which task is hardest to schedule?",
    "Lay out the most frequent task with n slots after each copy except the last: that's (maxFreq − 1) blocks of size n + 1, plus a final row.",
    "Answer = max(tasks.length, (maxFreq − 1) · (n + 1) + countMax), where countMax is how many tasks have frequency maxFreq.",
  ],
  approaches: [
    {
      name: "Simulate cycles, most frequent first",
      idea: "Count tasks. Repeatedly fill one cycle of n + 1 slots: sort the remaining counts descending and run the top n + 1 distinct tasks, one each. If tasks remain after this cycle, the cycle costs n + 1 intervals (idles included); the last cycle costs only the tasks it ran.",
      complexity: { time: "O(T · 26 log 26 / (n + 1))", space: "O(26)", why: "About T / (n + 1) cycles, each sorting 26 counts; effectively O(T)." },
      code: `function leastInterval(tasks: string[], n: number): number {
  const counts = new Array<number>(26).fill(0);
  for (const t of tasks) counts[t.charCodeAt(0) - 65]++;
  let time = 0;
  let left = tasks.length;
  while (left > 0) {
    counts.sort((a, b) => b - a);
    let ran = 0;
    for (let i = 0; i <= n && i < 26 && counts[i] > 0; i++) {
      counts[i]--;
      ran++;
    }
    left -= ran;
    time += left > 0 ? n + 1 : ran;
  }
  return time;
}`,
    },
    {
      name: "Frame formula",
      idea: "The most frequent task, with frequency f, forces f − 1 full blocks of n + 1 slots plus a last row holding every task that also has frequency f. Other tasks fill the idle slots. If they overflow the frame, no idles are needed at all and the answer is just the number of tasks.",
      complexity: { time: "O(T)", space: "O(26)", why: "One counting pass; the formula is O(26)." },
      code: `function leastInterval(tasks: string[], n: number): number {
  const counts = new Array<number>(26).fill(0);
  for (const t of tasks) counts[t.charCodeAt(0) - 65]++;
  const maxFreq = Math.max(...counts);
  const countMax = counts.filter((c) => c === maxFreq).length;
  return Math.max(tasks.length, (maxFreq - 1) * (n + 1) + countMax);
}`,
    },
  ],
  complexityTalk: `Both are effectively linear: counting is O(T) and there are only 26 task types. The interviewer wants the **reasoning behind the formula**:

- The most frequent task (frequency f) needs f − 1 gaps of at least n between its copies → (f − 1) blocks of length n + 1.
- The last row holds one copy of every task with frequency f → + countMax.
- Every other task fits in the idle slots (each has frequency < f, so it never needs two copies in one block).
- If there are more tasks than slots, the frame stretches and nothing is idle → max with T.

The max-heap simulation is the version to reach for if the follow-up asks for the **actual schedule**, or if tasks have different durations.`,
  interview: {
    script: `"Only the counts matter. The most frequent task, with frequency f, is the bottleneck: its copies need at least n intervals between them, so they create f minus 1 blocks of size n plus 1, and the last row holds one copy of each task that also has frequency f. Every less frequent task fits into the idle slots of those blocks. If there are so many tasks that they overflow the frame, there's no idle time at all and the answer is just the number of tasks. So the answer is max of tasks.length and (f minus 1) times (n plus 1) plus the count of tasks with frequency f. O(T) time, O(1) space for 26 counters. For the actual schedule I'd use a max-heap plus a cooldown queue."`,
    keywords: [
      { term: "Bottleneck task", meaning: "The most frequent task decides the frame." },
      { term: "Idle slots", meaning: "(f − 1) · n slots, filled by other tasks." },
      { term: "countMax", meaning: "Tasks tied at max frequency add to the last row." },
      { term: "Max-heap + cooldown queue", meaning: "The simulation that produces the schedule." },
    ],
    bonus: ["Derive the formula with a drawing of the frame.", "Explain why the max with T is needed.", "Offer the heap simulation for the schedule itself."],
    mistakes: ["Forgetting countMax (ties for the max)", "Forgetting max(T, …) when there are many distinct tasks", "Counting idle time after the last task"],
    followUps: [
      { q: "Return the actual order?", a: "Max-heap of counts; each step pop the most frequent available task, run it, and park it in a queue until time + n; push it back when it's ready." },
      { q: "Tasks must run in the given order (Task Scheduler II)?", a: "No reordering: walk the list, track the next allowed day for each task in a map, and jump the clock forward when needed." },
      { q: "Rearrange a string so equal letters are k apart?", a: "Same heap + cooldown queue; return \"\" if the heap empties while letters are still waiting." },
    ],
  },
  starter: `function leastInterval(tasks: string[], n: number): number {

}`,
  tests: [
    { args: [["A", "A", "A", "B", "B", "B"], 2], expected: 8 },
    { args: [["A", "C", "A", "B", "D", "B"], 1], expected: 6, label: "No idle needed" },
    { args: [["A", "A", "A", "B", "B", "B"], 3], expected: 10 },
    { args: [["A", "A", "A", "A", "A", "A", "B", "C", "D", "E", "F", "G"], 2], expected: 16 },
    { args: [["A"], 5], expected: 1, label: "Single task" },
    { args: [["A", "A", "B", "B"], 0], expected: 4, label: "No cooldown" },
  ],
};

export default note;
