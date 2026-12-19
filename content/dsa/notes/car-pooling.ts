import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "car-pooling",
  pattern: "Sweep line / difference array over pickup and drop-off points",
  topics: ["Array", "Sorting", "Heap (Priority Queue)", "Simulation", "Prefix Sum"],
  companies: ["Amazon", "Google", "Meta", "Uber", "Lyft", "Microsoft"],
  gist: "Turn each trip into +passengers at pickup and −passengers at drop-off. Sweep left to right; if the running load ever exceeds capacity, fail.",
  statement: `A car with \`capacity\` passenger seats drives in one direction only. Each entry of \`trips\` is \`[people, start, end]\`: that many people get in at kilometre \`start\` and get out at kilometre \`end\`.

Answer \`true\` if the car is never over capacity on the way, otherwise \`false\`.`,
  constraints: ["1 ≤ trips.length ≤ 1000", "trips[i].length == 3", "1 ≤ numPassengersᵢ ≤ 100", "0 ≤ fromᵢ < toᵢ ≤ 1000", "1 ≤ capacity ≤ 10⁵"],
  examples: [
    { input: "trips = [[2, 1, 5], [3, 3, 7]], capacity = 4", output: "false", explain: "Between km 3 and 5 there are 2 + 3 = 5 passengers." },
    { input: "trips = [[2, 1, 5], [3, 3, 7]], capacity = 5", output: "true" },
  ],
  predict: [
    { input: "trips = [[2, 1, 5], [3, 5, 7]], capacity = 3", output: "true", why: "Drop-off at 5 happens before the pickup at 5." },
    { input: "trips = [[9, 0, 1], [3, 3, 7]], capacity = 4", output: "false", why: "The first trip alone needs 9 seats." },
    { input: "trips = [[3, 2, 7], [3, 7, 9], [8, 3, 9]], capacity = 11", output: "true", why: "Max load is 3 + 8 = 11 on [3, 7) and 3 + 8 = 11 on [7, 9)." },
  ],
  edgeCases: ["Drop-off and pickup at the same kilometre (drop first)", "A single trip larger than capacity", "Trips not sorted", "Load exactly equal to capacity"],
  hints: [
    "The load only changes at pickup and drop-off points. What happens between them?",
    "Record +p at from and −p at to. If you process the points in order, the running sum is the load.",
    "Distances are ≤ 1000: use an array diff[0..1000]. diff[from] += p, diff[to] −= p, then prefix-sum and check against capacity.",
  ],
  approaches: [
    {
      name: "Count passengers at every kilometre",
      idea: "For each trip, add its passengers to every kilometre in [from, to). Then check whether any kilometre exceeds capacity. Simple, but each trip touches up to 1000 cells.",
      complexity: { time: "O(T · D)", space: "O(D)", why: "T trips, each spanning up to D = 1000 kilometres." },
      code: `function carPooling(trips: number[][], capacity: number): boolean {
  const load = new Array<number>(1001).fill(0);
  for (const [p, from, to] of trips) {
    for (let km = from; km < to; km++) {
      load[km] += p;
      if (load[km] > capacity) return false;
    }
  }
  return true;
}`,
    },
    {
      name: "Difference array sweep",
      idea: "Record each trip as two events: +p at `from` and −p at `to`. Sweep the kilometres in order, adding the events to a running load. Because drop-offs at `to` are added at the same index as later pickups, they cancel before the check. If the load ever exceeds capacity, return false.",
      complexity: { time: "O(T + D)", space: "O(D)", why: "Two updates per trip, then one pass over D = 1001 kilometres." },
      code: `function carPooling(trips: number[][], capacity: number): boolean {
  const diff = new Array<number>(1001).fill(0);
  for (const [p, from, to] of trips) {
    diff[from] += p;
    diff[to] -= p;
  }
  let load = 0;
  for (let km = 0; km <= 1000; km++) {
    load += diff[km];
    if (load > capacity) return false;
  }
  return true;
}`,
    },
  ],
  complexityTalk: `With small coordinates (≤ 1000), the difference array is O(T + D) — linear. The brute force is O(T · D) = 10⁶, also fine here, so the interviewer is checking whether you know the **sweep-line pattern** and can adapt it when coordinates are huge.

If coordinates were up to 10⁹, the array becomes impossible. Then sort the 2T events by position (drop-offs before pickups at the same point) and sweep: O(T log T). Equivalently, sort trips by start and keep a min-heap of drop-off times — the same structure as Meeting Rooms II.

The edge that catches people: a drop-off and a pickup at the same kilometre. Applying both at the same index before checking handles it.`,
  interview: {
    script: `"The load only changes at pickups and drop-offs, so I turn each trip into two events: plus passengers at from and minus passengers at to. Since kilometres are at most 1000, I use a difference array: diff[from] += p, diff[to] -= p. Then I sweep from 0 to 1000 keeping a running sum, which is the load on that stretch; if it ever exceeds capacity I return false. Drop-offs and pickups at the same point are applied together before the check, so the car empties first. That's O(trips plus 1000) time. If coordinates were huge, I'd sort the events instead, O(T log T)."`,
    keywords: [
      { term: "Difference array", meaning: "+p at start, −p at end, prefix sum gives the load." },
      { term: "Sweep line", meaning: "Process events in coordinate order with a running total." },
      { term: "Half-open interval [from, to)", meaning: "Passengers leave at `to`, freeing seats at that point." },
      { term: "Event sort", meaning: "The O(T log T) version for large coordinates." },
    ],
    bonus: ["Mention the sorted-events / min-heap version for large ranges.", "Explain the same-point drop-off rule.", "Connect to Meeting Rooms II and Range Addition."],
    mistakes: ["Treating `to` as inclusive (counts passengers who already left)", "Sorting events with pickups before drop-offs at the same point", "Checking only at pickup points but forgetting to subtract drop-offs first"],
    followUps: [
      { q: "Coordinates up to 10⁹?", a: "Collect 2T events, sort by position with drop-offs first on ties, sweep. Or sort by start and use a min-heap of end times." },
      { q: "Return the maximum load instead?", a: "Same sweep; track max(load)." },
      { q: "Many range updates and point queries?", a: "A difference array (offline) or a Fenwick tree (online)." },
    ],
  },
  starter: `function carPooling(trips: number[][], capacity: number): boolean {

}`,
  tests: [
    { args: [[[2, 1, 5], [3, 3, 7]], 4], expected: false },
    { args: [[[2, 1, 5], [3, 3, 7]], 5], expected: true, label: "Exactly at capacity" },
    { args: [[[2, 1, 5], [3, 5, 7]], 3], expected: true, label: "Drop-off then pickup at the same point" },
    { args: [[[3, 2, 7], [3, 7, 9], [8, 3, 9]], 11], expected: true },
    { args: [[[9, 0, 1], [3, 3, 7]], 4], expected: false, label: "One trip too large" },
  ],
};

export default note;
