import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "clone-graph",
  pattern: "Traverse with an original → copy map",
  topics: ["Graph", "Hash Table", "Depth-First Search", "Breadth-First Search"],
  companies: ["Meta", "Amazon", "Google", "Microsoft", "Bloomberg", "Uber", "Apple", "Salesforce"],
  gist: "Deep-copy a graph that has cycles — one map from original node to its copy is both the visited set and the way to wire neighbours.",
  statement: `You receive one node of a **connected, undirected** graph. Build a completely separate copy of the whole graph and return the copy of that node.

\`\`\`ts
class _Node { val: number; neighbors: _Node[]; }
\`\`\`

Tests describe the graph as an adjacency list: entry \`i\` holds the neighbours of the node whose value is \`i + 1\`. Your function gets the node with value \`1\`, or \`null\` when the graph is empty. The copy must not reuse **any** original node.`,
  constraints: ["0 ≤ number of nodes ≤ 100", "1 ≤ Node.val ≤ 100, values are unique (node i has val i)", "No repeated edges, no self-loops", "The graph is connected"],
  examples: [
    { input: "adj = [[2, 4], [1, 3], [2, 4], [1, 3]]", output: "[[2, 4], [1, 3], [2, 4], [1, 3]]", explain: "A 4-cycle 1–2–3–4–1. The copy has the same shape, built from fresh nodes." },
    { input: "adj = [[]]", output: "[[]]", explain: "One node, no neighbours." },
    { input: "adj = []", output: "[]", explain: "Empty graph: the input node is null." },
  ],
  predict: [
    { input: "adj = [[2], [1]]", output: "[[2], [1]]", why: "Two nodes pointing at each other — the smallest cycle. Without a map, the copy recurses forever." },
    { input: "adj = [[2, 3], [1, 3], [1, 2]]", output: "[[2, 3], [1, 3], [1, 2]]", why: "A triangle. Each node is reached twice; the map makes sure only one copy is made." },
    { input: "adj = [[]]", output: "[[]]", why: "A lone node: copy it and return it." },
  ],
  edgeCases: ["Empty graph (null input)", "Single node with no neighbours", "Two nodes that point at each other (a cycle of length 2)", "Every node reachable along several paths"],
  hints: [
    "A naive recursive copy of a node copies its neighbours, which copy their neighbours… What happens on a cycle?",
    "You need to know, for any original node, whether it has a copy already, and if so which one. What structure answers both questions?",
    "Keep `Map<original, copy>`. DFS(node): if the map has it, return the copy. Otherwise create the copy, store it in the map **before** recursing, then push `dfs(nb)` for each neighbour.",
  ],
  approaches: [
    {
      name: "BFS with a map",
      idea: "Create the copy of the start node and put the start in a queue. Pop a node; for each neighbour, create its copy (and enqueue it) the first time it's seen, then append the neighbour's copy to the popped node's copy. The map doubles as the visited set.",
      complexity: { time: "O(V + E)", space: "O(V)", why: "Each node is enqueued once and each adjacency entry is read once; the map and queue hold up to V nodes." },
      code: `function cloneGraph(node: _Node | null): _Node | null {
  if (!node) return null;
  const copies = new Map<_Node, _Node>();
  copies.set(node, new _Node(node.val));
  const queue: _Node[] = [node];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const nb of cur.neighbors) {
      if (!copies.has(nb)) {
        copies.set(nb, new _Node(nb.val));
        queue.push(nb);
      }
      copies.get(cur)!.neighbors.push(copies.get(nb)!);
    }
  }
  return copies.get(node)!;
}`,
    },
    {
      name: "DFS with a map",
      idea: "dfs(node) returns the copy of node. If the map already holds a copy, return it — that stops cycles. Otherwise make the copy, register it **before** visiting neighbours, and fill its neighbour list with dfs of each neighbour.",
      complexity: { time: "O(V + E)", space: "O(V)", why: "Every node is copied once and every edge is followed once from each side; the map and the recursion stack are O(V)." },
      code: `function cloneGraph(node: _Node | null): _Node | null {
  if (!node) return null;
  const copies = new Map<_Node, _Node>();
  const dfs = (n: _Node): _Node => {
    const seen = copies.get(n);
    if (seen) return seen;
    const copy = new _Node(n.val);
    copies.set(n, copy); // register before recursing, or a cycle loops forever
    for (const nb of n.neighbors) copy.neighbors.push(dfs(nb));
    return copy;
  };
  return dfs(node);
}`,
    },
  ],
  complexityTalk: `Both versions are O(V + E): each node is created once and each adjacency entry is read once. You can't do better — the copy itself has V nodes and E edges.

The real test is **cycles**. Without the map, the copy of 1 copies 2, which copies 1 again, forever. The map is doing two jobs: it is the **visited set** (stop when seen) and the **lookup** from an original neighbour to the copy that should be wired in.

DFS recursion depth can reach V. At V ≤ 100 that's fine; for a long path of 10⁵ nodes, use the BFS version to avoid a stack overflow.`,
  interview: {
    script: `"The danger is cycles: a plain recursive copy would loop forever. So I keep a map from each original node to its copy. I run DFS: if the node is already in the map I return its copy; otherwise I create the copy, put it in the map right away — before visiting neighbours, which is what breaks the cycle — and then set its neighbours to the DFS of each original neighbour. The map is both my visited set and my original-to-copy lookup. It's O(V + E) time and O(V) space. If the graph could be very deep, I'd switch to BFS with the same map to avoid recursion limits."`,
    keywords: [
      { term: "Deep copy", meaning: "New nodes all the way down; nothing shared with the original." },
      { term: "Original → copy map", meaning: "Visited set and lookup in one structure." },
      { term: "Register before recursing", meaning: "Store the copy before visiting neighbours so a cycle finds it." },
      { term: "O(V + E)", meaning: "Each node once, each edge once from each end." },
    ],
    bonus: [
      "Point out the cycle problem before writing code.",
      "Explain why the copy is stored before the neighbour loop, not after.",
      "Offer BFS as the iterative alternative for deep graphs.",
    ],
    mistakes: [
      "Adding to the map after the neighbour loop (infinite recursion on a cycle)",
      "Keying the map by `val` and assuming values are unique without saying so",
      "Returning an original neighbour instead of its copy",
      "Not handling a null input",
    ],
    followUps: [
      { q: "What if the graph is directed or disconnected?", a: "Directed works unchanged. For a disconnected graph you'd be given a list of nodes; run the same DFS from every node not yet in the map." },
      { q: "Copy a linked list with a random pointer?", a: "Same idea: a map from original to copy, then wire next and random through the map. The O(1)-space version interleaves copies into the original list." },
      { q: "Can you key the map by val?", a: "Only if values are unique, which this problem guarantees. Keying by the node reference is safer in general." },
    ],
  },
  starter: `/**
 * class _Node {
 *   val: number
 *   neighbors: _Node[]
 *   constructor(val?: number, neighbors?: _Node[])
 * }
 */
function cloneGraph(node: _Node | null): _Node | null {

}`,
  tests: [
    { args: [[[2, 4], [1, 3], [2, 4], [1, 3]]], expected: [[2, 4], [1, 3], [2, 4], [1, 3]] },
    { args: [[[2, 3], [1, 3], [1, 2]]], expected: [[2, 3], [1, 3], [1, 2]] },
    { args: [[[2], [1]]], expected: [[2], [1]], label: "Two-node cycle" },
    { args: [[[]]], expected: [[]], label: "Single node" },
    { args: [[]], expected: [], label: "Empty graph" },
  ],
};

export default note;
