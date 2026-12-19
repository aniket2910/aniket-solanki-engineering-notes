import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "detect-cycle-in-an-undirected-connected-graph-dfs",
  pattern: "DFS with a parent pointer",
  topics: ["Graph", "Depth-First Search", "Union Find"],
  companies: ["Amazon", "Microsoft", "Flipkart", "Samsung", "Adobe", "Walmart", "Oracle"],
  gist: "In an undirected graph, every edge looks like a way back to where you came from. A cycle is a visited neighbour that is not your parent.",
  statement: `You're given an **undirected** graph with \`V\` vertices labelled \`0\` to \`V - 1\` as an adjacency list \`adj\`, where \`adj[u]\` lists the neighbours of \`u\`. Each edge appears in both lists (\`v\` in \`adj[u]\` and \`u\` in \`adj[v]\`). There are no self-loops and no duplicate edges.

Return \`true\` if the graph contains a cycle, otherwise \`false\`.

Signature: \`hasCycle(V: number, adj: number[][]): boolean\`. The graph is usually connected, but the solution should also handle several components.`,
  constraints: ["1 ≤ V ≤ 10⁵", "0 ≤ E ≤ 10⁵", "No self-loops, no parallel edges", "adj is symmetric: v ∈ adj[u] ⇔ u ∈ adj[v]"],
  examples: [
    { input: "V = 4, adj = [[1], [0, 2, 3], [1, 3], [1, 2]]", output: "true", explain: "1 – 2 – 3 – 1 is a cycle." },
    { input: "V = 4, adj = [[1], [0, 2], [1, 3], [2]]", output: "false", explain: "A path 0 – 1 – 2 – 3 is a tree: no cycle." },
  ],
  predict: [
    { input: "V = 2, adj = [[1], [0]]", output: "false", why: "One edge. From 1, the neighbour 0 is visited, but it's the parent — that's the same edge, not a cycle." },
    { input: "V = 3, adj = [[1, 2], [0, 2], [0, 1]]", output: "true", why: "A triangle: from 2 (reached via 1), neighbour 0 is visited and is not 2's parent." },
    { input: "V = 1, adj = [[]]", output: "false", why: "A single vertex has no edges." },
  ],
  edgeCases: ["A single edge (the parent check must not report it)", "A tree (E = V − 1, never a cycle)", "Several components, cycle only in a later one", "A long path (deep recursion)", "No edges"],
  hints: [
    "In a directed graph, a visited neighbour on the current path means a cycle. Why doesn't \"neighbour already visited\" work as-is for undirected edges?",
    "Each undirected edge u–v shows up again from v's side pointing back to u. Which visited neighbour should be ignored?",
    "DFS(u, parent): mark u; for each v in adj[u], if v is unvisited and DFS(v, u) finds a cycle, return true; else if v is visited and v ≠ parent, return true. Start a DFS from every unvisited vertex.",
  ],
  approaches: [
    {
      name: "Union-find over the edges",
      idea: "Process each undirected edge once (only when u < v). If u and v already share a root, this edge closes a cycle. Otherwise union them. No traversal and no parent tracking needed.",
      complexity: { time: "O(V + E · α(V))", space: "O(V)", why: "Each find/union is near-constant with path compression and union by size; parent/size arrays are O(V)." },
      code: `function hasCycle(V: number, adj: number[][]): boolean {
  const parent = Array.from({ length: V }, (_, i) => i);
  const size = new Array<number>(V).fill(1);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  for (let u = 0; u < V; u++) {
    for (const v of adj[u]) {
      if (v < u) continue; // each undirected edge once
      let a = find(u);
      let b = find(v);
      if (a === b) return true;
      if (size[a] < size[b]) [a, b] = [b, a];
      parent[b] = a;
      size[a] += size[b];
    }
  }
  return false;
}`,
    },
    {
      name: "DFS with a parent pointer (iterative)",
      idea: "Run DFS from every unvisited vertex, remembering the vertex each one was reached from. Seeing a visited neighbour that is not the parent means there are two different routes to it — a cycle. An explicit stack of [vertex, parent] pairs avoids deep recursion on long paths.",
      complexity: { time: "O(V + E)", space: "O(V)", why: "Every vertex is marked once and every adjacency entry is read at most once; the visited array and stack hold O(V)." },
      code: `function hasCycle(V: number, adj: number[][]): boolean {
  const visited = new Array<boolean>(V).fill(false);
  for (let start = 0; start < V; start++) {
    if (visited[start]) continue;
    visited[start] = true;
    const stack: [number, number][] = [[start, -1]];
    while (stack.length) {
      const [u, parent] = stack.pop()!;
      for (const v of adj[u]) {
        if (v === parent) continue; // the edge just used, seen from the other side
        if (visited[v]) return true;
        visited[v] = true;
        stack.push([v, u]);
      }
    }
  }
  return false;
}`,
    },
  ],
  complexityTalk: `Both run in linear time. DFS is O(V + E) exactly; union-find is O(V + E · α(V)), where α is the inverse Ackermann function (≤ 4 for any real input).

**Why the parent check:** in an undirected adjacency list the edge u–v appears twice, so from v you always "see" u already visited. Skipping the parent removes that false alarm. This relies on **no parallel edges**; with a duplicate u–v edge (a genuine 2-cycle) you'd skip by edge id instead of by vertex.

**Why marking on push is safe here:** a vertex that's visited but not your parent was reached by some other route, so both routes plus this edge form a cycle.

A quick sanity check: a connected undirected graph has a cycle exactly when E ≥ V. That shortcut answers the connected case in O(1) once E is counted, which is worth mentioning.`,
  interview: {
    script: `"I'll DFS and pass along the parent — the vertex I came from. In an undirected graph each edge shows up from both sides, so the parent always looks visited; I skip it. If I meet any other visited neighbour, there are two different routes to it, which means a cycle. I start a DFS from each unvisited vertex so separate components are covered, and I use an explicit stack of vertex-parent pairs so a long path doesn't overflow the call stack. That's O(V + E) time and O(V) space. Union-find also works: for each edge, if both ends already share a root, the edge closes a cycle. And for a connected graph, a cycle exists exactly when E is at least V."`,
    keywords: [
      { term: "Parent pointer", meaning: "The vertex you arrived from; its back-edge is the same edge, not a cycle." },
      { term: "Back edge", meaning: "An edge to an already-visited, non-parent vertex — proof of a cycle." },
      { term: "Union-find cycle check", meaning: "An edge whose ends already share a root closes a cycle." },
      { term: "Tree ⇔ E = V − 1", meaning: "A connected graph with V − 1 edges has no cycle." },
    ],
    bonus: [
      "Contrast with directed graphs, which need three colours (on-path) instead of a parent.",
      "Mention the E ≥ V shortcut for connected graphs.",
      "Call out the parallel-edge caveat for the parent check.",
    ],
    mistakes: [
      "Reporting a cycle on every visited neighbour (every edge looks like a cycle)",
      "Only starting DFS from vertex 0 when the graph may be disconnected",
      "Using the directed-graph colouring logic without the parent check",
      "Counting each undirected edge twice in union-find (the second copy always looks like a cycle)",
    ],
    followUps: [
      { q: "How do you detect a cycle in a directed graph?", a: "Three states: unvisited, on the current path, done. A neighbour that is on the current path is a back edge — a cycle. Or Kahn's algorithm: if topological sort can't output all V vertices, there's a cycle." },
      { q: "Can BFS detect it?", a: "Yes: queue [vertex, parent] pairs; a visited neighbour that isn't the parent means a cycle." },
      { q: "Return the cycle itself?", a: "Keep the parent array. When the back edge u–v is found, walk parents from u up to v to list the cycle." },
    ],
  },
  starter: `/**
 * V vertices labelled 0..V-1; adj[u] lists u's neighbours (undirected, symmetric).
 */
function hasCycle(V: number, adj: number[][]): boolean {

}`,
  tests: [
    { args: [4, [[1], [0, 2, 3], [1, 3], [1, 2]]], expected: true },
    { args: [4, [[1], [0, 2], [1, 3], [2]]], expected: false },
    { args: [2, [[1], [0]]], expected: false, label: "Single edge is not a cycle" },
    { args: [3, [[1, 2], [0, 2], [0, 1]]], expected: true, label: "Triangle" },
    { args: [5, [[1], [0], [3, 4], [2, 4], [2, 3]]], expected: true, label: "Cycle in a second component" },
    { args: [1, [[]]], expected: false, label: "Single vertex" },
  ],
};

export default note;
