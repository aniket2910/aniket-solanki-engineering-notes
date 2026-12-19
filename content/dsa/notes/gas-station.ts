import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "gas-station",
  pattern: "Greedy: reset the start after any point the tank goes negative",
  topics: ["Array", "Greedy"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg", "Uber", "Apple"],
  gist: "If total gas ≥ total cost, a start exists. If the tank goes negative at station i, no station between the current start and i can work, so jump the start to i + 1.",
  statement: `Stations stand around a ring road. Station \`i\` sells \`gas[i]\` fuel, and driving on to the next station burns \`cost[i]\`. You begin at one of them with nothing in the tank, which can hold any amount.

Return the station from which a **full lap** is possible, or \`-1\` if none works. There is never more than one answer.`,
  constraints: ["n == gas.length == cost.length", "1 ≤ n ≤ 10⁵", "0 ≤ gas[i], cost[i] ≤ 10⁴"],
  examples: [
    { input: "gas = [1, 2, 3, 4, 5], cost = [3, 4, 5, 1, 2]", output: "3", explain: "From 3: tank 4−1=3, +5−2=6, +1−3=4, +2−4=2, +3−5=0. Back at 3." },
    { input: "gas = [2, 3, 4], cost = [3, 4, 3]", output: "-1", explain: "Total gas 9 < total cost 10." },
  ],
  predict: [
    { input: "gas = [5], cost = [4]", output: "0", why: "One station, enough fuel to loop back to itself." },
    { input: "gas = [3, 1, 1], cost = [1, 2, 2]", output: "0", why: "3−1=2, +1−2=1, +1−2=0. Never negative." },
    { input: "gas = [5, 1, 2, 3, 4], cost = [4, 4, 1, 5, 1]", output: "4", why: "Totals are 15 vs 15, and the last reset happens after station 3." },
  ],
  edgeCases: ["Single station", "Total gas < total cost → -1", "Total exactly equal (tank ends at 0)", "Answer is the last station"],
  hints: [
    "When is the trip impossible from every station, no matter the order?",
    "Start at s and suppose the tank first goes negative after station i. Could any station between s and i be a valid start?",
    "If sum(gas) < sum(cost) return -1. Otherwise scan once: tank += gas[i] − cost[i]; if tank < 0, start = i + 1 and tank = 0. Return start.",
  ],
  approaches: [
    {
      name: "Try every start",
      idea: "For each station, simulate the full loop and stop as soon as the tank goes negative. Return the first start that completes. Correct but quadratic.",
      complexity: { time: "O(n²)", space: "O(1)", why: "n starts, each simulating up to n legs." },
      code: `function canCompleteCircuit(gas: number[], cost: number[]): number {
  const n = gas.length;
  for (let start = 0; start < n; start++) {
    let tank = 0;
    let ok = true;
    for (let k = 0; k < n; k++) {
      const i = (start + k) % n;
      tank += gas[i] - cost[i];
      if (tank < 0) {
        ok = false;
        break;
      }
    }
    if (ok) return start;
  }
  return -1;
}`,
    },
    {
      name: "One pass with reset",
      idea: "If total gas is less than total cost, no start works. Otherwise scan once with a running tank from the candidate start. When the tank goes negative at station i, every station from the start through i fails too (each would arrive at i with no more fuel), so move the start to i + 1 and reset the tank. The final candidate is the answer.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass, a few counters." },
      code: `function canCompleteCircuit(gas: number[], cost: number[]): number {
  let total = 0;
  let tank = 0;
  let start = 0;
  for (let i = 0; i < gas.length; i++) {
    const diff = gas[i] - cost[i];
    total += diff;
    tank += diff;
    if (tank < 0) {
      start = i + 1;
      tank = 0;
    }
  }
  return total < 0 ? -1 : start;
}`,
    },
  ],
  complexityTalk: `n up to 10⁵ makes O(n²) 10¹⁰ — too slow. The one-pass version is O(n), O(1).

Two facts carry the proof, and the interviewer wants both:
1. **Skip lemma:** if starting at s you run dry at i, then any k between s and i also runs dry by i. You reached k from s with tank ≥ 0, so starting fresh at k gives the same or less fuel for the rest of the stretch.
2. **Existence:** if total gas ≥ total cost, the start after the last reset works. The part after it never goes negative, and the deficit before it is covered by the overall surplus.

Without fact 2 you'd need a second loop to verify the candidate — that's the usual follow-up probe.`,
  interview: {
    script: `"First, if total gas is less than total cost, no start can work, so return minus 1. Otherwise I scan once with a running tank from a candidate start. If the tank goes negative after station i, then no station from the start up to i can be the answer — each of them would reach i with at most as much fuel as I had, and I already ran dry. So I set the start to i plus 1 and reset the tank. Because the total is non-negative, the last candidate is guaranteed to complete the loop: the stretch after it never dips, and its surplus covers the earlier deficit. O(n) time, O(1) space."`,
    keywords: [
      { term: "Net gain (gas − cost)", meaning: "Only the difference per station matters." },
      { term: "Total ≥ 0", meaning: "Necessary and sufficient for a solution to exist." },
      { term: "Skip lemma", meaning: "Running dry at i rules out every start between s and i." },
      { term: "Prefix-sum minimum", meaning: "The start is right after the lowest point of the running sum." },
    ],
    bonus: ["Prove both the skip lemma and why the final candidate works.", "Mention the prefix-sum view: start after the minimum prefix.", "Note the uniqueness guarantee and what changes without it (any valid start)."],
    mistakes: ["Returning start without checking total", "Resetting start to i instead of i + 1", "Simulating the loop again (unnecessary given the total check)"],
    followUps: [
      { q: "Find every valid start?", a: "Compute prefix sums of gas − cost; a start s works iff the minimum of the rotated prefix sums is ≥ 0 — use the running minimum on a doubled array or a deque." },
      { q: "Tank has a capacity limit?", a: "The greedy proof breaks; simulate with capping, or reason per start with a monotonic structure." },
    ],
  },
  starter: `function canCompleteCircuit(gas: number[], cost: number[]): number {

}`,
  tests: [
    { args: [[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]], expected: 3 },
    { args: [[2, 3, 4], [3, 4, 3]], expected: -1, label: "Not enough gas" },
    { args: [[5], [4]], expected: 0, label: "Single station" },
    { args: [[3, 1, 1], [1, 2, 2]], expected: 0, label: "Tank ends at zero" },
    { args: [[5, 1, 2, 3, 4], [4, 4, 1, 5, 1]], expected: 4, label: "Answer is the last station" },
  ],
};

export default note;
