import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "graphs",
  title: "Graphs: traversal, ordering & shortest paths",
  why: "The ten Graph problems use about six tools: an adjacency list, BFS/DFS with visited, cycle checks, topological order, union-find, and the shortest-path and spanning-tree greedies. Recognise which one the question wants and the code is mostly a template.",
  minutes: 12,
  sections: [
    {
      heading: "Representing a graph",
      body: `A graph is **vertices** joined by **edges**. Edges can be **directed** (u → v) or **undirected** (u – v), and **weighted** or not. Problems hand you edges in one of three shapes; the first step is almost always to convert to an **adjacency list**.

| Representation | Memory | "Neighbours of u" | "Is u–v an edge?" | Use when |
| :--- | :--- | :--- | :--- | :--- |
| Edge list \`[[u, v, w], …]\` | O(E) | O(E) | O(E) | Kruskal's, Bellman-Ford (scan all edges) |
| Adjacency list \`adj[u] = [v, …]\` | O(V + E) | O(degree) | O(degree) | Almost everything: BFS, DFS, Dijkstra |
| Adjacency matrix \`m[u][v]\` | O(V²) | O(V) | O(1) | Dense graphs, tiny V |

\`\`\`ts
const adj: number[][] = Array.from({ length: n }, () => []);
for (const [u, v] of edges) {
  adj[u].push(v);
  adj[v].push(u); // undirected: add both directions
}
\`\`\`

Sometimes the graph is **implicit**: points on a plane where every pair is an edge (**Min Cost to Connect All Points**), or a node object with a \`neighbors\` array (**Clone Graph**). The algorithms don't change; only how you read neighbours does.`,
    },
    {
      heading: "BFS and DFS with a visited set",
      body: `Both visit every vertex reachable from a start in **O(V + E)**. The visited set is what stops them looping forever around a cycle.

\`\`\`ts
const visited = new Array<boolean>(n).fill(false);
const queue = [start];
visited[start] = true;               // mark on push, not on pop
for (let head = 0; head < queue.length; head++) {
  const u = queue[head];
  for (const v of adj[u]) if (!visited[v]) { visited[v] = true; queue.push(v); }
}
\`\`\`

- **BFS** (queue) explores in rings of distance, so in an **unweighted** graph it finds shortest paths.
- **DFS** (recursion or a stack) goes deep first; it's the natural fit for paths, backtracking, cycle detection and topological order.
- **Components:** start a traversal from every unvisited vertex; the number of starts is the number of components.

Two practical points: use a **head index** instead of \`queue.shift()\` (shift is O(n)), and prefer an explicit stack when V can be ~10⁵, because a recursive DFS on a long chain overflows the call stack.

Used by **Find if Path Exists**, **Clone Graph** (the visited set is an original → copy map), **Number of Operations to Make Network Connected** and **All Paths From Source to Target** — which deliberately has **no** visited set, because in a DAG a node should be revisited along different routes.`,
    },
    {
      heading: "Cycle detection",
      body: `The rule depends on the edge direction.

**Undirected:** every edge u–v appears again from v's side, so the vertex you came from always looks visited. Pass the **parent** along and ignore it; any *other* visited neighbour means a cycle (**Detect Cycle in an Undirected Graph**). Union-find works too: an edge whose ends already share a root closes a cycle.

**Directed:** a visited neighbour isn't enough (two paths can merge without a cycle). Use **three colours**: white = unvisited, grey = on the current DFS path, black = finished. Reaching a **grey** vertex is a back edge, i.e. a cycle. Or run Kahn's algorithm: if it outputs fewer than V vertices, there's a cycle.

| Graph | Cycle when… |
| :--- | :--- |
| Undirected | a visited neighbour that isn't the parent |
| Directed | a neighbour that's still on the current path (grey) |

A connected undirected graph has a cycle exactly when E ≥ V (a tree has E = V − 1).`,
    },
    {
      heading: "Topological sort",
      body: `In a **DAG**, a topological order lists every vertex so all edges point forward. It answers "what order respects these dependencies?" (build steps, course prerequisites).

- **DFS post-order, reversed:** push a vertex after all its neighbours finish; reverse at the end. For any edge u → v, v finishes first, so u lands before v (**Topological Sort (DFS)**).
- **Kahn's algorithm:** repeatedly remove vertices with in-degree 0. Iterative, and it detects cycles.

\`\`\`ts
const dfs = (u: number) => {
  visited[u] = true;
  for (const v of adj[u]) if (!visited[v]) dfs(v);
  order.push(u);           // post-order
};
for (let u = 0; u < n; u++) if (!visited[u]) dfs(u);
order.reverse();
\`\`\`

Topological order is also the order for **DP on a DAG**: counting paths, longest path. **Number of Ways to Arrive at Destination** is that DP run over the shortest-path DAG, in distance order.`,
    },
    {
      heading: "Union-find (disjoint set union)",
      body: `Union-find keeps a set of disjoint groups and supports two operations in near-O(1):

- \`find(x)\`: the root (representative) of x's group.
- \`union(a, b)\`: merge the two groups; it reports whether they were different.

\`\`\`ts
const parent = Array.from({ length: n }, (_, i) => i);
const size = new Array<number>(n).fill(1);
const find = (x: number): number => {
  while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } // path halving
  return x;
};
const union = (a: number, b: number): boolean => {
  a = find(a); b = find(b);
  if (a === b) return false;            // already connected: this edge is redundant
  if (size[a] < size[b]) [a, b] = [b, a];
  parent[b] = a; size[a] += size[b];    // union by size
  return true;
};
\`\`\`

With **path compression** and **union by size**, each operation costs α(n), the inverse Ackermann function (≤ 4 in practice).

Reach for it when the question is about **connectivity**, not paths: counting components and redundant edges (**Number of Operations to Make Network Connected**), "are u and v connected?" (**Find if Path Exists**), undirected cycle checks, and Kruskal's MST. It only works for undirected connectivity.`,
    },
    {
      heading: "Shortest paths: BFS, Dijkstra, Bellman-Ford",
      body: `Pick by edge weights and constraints.

| Situation | Algorithm | Time |
| :--- | :--- | :--- |
| Unweighted | BFS | O(V + E) |
| Non-negative weights | Dijkstra (min-heap) | O(E log V) |
| Dense, small V | Dijkstra with an array scan | O(V²) |
| Negative weights, or a limit on edges used | Bellman-Ford | O(V · E), or O(k · E) for k rounds |

**Dijkstra:** pop the closest unsettled vertex, relax its edges (\`dist[v] = min(dist[v], dist[u] + w)\`), skip stale heap entries. It's greedy: once popped, a vertex's distance is final — true only with non-negative weights. Adding a \`ways\` array that resets on a shorter route and adds on a tie counts shortest paths (**Number of Ways to Arrive at Destination**).

**Bellman-Ford:** relax **every** edge, V − 1 rounds. After round i, \`dist\` is exact for paths of at most i edges. That round structure is precisely what **Cheapest Flights Within K Stops** needs: run k + 1 rounds, reading from a copy of the previous round so one round can't chain two edges. Plain Dijkstra fails there, because the cheapest route into a city may already have used too many stops.`,
    },
    {
      heading: "Minimum spanning tree: Kruskal and Prim",
      body: `A **spanning tree** connects all V vertices with V − 1 edges and no cycle. The **minimum** one has the smallest total weight.

Both classic algorithms are greedy, justified by the **cut property**: for any split of the vertices into two groups, the lightest edge crossing the split belongs to some MST.

- **Kruskal's:** sort all edges by weight; add each edge that joins two different components (union-find). O(E log E). Best for sparse graphs or an existing edge list.
- **Prim's:** grow one tree from any vertex, always adding the cheapest edge leaving it. With a heap, O(E log V); with a plain \`minDist\` array and a linear scan, **O(V²)** and O(V) memory — the best choice for a dense or complete graph.

**Min Cost to Connect All Points** is a complete graph (every pair of points is an edge, ~5 × 10⁵ edges for 1000 points), so array-based Prim's avoids building or sorting any edge list.

Don't confuse an MST with a shortest-path tree: the MST minimises the **sum** of edges; Dijkstra's tree minimises each vertex's distance **from one source**.`,
    },
    {
      heading: "Special walks: all paths and Eulerian paths",
      body: `Two problems ask for walks rather than distances.

- **All paths in a DAG** (**All Paths From Source to Target**): backtracking DFS — push, recurse, pop — copying the path at the target. The output can be exponential (2ⁿ⁻² paths), which is why n is tiny.
- **Use every edge exactly once** (**Reconstruct Itinerary**): an **Eulerian path**. Hierholzer's algorithm runs DFS and appends a vertex only once its edges run out (post-order), then reverses. Dead ends are recorded first and end up last, so detours get spliced in without backtracking. Sorting each adjacency list gives the lexically smallest answer.

Remember the difference: a visited set is per **vertex**; Hierholzer's uses up **edges** (tickets), and vertices repeat freely.`,
    },
    {
      heading: "Picking the tool",
      body: `| The question says… | Reach for |
| :--- | :--- |
| "Is there a path / how many groups?" | BFS/DFS with visited, or union-find |
| "Copy the graph" | Traversal + original → copy map |
| "List every path" | Backtracking DFS |
| "Use every edge once" | Hierholzer's (Eulerian path) |
| "Does it have a cycle?" | Parent check (undirected) / three colours or Kahn's (directed) |
| "Order with dependencies" | Topological sort |
| "Fewest edges" | BFS |
| "Cheapest path, weights ≥ 0" | Dijkstra |
| "Cheapest path with ≤ k edges" or negative weights | Bellman-Ford |
| "How many cheapest paths" | Dijkstra + count array |
| "Connect everything at minimum cost" | MST: Kruskal (sparse) / Prim (dense) |`,
    },
  ],
  keywords: [
    { term: "Adjacency list", meaning: "adj[u] = neighbours of u; O(V + E) memory, O(degree) lookups." },
    { term: "Visited set", meaning: "Marks vertices already reached so traversal is O(V + E) and cycles terminate." },
    { term: "Back edge", meaning: "An edge to a vertex on the current DFS path — a cycle in a directed graph." },
    { term: "Topological order", meaning: "Every edge points forward; exists only for a DAG." },
    { term: "Union-find (DSU)", meaning: "find/union with path compression + union by size, α(n) each." },
    { term: "Relaxation", meaning: "dist[v] = min(dist[v], dist[u] + w): the step shared by Dijkstra and Bellman-Ford." },
    { term: "Cut property", meaning: "The lightest edge across any cut is in some MST — why greedy MSTs are correct." },
    { term: "Eulerian path", meaning: "A walk using every edge exactly once (Hierholzer's)." },
  ],
  bonus: [
    "State the graph's shape first: directed or not, weighted or not, how many vertices and edges. The algorithm follows from that.",
    "Say why Dijkstra needs non-negative weights, and give the case where it fails (negative edges or an edge-count limit).",
    "Mention recursion depth for DFS at 10⁵ vertices and offer an explicit stack.",
    "Pick Prim's or Kruskal's by density and say so out loud.",
    "Mark visited when you push to a BFS queue, not when you pop, and explain why.",
  ],
  questions: [
    { q: "BFS or DFS — when does it matter?", a: "For plain reachability, either. BFS gives shortest paths in unweighted graphs. DFS gives post-order, which is what cycle detection in directed graphs and topological sort rely on, and it's the shape of backtracking." },
    { q: "Why doesn't Dijkstra work with negative edges?", a: "It settles a vertex the first time it's popped, assuming no later path can be cheaper. A negative edge discovered later can make a settled vertex cheaper, so the greedy choice was wrong. Bellman-Ford handles negatives." },
    { q: "How do you detect a cycle in an undirected vs a directed graph?", a: "Undirected: DFS with a parent; a visited neighbour that isn't the parent is a cycle (or union-find). Directed: three colours; reaching a vertex still on the current path is a cycle (or Kahn's leaves vertices unprocessed)." },
    { q: "What do path compression and union by size buy?", a: "They keep the union-find trees nearly flat, so find and union run in O(α(n)) amortised — effectively constant. Without them a find can be O(n)." },
    { q: "Kruskal or Prim?", a: "Kruskal (sort edges + union-find) for sparse graphs or when edges are already listed: O(E log E). Prim with an array for dense graphs: O(V²) with no edge list. Prim with a heap for sparse adjacency lists: O(E log V)." },
    { q: "How many edges does a tree on V vertices have?", a: "V − 1. Fewer can't connect everything; more must create a cycle. That's the quick −1 check in Make Network Connected." },
  ],
  recap: [
    "Convert to an adjacency list; BFS/DFS with visited is O(V + E).",
    "Cycles: parent check (undirected), three colours or Kahn's (directed).",
    "Topological order = reversed DFS post-order, or Kahn's in-degree queue.",
    "Union-find for connectivity: components, redundant edges, Kruskal.",
    "BFS (unweighted), Dijkstra (≥ 0), Bellman-Ford (≤ k edges / negatives); MST by Kruskal (sparse) or Prim (dense).",
  ],
};

export default note;
