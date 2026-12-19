import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "cheapest-flights-within-k-stops",
  pattern: "Bellman-Ford limited to k + 1 rounds",
  topics: ["Graph", "Dynamic Programming", "Shortest Path", "Breadth-First Search", "Heap (Priority Queue)"],
  companies: ["Amazon", "Google", "Meta", "Airbnb", "Microsoft", "Uber", "Bloomberg", "Snap"],
  gist: "Shortest path with a cap on edges used. Bellman-Ford's round i finds the best cost with at most i edges — so stop after k + 1 rounds.",
  statement: `Every entry in \`flights\` is a one-way flight \`[from, to, price]\` between two of \`n\` cities.

Find the **lowest total price** for getting from \`src\` to \`dst\` while changing planes **no more than \`k\` times** (so at most \`k + 1\` flights). Answer \`-1\` if no such trip exists.`,
  constraints: ["1 ≤ n ≤ 100", "0 ≤ flights.length ≤ n(n−1)/2", "flights[i].length = 3, from ≠ to, 1 ≤ price ≤ 10⁴", "No multiple flights between the same pair", "0 ≤ src, dst, k < n, src ≠ dst"],
  examples: [
    { input: "n = 4, flights = [[0,1,100],[1,2,100],[2,0,100],[1,3,600],[2,3,200]], src = 0, dst = 3, k = 1", output: "700", explain: "0 → 1 → 3 costs 700 with one stop. 0 → 1 → 2 → 3 costs 400 but needs two stops." },
    { input: "n = 3, flights = [[0,1,100],[1,2,100],[0,2,500]], src = 0, dst = 2, k = 1", output: "200", explain: "0 → 1 → 2, one stop." },
    { input: "n = 3, flights = [[0,1,100],[1,2,100],[0,2,500]], src = 0, dst = 2, k = 0", output: "500", explain: "Zero stops: only the direct flight." },
  ],
  predict: [
    { input: "n = 2, flights = [], src = 0, dst = 1, k = 1", output: "-1", why: "No flights at all." },
    { input: "n = 3, flights = [[0,1,1],[1,2,1]], src = 0, dst = 2, k = 0", output: "-1", why: "The only route needs one stop; k = 0 allows none." },
    { input: "n = 4, flights = [[0,1,1],[0,2,5],[1,2,1],[2,3,1]], src = 0, dst = 3, k = 1", output: "6", why: "The cheapest path 0→1→2→3 (cost 3) has two stops. Plain Dijkstra would settle node 2 at cost 2 via the over-budget route and miss 0→2→3." },
  ],
  edgeCases: ["dst unreachable → −1", "k = 0 (direct flight only)", "Cheapest overall path uses too many stops", "Cycles in the flight graph", "k ≥ n − 1 (constraint stops mattering)"],
  hints: [
    "Plain Dijkstra finds the cheapest path, but it ignores the stop limit. Why can't you just throw away paths with too many stops after the fact?",
    "Think of the answer as \"cheapest cost using at most i flights\". How do you get the i + 1 version from the i version?",
    "Bellman-Ford: `dist[src] = 0`, all others ∞. Repeat k + 1 times: copy `dist` to `next`; for each flight [u, v, w] with `dist[u]` finite, `next[v] = min(next[v], dist[u] + w)`; then `dist = next`. Return `dist[dst]` or −1.",
  ],
  approaches: [
    {
      name: "BFS by stops with pruning",
      idea: "Process the graph level by level, where level i holds (city, cost) pairs reached with i flights. Expand a pair only if it improves the best known cost for that city. After k + 1 levels, stop. Each level is one 'flight', so the stop limit is the number of levels.",
      complexity: { time: "O(k · E) typical", space: "O(n + E)", why: "Each level relaxes the out-edges of the cities whose cost improved; at most k + 1 levels." },
      code: `function findCheapestPrice(n: number, flights: number[][], src: number, dst: number, k: number): number {
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, w] of flights) adj[u].push([v, w]);
  const best = new Array<number>(n).fill(Infinity);
  best[src] = 0;
  let level: [number, number][] = [[src, 0]];
  for (let flightsUsed = 0; flightsUsed <= k && level.length; flightsUsed++) {
    const next: [number, number][] = [];
    for (const [u, cost] of level) {
      for (const [v, w] of adj[u]) {
        if (cost + w < best[v]) {
          best[v] = cost + w;
          next.push([v, cost + w]);
        }
      }
    }
    level = next;
  }
  return best[dst] === Infinity ? -1 : best[dst];
}`,
    },
    {
      name: "Bellman-Ford with k + 1 rounds",
      idea: "After round i, dist[v] is the cheapest cost to reach v using at most i flights. Each round relaxes every flight, reading from the previous round's array and writing into a copy — so one round can't chain two flights. k stops is k + 1 flights, so run k + 1 rounds.",
      complexity: { time: "O(k · E)", space: "O(n)", why: "k + 1 rounds, each scanning all E flights; two distance arrays of size n." },
      code: `function findCheapestPrice(n: number, flights: number[][], src: number, dst: number, k: number): number {
  let dist = new Array<number>(n).fill(Infinity);
  dist[src] = 0;
  for (let round = 0; round <= k; round++) {
    const next = dist.slice(); // read old, write new: one more flight per round
    for (const [u, v, w] of flights) {
      if (dist[u] !== Infinity && dist[u] + w < next[v]) next[v] = dist[u] + w;
    }
    dist = next;
  }
  return dist[dst] === Infinity ? -1 : dist[dst];
}`,
    },
  ],
  complexityTalk: `**Why not plain Dijkstra:** Dijkstra settles each city once at its cheapest cost, but the cheapest way into a city may already use too many stops, while a pricier route with fewer stops is the one that can still reach dst. The third predict case shows it. Dijkstra can be fixed by making the state (city, stops used) — that's O(E·k·log(E·k)).

**Why Bellman-Ford fits:** its round structure *is* the stop limit. Round i = best cost with ≤ i edges. That's DP: \`dist_i[v] = min(dist_{i-1}[v], min over u→v of dist_{i-1}[u] + w)\`. O(k·E) with n ≤ 100 is at most ~5 × 10⁵ operations.

**The copy matters:** updating \`dist\` in place lets one round chain several flights (u→v then v→x in the same pass), silently breaking the stop limit.`,
  interview: {
    script: `"This is shortest path with a limit on the number of edges, so Dijkstra alone doesn't work — the cheapest route into a city might already use too many stops. Bellman-Ford fits exactly: after round i, dist holds the cheapest cost using at most i flights. k stops means k + 1 flights, so I run k + 1 rounds. In each round I copy the array and relax every flight from the old array into the copy, so a single round can't chain two flights. At the end I return dist[dst], or −1 if it's still infinity. That's O(k · E) time and O(n) space."`,
    keywords: [
      { term: "Bellman-Ford", meaning: "Relax every edge, round after round; round i = paths with ≤ i edges." },
      { term: "Relaxation", meaning: "dist[v] = min(dist[v], dist[u] + w)." },
      { term: "Edge-limited shortest path", meaning: "A constraint on hops that breaks Dijkstra's greedy settle-once rule." },
      { term: "Snapshot per round", meaning: "Read from the previous round's array so each round adds exactly one edge." },
    ],
    bonus: [
      "Give a concrete case where plain Dijkstra fails.",
      "Explain why the array copy is needed.",
      "Mention the Dijkstra-on-(city, stops) state variant and its cost.",
    ],
    mistakes: [
      "Relaxing in place (chains several flights per round)",
      "Running k rounds instead of k + 1",
      "Using plain Dijkstra with a visited set",
      "Relaxing from a city still at Infinity (Infinity + w is fine in JS, but in other languages it overflows)",
    ],
    followUps: [
      { q: "How would you do it with Dijkstra?", a: "Heap of (cost, city, stops). Pop the cheapest; if city is dst, return cost; skip if stops > k; otherwise push neighbours with stops + 1. Track the fewest stops seen per city to prune. O(E·k·log(E·k))." },
      { q: "What does plain Bellman-Ford detect that Dijkstra can't?", a: "Negative edges, and negative cycles: if a V-th round still relaxes something, a negative cycle is reachable." },
      { q: "Return the route, not just the price?", a: "Keep a parent per (round, city) and walk back from dst at the last round." },
    ],
  },
  starter: `function findCheapestPrice(n: number, flights: number[][], src: number, dst: number, k: number): number {

}`,
  tests: [
    { args: [4, [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]], 0, 3, 1], expected: 700 },
    { args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 1], expected: 200 },
    { args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 0], expected: 500, label: "k = 0, direct only" },
    { args: [2, [], 0, 1, 1], expected: -1, label: "Unreachable" },
    { args: [4, [[0, 1, 1], [0, 2, 5], [1, 2, 1], [2, 3, 1]], 0, 3, 1], expected: 6, label: "Cheapest path has too many stops" },
  ],
};

export default note;
