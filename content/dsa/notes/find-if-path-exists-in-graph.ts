import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "find-if-path-exists-in-graph",
  pattern: "Build an adjacency list, then BFS/DFS with visited (or union-find)",
  topics: ["Graph", "Depth-First Search", "Breadth-First Search", "Union Find"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg", "Adobe"],
  gist: "The basic graph reachability question: turn an edge list into an adjacency list and walk from the source with a visited set.",
  statement: `\`edges\` lists the two-way connections between \`n\` nodes numbered from \`0\`. Decide whether you can travel from \`source\` to \`destination\` along them. No node links to itself and no connection is listed twice.`,
  constraints: ["1 ≤ n ≤ 2 × 10⁵", "0 ≤ edges.length ≤ 2 × 10⁵", "edges[i].length = 2, 0 ≤ u, v ≤ n − 1, u ≠ v", "0 ≤ source, destination ≤ n − 1"],
  examples: [
    { input: "n = 3, edges = [[0,1],[1,2],[2,0]], source = 0, destination = 2", output: "true", explain: "0 → 2 directly, or 0 → 1 → 2." },
    { input: "n = 6, edges = [[0,1],[0,2],[3,5],[5,4],[4,3]], source = 0, destination = 5", output: "false", explain: "{0, 1, 2} and {3, 4, 5} are separate components." },
  ],
  predict: [
    { input: "n = 1, edges = [], source = 0, destination = 0", output: "true", why: "Source equals destination: the empty path counts." },
    { input: "n = 2, edges = [], source = 0, destination = 1", output: "false", why: "No edges, two different vertices." },
    { input: "n = 4, edges = [[0,1],[2,3],[1,2]], source = 3, destination = 0", output: "true", why: "Edges are bi-directional: 3 → 2 → 1 → 0." },
  ],
  edgeCases: ["source === destination", "No edges at all", "Destination in another component", "A long chain (deep recursion with DFS)", "Cycles (need a visited set)"],
  hints: [
    "An edge list makes \"who are my neighbours?\" an O(E) scan. What structure answers it in O(degree)?",
    "Starting from source, explore everything reachable. What stops you from looping forever around a cycle?",
    "Build `adj` (push both directions). BFS from source with a `visited` array; return true when you pop (or push) destination. Alternatively, union every edge and compare `find(source) === find(destination)`.",
  ],
  approaches: [
    {
      name: "BFS over an adjacency list",
      idea: "Build the adjacency list in both directions. Run BFS from source, marking vertices visited when they're pushed. If destination is ever reached, return true; if the queue empties first, return false.",
      complexity: { time: "O(V + E)", space: "O(V + E)", why: "Building the list touches each edge twice; BFS visits each vertex once and scans each adjacency entry once." },
      code: `function validPath(n: number, edges: number[][], source: number, destination: number): boolean {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const visited = new Array<boolean>(n).fill(false);
  const queue = [source];
  visited[source] = true;
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    if (u === destination) return true;
    for (const v of adj[u]) {
      if (!visited[v]) {
        visited[v] = true;
        queue.push(v);
      }
    }
  }
  return false;
}`,
    },
    {
      name: "Union-find (disjoint set union)",
      idea: "Skip the adjacency list. Union the two ends of every edge; afterwards source and destination are connected exactly when they share a root. Path compression plus union by size keeps every operation near O(1).",
      complexity: { time: "O(V + E · α(V))", space: "O(V)", why: "Each union/find is inverse-Ackermann — effectively constant; only parent and size arrays are stored." },
      code: `function validPath(n: number, edges: number[][], source: number, destination: number): boolean {
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = new Array<number>(n).fill(1);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]]; // path halving
      x = parent[x];
    }
    return x;
  };
  for (const [u, v] of edges) {
    let a = find(u);
    let b = find(v);
    if (a === b) continue;
    if (size[a] < size[b]) [a, b] = [b, a];
    parent[b] = a;
    size[a] += size[b];
  }
  return find(source) === find(destination);
}`,
    },
  ],
  complexityTalk: `With n and E up to 2 × 10⁵, anything that rescans the edge list per step (O(V · E)) is far too slow. Building the **adjacency list** once is the key move: it makes BFS/DFS linear, O(V + E).

**Recursive DFS** works in theory but a chain of 2 × 10⁵ vertices overflows the JavaScript call stack, so iterative BFS (or an explicit stack) is the safe choice here.

**Union-find** answers the same question in O(V) space without an adjacency list, and wins when queries keep arriving while edges are added (dynamic connectivity). BFS can stop early once destination is found; union-find must process all edges first.`,
  interview: {
    script: `"This is reachability. First I turn the edge list into an adjacency list, adding each edge in both directions because the graph is undirected. Then I BFS from source with a visited array, marking a vertex when I push it so nothing is queued twice. If I reach destination I return true; if the queue empties, false. That's O(V + E) time and space. I'd use iterative BFS rather than recursive DFS because a 2 × 10⁵-long chain would blow the call stack. An alternative is union-find: union every edge, then check if source and destination share a root — near-constant per operation, and better if edges arrive over time."`,
    keywords: [
      { term: "Adjacency list", meaning: "adj[u] = neighbours of u; turns 'find neighbours' into O(degree)." },
      { term: "Visited set", meaning: "Marks vertices already queued so cycles don't loop forever." },
      { term: "Connected component", meaning: "A maximal set of mutually reachable vertices." },
      { term: "Union-find / DSU", meaning: "Merges sets and answers 'same set?' in near-O(1) with path compression + union by size." },
    ],
    bonus: [
      "Mark visited on push, not on pop, to keep the queue small.",
      "Mention the recursion-depth risk of DFS at this input size.",
      "Offer union-find and say when it beats BFS (many queries, edges streaming in).",
    ],
    mistakes: [
      "Adding only one direction of each undirected edge",
      "Forgetting the visited set (infinite loop on a cycle)",
      "Using `queue.shift()` on a huge queue — O(n) per shift; use a head index",
      "Missing the source === destination case",
    ],
    followUps: [
      { q: "Return the shortest path length instead?", a: "BFS level by level gives it directly, because an unweighted BFS reaches each vertex first along a shortest path." },
      { q: "Many (source, destination) queries?", a: "Label components once (BFS from every unvisited vertex, or union-find), then each query is an O(1) label comparison." },
      { q: "What if the graph is directed?", a: "Add only u → v. Union-find no longer works, because it treats every edge as two-way." },
    ],
  },
  starter: `function validPath(n: number, edges: number[][], source: number, destination: number): boolean {

}`,
  tests: [
    { args: [3, [[0, 1], [1, 2], [2, 0]], 0, 2], expected: true },
    { args: [6, [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], 0, 5], expected: false },
    { args: [4, [[0, 1], [2, 3], [1, 2]], 3, 0], expected: true, label: "Reverse direction" },
    { args: [1, [], 0, 0], expected: true, label: "Source equals destination" },
    { args: [2, [], 0, 1], expected: false, label: "No edges" },
  ],
};

export default note;
