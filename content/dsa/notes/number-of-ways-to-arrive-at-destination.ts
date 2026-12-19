import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "number-of-ways-to-arrive-at-destination",
  pattern: "Dijkstra + counting shortest paths",
  topics: ["Graph", "Dynamic Programming", "Shortest Path", "Heap (Priority Queue)", "Topological Sort"],
  companies: ["Google", "Amazon", "Microsoft", "Meta", "Uber", "Flipkart"],
  gist: "Run Dijkstra and carry a count beside each distance: a strictly shorter route resets the count, an equal one adds to it.",
  statement: `\`roads\` holds two-way roads \`[u, v, time]\` between \`n\` junctions numbered from \`0\`. Every junction can be reached, and two junctions share one road at most.

Find the **fastest** possible time from junction \`0\` to junction \`n - 1\`, then return **how many different routes** achieve it, modulo 10⁹ + 7.`,
  constraints: ["1 ≤ n ≤ 200", "n − 1 ≤ roads.length ≤ n(n−1)/2", "0 ≤ u, v ≤ n − 1, u ≠ v", "1 ≤ time ≤ 10⁹", "The graph is connected; no duplicate roads"],
  examples: [
    { input: "n = 7, roads = [[0,6,7],[0,1,2],[1,2,3],[1,3,3],[6,3,3],[3,5,1],[6,5,1],[2,5,1],[0,4,5],[4,6,2]]", output: "4", explain: "The shortest time is 7, reached by 0→6, 0→4→6, 0→1→2→5→6 and 0→1→3→5→6." },
    { input: "n = 2, roads = [[1,0,10]]", output: "1", explain: "One road, one way." },
  ],
  predict: [
    { input: "n = 1, roads = []", output: "1", why: "Start is the destination: the empty route is the one way." },
    { input: "n = 4, roads = [[0,1,1],[0,2,1],[1,3,1],[2,3,1]]", output: "2", why: "Two shortest routes of time 2, through 1 or through 2." },
    { input: "n = 3, roads = [[0,1,1],[1,2,1],[0,2,3]]", output: "1", why: "The direct road takes 3; the route through 1 takes 2 and is the only shortest one." },
  ],
  edgeCases: ["n = 1", "Several shortest routes merging and splitting (counts multiply)", "Large times: distances reach ~2 × 10¹¹ (fine as JS numbers, overflow in 32-bit)", "Counts that need the modulo"],
  hints: [
    "First, how do you find the shortest time from 0 to every intersection with positive road times?",
    "When Dijkstra relaxes u → v, there are three cases: the new time is larger, equal, or smaller than the best known for v. What should each do to v's count of ways?",
    "Keep `dist` and `ways`. ways[0] = 1. On popping u (skip stale entries), for each road u–v with time t: if `dist[u] + t < dist[v]` set dist[v], `ways[v] = ways[u]` and push; if equal, `ways[v] = (ways[v] + ways[u]) % MOD`.",
  ],
  approaches: [
    {
      name: "Dijkstra with an O(n²) scan",
      idea: "With n ≤ 200, skip the heap: each step picks the unsettled node with the smallest distance by scanning all n, then relaxes its roads with the same less/equal counting rule. Settling in increasing distance order guarantees ways[u] is final before u passes it on.",
      complexity: { time: "O(n² + E)", space: "O(n + E)", why: "n picks, each an O(n) scan; each road relaxed once from each side." },
      code: `function countPaths(n: number, roads: number[][]): number {
  const MOD = 1_000_000_007;
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, t] of roads) {
    adj[u].push([v, t]);
    adj[v].push([u, t]);
  }
  const dist = new Array<number>(n).fill(Infinity);
  const ways = new Array<number>(n).fill(0);
  const done = new Array<boolean>(n).fill(false);
  dist[0] = 0;
  ways[0] = 1;
  for (let step = 0; step < n; step++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i;
    if (dist[u] === Infinity) break;
    done[u] = true;
    for (const [v, t] of adj[u]) {
      const d = dist[u] + t;
      if (d < dist[v]) {
        dist[v] = d;
        ways[v] = ways[u];
      } else if (d === dist[v]) {
        ways[v] = (ways[v] + ways[u]) % MOD;
      }
    }
  }
  return ways[n - 1];
}`,
    },
    {
      name: "Dijkstra with a min-heap and path counting",
      idea: "Standard heap-based Dijkstra. ways[v] counts shortest routes to v. A strictly shorter route to v replaces both dist[v] and ways[v]; an equally short one adds ways[u] to ways[v]. Stale heap entries (popped distance > dist[u]) are skipped, so each node passes on its count exactly once, after it's final.",
      complexity: { time: "O(E log E)", space: "O(n + E)", why: "Each road can push one heap entry per side; each push/pop is O(log E)." },
      code: `function countPaths(n: number, roads: number[][]): number {
  const MOD = 1_000_000_007;
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, t] of roads) {
    adj[u].push([v, t]);
    adj[v].push([u, t]);
  }
  // Binary min-heap of [dist, node].
  const heap: [number, number][] = [];
  const push = (item: [number, number]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };

  const dist = new Array<number>(n).fill(Infinity);
  const ways = new Array<number>(n).fill(0);
  dist[0] = 0;
  ways[0] = 1;
  push([0, 0]);
  while (heap.length) {
    const [d, u] = pop();
    if (d > dist[u]) continue; // stale entry
    for (const [v, t] of adj[u]) {
      const nd = d + t;
      if (nd < dist[v]) {
        dist[v] = nd;
        ways[v] = ways[u];
        push([nd, v]);
      } else if (nd === dist[v]) {
        ways[v] = (ways[v] + ways[u]) % MOD;
      }
    }
  }
  return ways[n - 1];
}`,
    },
  ],
  complexityTalk: `Counting **all** routes is exponential; counting **shortest** routes is just Dijkstra plus one array. The reason it works: Dijkstra settles nodes in order of distance, and every shortest route into v arrives from a node u with dist[u] < dist[v] (road times are ≥ 1). So by the time u is popped, ways[u] is final, and it's added to v exactly once. The shortest-path edges form a DAG, and this is DP over that DAG in topological (distance) order.

Heap Dijkstra is O(E log E). Here E can be ~2 × 10⁴ and n is only 200, so the O(n²) array version is just as good — on dense graphs it's the better choice.

**Numbers:** a path can cost up to 199 × 10⁹ ≈ 2 × 10¹¹, safe in a JS double (exact up to 2⁵³), but it overflows 32-bit ints in Java/C++ — use long. Counts are taken mod 10⁹ + 7 on every addition.`,
  interview: {
    script: `"I need shortest times and, alongside, how many routes achieve them — so Dijkstra with a count array. ways[0] is 1. When I pop a node u and relax a road to v: if I found a strictly shorter time, I set dist[v] and reset ways[v] to ways[u]; if the time ties, I add ways[u] to ways[v], mod 10⁹ + 7. I skip stale heap entries so each node passes on its count once, after it's final — that's safe because all times are positive, so every predecessor on a shortest path is popped first. It's O(E log E) time, O(n + E) space. Since n is only 200, an O(n²) Dijkstra without a heap would also do."`,
    keywords: [
      { term: "Dijkstra", meaning: "Greedy shortest paths for non-negative weights, settling nodes by distance." },
      { term: "Path counting", meaning: "Shorter → reset count; equal → add count." },
      { term: "Shortest-path DAG", meaning: "Edges that lie on some shortest path; DP runs over it in distance order." },
      { term: "Stale entry", meaning: "A heap item whose distance is worse than the current dist — skip it." },
    ],
    bonus: [
      "Explain why ways[u] is final when u is popped (positive weights).",
      "Mention 64-bit distances in typed languages.",
      "Note that n ≤ 200 makes O(n²) Dijkstra a valid choice.",
    ],
    mistakes: [
      "Adding to ways[v] on a shorter route instead of resetting it",
      "Not skipping stale heap entries (counts get added twice)",
      "Taking the modulo of distances (only counts are modded)",
      "Forgetting roads are bi-directional",
    ],
    followUps: [
      { q: "What if a road could take 0 time?", a: "Zero-weight cycles could make the count infinite, and a zero edge breaks the 'predecessor popped first' order among ties. You'd need to process equal-distance nodes in a topological order of the zero edges." },
      { q: "Count shortest paths in an unweighted graph?", a: "BFS with the same rule: level = distance, add counts from the previous level." },
    ],
  },
  starter: `function countPaths(n: number, roads: number[][]): number {

}`,
  tests: [
    { args: [7, [[0, 6, 7], [0, 1, 2], [1, 2, 3], [1, 3, 3], [6, 3, 3], [3, 5, 1], [6, 5, 1], [2, 5, 1], [0, 4, 5], [4, 6, 2]]], expected: 4 },
    { args: [2, [[1, 0, 10]]], expected: 1 },
    { args: [1, []], expected: 1, label: "Start is the destination" },
    { args: [4, [[0, 1, 1], [0, 2, 1], [1, 3, 1], [2, 3, 1]]], expected: 2, label: "Two tied routes" },
    { args: [3, [[0, 1, 1], [1, 2, 1], [0, 2, 3]]], expected: 1, label: "Direct road is slower" },
    { args: [3, [[0, 1, 1000000000], [1, 2, 1000000000], [0, 2, 2000000000]]], expected: 2, label: "Large times" },
  ],
};

export default note;
