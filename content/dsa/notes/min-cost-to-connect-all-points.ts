import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "min-cost-to-connect-all-points",
  pattern: "Minimum spanning tree (Prim's on a dense graph)",
  topics: ["Graph", "Minimum Spanning Tree", "Union Find", "Array"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg", "Uber", "DoorDash"],
  gist: "Connect every point at minimum total cost — an MST on the complete graph. With n² edges, array-based Prim's in O(n²) beats sorting the edges.",
  statement: `\`points\` holds positions \`[x, y]\` on a grid. Linking two of them costs their **Manhattan distance**: the horizontal gap plus the vertical gap.

Add links until every point can be reached from every other. What is the **lowest total cost**?`,
  constraints: ["1 ≤ points.length ≤ 1000", "-10⁶ ≤ xi, yi ≤ 10⁶", "All points are distinct"],
  examples: [
    { input: "points = [[0,0],[2,2],[3,10],[5,2],[7,0]]", output: "20", explain: "Edges (0,0)–(2,2) = 4, (2,2)–(5,2) = 3, (5,2)–(7,0) = 4, (2,2)–(3,10) = 9. Total 20." },
    { input: "points = [[3,12],[-2,5],[-4,1]]", output: "18", explain: "(3,12)–(-2,5) = 12 and (-2,5)–(-4,1) = 6." },
  ],
  predict: [
    { input: "points = [[0,0]]", output: "0", why: "One point needs no edges." },
    { input: "points = [[0,0],[1,1]]", output: "2", why: "One edge of Manhattan length 1 + 1." },
    { input: "points = [[0,0],[1,0],[2,0]]", output: "2", why: "Connect neighbours (1 + 1); the edge (0,0)–(2,0) of length 2 would be wasted." },
  ],
  edgeCases: ["A single point → 0", "Collinear points", "Negative coordinates", "Several edges with equal cost (any MST has the same total)"],
  hints: [
    "\"Exactly one simple path between any two points\" with minimum total cost — what is that structure called?",
    "Every pair of points is a possible edge: about n²/2 = 5 × 10⁵ edges. Kruskal sorts them all. Is there an MST algorithm that never builds the edge list?",
    "Prim's with arrays: `minDist[i]` = cheapest edge from the tree to point i (start ∞, minDist[0] = 0). Repeat n times: pick the unvisited i with the smallest minDist, add it to the total, mark it, then update every unvisited j with dist(i, j).",
  ],
  approaches: [
    {
      name: "Kruskal's with union-find",
      idea: "List all n(n−1)/2 edges with their Manhattan cost and sort them. Walk the sorted list, adding an edge whenever its ends are in different components (union-find), and stop after n − 1 edges. Correct and classic, but sorting ~5 × 10⁵ edges is the bottleneck.",
      complexity: { time: "O(n² log n)", space: "O(n²)", why: "n² edges sorted in O(n² log n²) = O(n² log n); the edge list itself is O(n²) memory." },
      code: `function minCostConnectPoints(points: number[][]): number {
  const n = points.length;
  const edges: [number, number, number][] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      edges.push([Math.abs(points[i][0] - points[j][0]) + Math.abs(points[i][1] - points[j][1]), i, j]);
  edges.sort((a, b) => a[0] - b[0]);
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  let total = 0;
  let used = 0;
  for (const [w, u, v] of edges) {
    if (used === n - 1) break;
    const a = find(u);
    const b = find(v);
    if (a === b) continue; // would close a cycle
    parent[a] = b;
    total += w;
    used++;
  }
  return total;
}`,
    },
    {
      name: "Prim's with arrays (dense graph)",
      idea: "Grow one tree from point 0. minDist[i] holds the cheapest edge from the tree to point i. Each step adds the closest unvisited point (a linear scan), adds its minDist to the total, and lowers minDist for every remaining point using the distance to the new tree point. Edge costs are computed on the fly; no edge list, no heap.",
      complexity: { time: "O(n²)", space: "O(n)", why: "n rounds, each scanning n points to pick and n points to update; two arrays of size n." },
      code: `function minCostConnectPoints(points: number[][]): number {
  const n = points.length;
  const minDist = new Array<number>(n).fill(Infinity);
  const inTree = new Array<boolean>(n).fill(false);
  minDist[0] = 0;
  let total = 0;
  for (let round = 0; round < n; round++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!inTree[i] && (u === -1 || minDist[i] < minDist[u])) u = i;
    inTree[u] = true;
    total += minDist[u];
    for (let v = 0; v < n; v++) {
      if (inTree[v]) continue;
      const d = Math.abs(points[u][0] - points[v][0]) + Math.abs(points[u][1] - points[v][1]);
      if (d < minDist[v]) minDist[v] = d;
    }
  }
  return total;
}`,
    },
  ],
  complexityTalk: `This is a **complete graph**: E = n(n−1)/2 ≈ 5 × 10⁵ for n = 1000. That decides the algorithm.

| Algorithm | Time | Memory |
| :--- | :--- | :--- |
| Kruskal (sort + DSU) | O(E log E) = O(n² log n) | O(n²) edge list |
| Prim with a heap | O(E log V) = O(n² log n) | O(n²) heap entries worst case |
| Prim with arrays | **O(n²)** | **O(n)** |

On a dense graph the array version wins: no sort, no heap, no stored edges. On a sparse graph (E ≈ V) it flips — Kruskal or heap-Prim at O(E log V) beats O(V²).

**Why greedy is safe (cut property):** for any split of the points into two groups, the cheapest edge crossing the split belongs to some MST. Prim's always takes the cheapest edge leaving the current tree; Kruskal's always takes the cheapest edge joining two components. Both are applications of that one rule.`,
  interview: {
    script: `"Connecting all points with exactly one path between each pair at minimum cost is a minimum spanning tree. Every pair of points is a candidate edge, so the graph is complete — about half a million edges for 1000 points. Kruskal's would sort all of them, O(n² log n) time and O(n²) memory. Instead I use Prim's with plain arrays: minDist[i] is the cheapest connection from the tree to point i. n times, I pick the closest point not yet in the tree, add its cost, and update every remaining point with its Manhattan distance to the new point. That's O(n²) time and O(n) space, which is optimal for a dense graph. Greedy is correct by the cut property: the cheapest edge leaving the tree is always safe to take."`,
    keywords: [
      { term: "Minimum spanning tree", meaning: "n − 1 edges connecting all vertices with minimum total weight, no cycles." },
      { term: "Prim's algorithm", meaning: "Grow one tree by repeatedly adding the cheapest edge leaving it." },
      { term: "Kruskal's algorithm", meaning: "Sort edges; add each one that joins two components (union-find)." },
      { term: "Cut property", meaning: "The lightest edge across any cut is in some MST — why both greedies work." },
      { term: "Dense graph", meaning: "E ≈ V²: array-based Prim's O(V²) beats O(E log E)." },
    ],
    bonus: [
      "Choose the algorithm from the graph's density and say so.",
      "State the cut property as the reason greedy is correct.",
      "Mention that a Manhattan MST can be found in O(n log n) with a sweep that keeps only O(n) candidate edges (rarely expected).",
    ],
    mistakes: [
      "Building and sorting all n² edges without discussing the cost",
      "Heap-Prim without skipping already-added points",
      "Using Euclidean instead of Manhattan distance",
      "Kruskal without union-find (adds edges that close cycles)",
    ],
    followUps: [
      { q: "Prim's vs Kruskal's: when do you pick which?", a: "Kruskal's for sparse graphs or when edges are already listed/sorted; Prim's with arrays for dense graphs, Prim's with a heap for sparse adjacency lists." },
      { q: "MST vs shortest-path tree?", a: "An MST minimises the total edge weight; a shortest-path tree (Dijkstra) minimises each vertex's distance from one source. They're usually different trees." },
      { q: "What if some points must be connected by a given edge first?", a: "Union those edges first (adding their cost), then run Kruskal's on the rest." },
    ],
  },
  starter: `function minCostConnectPoints(points: number[][]): number {

}`,
  tests: [
    { args: [[[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]]], expected: 20 },
    { args: [[[3, 12], [-2, 5], [-4, 1]]], expected: 18 },
    { args: [[[0, 0]]], expected: 0, label: "Single point" },
    { args: [[[0, 0], [1, 0], [2, 0]]], expected: 2, label: "Collinear points" },
    { args: [[[-1000000, -1000000], [1000000, 1000000]]], expected: 4000000, label: "Extreme coordinates" },
  ],
};

export default note;
