import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "topological-sort-dfs",
  pattern: "DFS finish order, reversed",
  topics: ["Graph", "Depth-First Search", "Topological Sort", "Stack"],
  companies: ["Amazon", "Microsoft", "Google", "Flipkart", "Samsung", "Adobe", "Uber"],
  gist: "Order a DAG so every edge points forward. A vertex finishes in DFS only after everything it points to, so reversed finish order is a valid order.",
  statement: `You're given a **directed acyclic graph** with \`V\` vertices labelled \`0\` to \`V - 1\` as an adjacency list \`adj\`, where \`adj[u]\` lists every \`v\` with an edge \`u → v\`.

Return any **topological order**: an array containing every vertex exactly once such that for every edge \`u → v\`, \`u\` appears before \`v\`.

Signature: \`topologicalSort(V: number, adj: number[][]): number[]\`. Any valid order is accepted.`,
  constraints: ["1 ≤ V ≤ 10⁴", "0 ≤ E ≤ 10⁵", "The graph is a DAG (no cycles)", "The graph may be disconnected"],
  examples: [
    { input: "V = 6, adj = [[], [], [3], [1], [0, 1], [0, 2]]", output: "[5, 4, 2, 3, 1, 0]", explain: "5 → 2 → 3 → 1 and 4 → 0, 4 → 1, 5 → 0 all point forward. [4, 5, 0, 2, 3, 1] is also valid." },
    { input: "V = 4, adj = [[1, 2], [3], [3], []]", output: "[0, 2, 1, 3]", explain: "0 before 1 and 2; both before 3. [0, 1, 2, 3] is also valid." },
  ],
  predict: [
    { input: "V = 3, adj = [[], [], []]", output: "any permutation of [0, 1, 2]", why: "No edges, no constraints." },
    { input: "V = 3, adj = [[1], [2], []]", output: "[0, 1, 2]", why: "A chain has exactly one valid order." },
    { input: "V = 1, adj = [[]]", output: "[0]", why: "One vertex." },
  ],
  edgeCases: ["Vertices with no edges at all", "Several disconnected components", "A single chain (only one valid order)", "A long chain (deep recursion)"],
  hints: [
    "In a DFS, when does a vertex \"finish\"? What has already finished by then?",
    "When u finishes, every vertex reachable from u has already finished. If you list vertices in finish order, where does u sit relative to its descendants?",
    "Run DFS from every unvisited vertex; push u onto an array after visiting all its neighbours (post-order). Reverse the array at the end.",
  ],
  approaches: [
    {
      name: "Kahn's algorithm (BFS on in-degrees)",
      idea: "Count each vertex's in-degree. Queue every vertex with in-degree 0 — nothing must come before it. Pop one, append it to the order, and decrement its neighbours' in-degrees, queueing any that drop to 0. If the order ends shorter than V, the graph had a cycle.",
      complexity: { time: "O(V + E)", space: "O(V)", why: "Each vertex is queued once and each edge decrements one in-degree once." },
      code: `function topologicalSort(V: number, adj: number[][]): number[] {
  const indegree = new Array<number>(V).fill(0);
  for (let u = 0; u < V; u++) for (const v of adj[u]) indegree[v]++;
  const queue: number[] = [];
  for (let u = 0; u < V; u++) if (indegree[u] === 0) queue.push(u);
  for (let head = 0; head < queue.length; head++) {
    for (const v of adj[queue[head]]) if (--indegree[v] === 0) queue.push(v);
  }
  return queue; // length < V would mean a cycle
}`,
    },
    {
      name: "DFS post-order, reversed",
      idea: "Run DFS from every unvisited vertex. A vertex is added to the list only after all of its neighbours are finished (post-order), so every vertex lands after everything it points to. Reversing the list puts every u before its v.",
      complexity: { time: "O(V + E)", space: "O(V)", why: "Each vertex is visited once and each edge is followed once; visited array, result and recursion stack are O(V)." },
      code: `function topologicalSort(V: number, adj: number[][]): number[] {
  const visited = new Array<boolean>(V).fill(false);
  const order: number[] = [];
  const dfs = (u: number): void => {
    visited[u] = true;
    for (const v of adj[u]) if (!visited[v]) dfs(v);
    order.push(u); // u finishes after all its descendants
  };
  for (let u = 0; u < V; u++) if (!visited[u]) dfs(u);
  return order.reverse();
}`,
    },
  ],
  complexityTalk: `Both are O(V + E), which is optimal: every edge must be checked, since any single edge could forbid an order.

**Why post-order works:** take any edge u → v. Either v was already finished when DFS looked at it, or DFS visits v from u and finishes it before u finishes. (v can't be "in progress" — that would be a cycle.) So v always finishes before u, and reversing finish order puts u first.

**DFS vs Kahn's:** DFS is shorter to write but recursion depth can reach V (use an explicit stack for long chains). Kahn's is iterative and detects cycles for free (output shorter than V). For cycle detection with DFS, add a third "on path" state.`,
  interview: {
    script: `"A topological order exists only for a DAG, and DFS gives one directly. When a DFS call for u returns, every vertex reachable from u has already finished. So I push each vertex onto a list after exploring all its neighbours — post-order — and reverse the list at the end. For any edge u to v, v finishes before u, so after reversal u comes first. I start DFS from every unvisited vertex so disconnected parts are included. It's O(V + E) time and O(V) space. The alternative is Kahn's algorithm: repeatedly take vertices with in-degree zero. It's iterative and tells me if there's a cycle, because the output comes out shorter than V."`,
    keywords: [
      { term: "Topological order", meaning: "A linear order where every edge u → v has u before v." },
      { term: "Post-order / finish time", meaning: "Record a vertex after all its descendants are done." },
      { term: "Kahn's algorithm", meaning: "BFS that repeatedly removes in-degree-0 vertices." },
      { term: "DAG", meaning: "Only DAGs have a topological order." },
    ],
    bonus: [
      "Prove the post-order claim with the edge u → v argument.",
      "Offer Kahn's as the iterative, cycle-detecting alternative.",
      "Mention that the order is not unique and say when it is (a Hamiltonian path through the DAG).",
    ],
    mistakes: [
      "Recording the vertex in pre-order (before neighbours)",
      "Forgetting to reverse",
      "Starting DFS only from vertex 0, missing other components",
      "Using unshift() in a loop to avoid the reverse — O(V²)",
    ],
    followUps: [
      { q: "How do you detect a cycle with DFS?", a: "Three colours: white (unvisited), grey (on the current path), black (done). Reaching a grey vertex is a back edge, i.e. a cycle." },
      { q: "Where is this used in practice?", a: "Build systems and package managers (compile dependencies first), task scheduling, spreadsheet recalculation, course prerequisites." },
      { q: "Lexicographically smallest order?", a: "Kahn's algorithm with a min-heap instead of a queue. O((V + E) log V)." },
    ],
  },
  starter: `/**
 * V vertices labelled 0..V-1; adj[u] lists every v with an edge u -> v.
 */
function topologicalSort(V: number, adj: number[][]): number[] {

}`,
  tests: [
    { args: [6, [[], [], [3], [1], [0, 1], [0, 2]]], expected: [5, 4, 2, 3, 1, 0] },
    { args: [4, [[1, 2], [3], [3], []]], expected: [0, 1, 2, 3] },
    { args: [3, [[1], [2], []]], expected: [0, 1, 2], label: "Single chain" },
    { args: [3, [[], [], []]], expected: [0, 1, 2], label: "No edges" },
    { args: [5, [[1], [], [3], [4], []]], expected: [2, 3, 4, 0, 1], label: "Disconnected components" },
    { args: [1, [[]]], expected: [0], label: "Single vertex" },
  ],
};

export default note;
