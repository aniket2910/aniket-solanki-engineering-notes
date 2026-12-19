import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "number-of-operations-to-make-network-connected",
  pattern: "Count components (union-find); spare cables = redundant edges",
  topics: ["Graph", "Union Find", "Depth-First Search", "Breadth-First Search"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Akamai", "Bloomberg"],
  gist: "Joining c components takes c − 1 cables, and any cable inside a component that closes a cycle is spare. With at least n − 1 cables the answer is always components − 1.",
  statement: `An office has \`n\` computers, numbered from \`0\`, and each entry of \`connections\` is a cable \`[a, b]\` between two of them.

In one move you unplug a cable and use it to join two other computers. What is the **smallest number of moves** after which every computer can reach every other? Answer \`-1\` if there are not enough cables.`,
  constraints: ["1 ≤ n ≤ 10⁵", "1 ≤ connections.length ≤ min(n(n−1)/2, 10⁵)", "a ≠ b, no repeated connections"],
  examples: [
    { input: "n = 4, connections = [[0,1],[0,2],[1,2]]", output: "1", explain: "Move cable 1–2 (redundant: 0–1–2 is already a triangle) to connect computer 3." },
    { input: "n = 6, connections = [[0,1],[0,2],[0,3],[1,2],[1,3]]", output: "2", explain: "Components {0,1,2,3}, {4}, {5}: 3 components need 2 cables, and there are 2 spare." },
    { input: "n = 6, connections = [[0,1],[0,2],[0,3],[1,2]]", output: "-1", explain: "4 cables, but 6 computers need at least 5." },
  ],
  predict: [
    { input: "n = 1, connections = []", output: "0", why: "One computer is already connected (and 0 cables ≥ n − 1 = 0)." },
    { input: "n = 3, connections = [[0,1]]", output: "-1", why: "1 cable < n − 1 = 2: impossible however you move it." },
    { input: "n = 5, connections = [[0,1],[0,2],[3,4],[2,3]]", output: "0", why: "Already one component." },
  ],
  edgeCases: ["Fewer than n − 1 cables → −1 immediately", "Already connected → 0", "Isolated computers with no cables", "One computer"],
  hints: [
    "What's the fewest cables that can possibly connect n computers? Check that before anything else.",
    "If there are enough cables in total, does it matter where the spare ones are? How many moves does it take to join c separate groups?",
    "If `connections.length < n − 1` return −1. Otherwise count connected components c with union-find (start at n, decrement on each successful union) and return c − 1.",
  ],
  approaches: [
    {
      name: "Count components with DFS",
      idea: "Return −1 if there are fewer than n − 1 cables. Build an adjacency list and run an iterative DFS from each unvisited computer, counting how many DFS starts are needed — that's the number of components c. The answer is c − 1.",
      complexity: { time: "O(n + E)", space: "O(n + E)", why: "The adjacency list stores each cable twice; each computer and cable is visited once." },
      code: `function makeConnected(n: number, connections: number[][]): number {
  if (connections.length < n - 1) return -1;
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of connections) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const visited = new Array<boolean>(n).fill(false);
  let components = 0;
  for (let s = 0; s < n; s++) {
    if (visited[s]) continue;
    components++;
    visited[s] = true;
    const stack = [s];
    while (stack.length) {
      const u = stack.pop()!;
      for (const v of adj[u]) {
        if (!visited[v]) {
          visited[v] = true;
          stack.push(v);
        }
      }
    }
  }
  return components - 1;
}`,
    },
    {
      name: "Union-find",
      idea: "Return −1 if there are fewer than n − 1 cables. Start with n components; union the ends of each cable, and every union that merges two different sets lowers the count by one (a cable whose ends already share a root is spare). Return components − 1.",
      complexity: { time: "O(n + E · α(n))", space: "O(n)", why: "Each union/find is near-constant with path compression and union by size; only parent and size arrays." },
      code: `function makeConnected(n: number, connections: number[][]): number {
  if (connections.length < n - 1) return -1;
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = new Array<number>(n).fill(1);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  let components = n;
  for (const [u, v] of connections) {
    let a = find(u);
    let b = find(v);
    if (a === b) continue; // redundant cable: free to move
    if (size[a] < size[b]) [a, b] = [b, a];
    parent[b] = a;
    size[a] += size[b];
    components--;
  }
  return components - 1;
}`,
    },
  ],
  complexityTalk: `The insight replaces any simulation of moving cables with arithmetic:

- Connecting n computers needs **at least n − 1** cables (a spanning tree). Fewer → −1.
- A component of k computers needs only k − 1 cables; any more are **redundant** and free to move.
- With E ≥ n − 1, the redundant count is E − (n − c) ≥ c − 1, so there are always enough spare cables, and joining c components takes exactly **c − 1** moves.

So the work is just counting components: O(n + E) with DFS, or O(n + E·α(n)) with union-find in O(n) memory. Union-find is the natural fit because "did this cable merge two groups?" is exactly what \`union\` reports.`,
  interview: {
    script: `"First a counting argument: connecting n computers needs at least n − 1 cables, so if there are fewer I return −1. Otherwise there are always enough spare cables, and the only question is how many separate groups exist — c groups take c − 1 moves to join. So I count components with union-find: I start with n, and every cable that joins two different sets decrements the count; a cable whose ends already share a root is redundant. The answer is components minus one. That's near-linear time, O(n + E·α(n)), and O(n) space. DFS counting components would also work in O(n + E)."`,
    keywords: [
      { term: "Spanning tree needs n − 1 edges", meaning: "The minimum to connect n vertices." },
      { term: "Connected components", meaning: "Groups that can already reach each other; c groups need c − 1 links." },
      { term: "Redundant edge", meaning: "An edge whose ends are already connected — it closes a cycle and can be moved." },
      { term: "Path compression + union by size", meaning: "Keeps union-find trees almost flat: α(n) per operation." },
    ],
    bonus: [
      "State the n − 1 bound first — it decides the −1 case in O(1).",
      "Prove there are always enough spare cables when E ≥ n − 1.",
      "Explain why union-find's merge count gives components directly.",
    ],
    mistakes: [
      "Counting redundant cables and comparing them to c − 1 without the n − 1 shortcut (works, but extra logic and easy to get wrong)",
      "Returning c instead of c − 1",
      "Forgetting isolated computers with no cables are components too",
      "Recursive DFS on 10⁵ nodes (stack overflow)",
    ],
    followUps: [
      { q: "Which cables should be moved?", a: "Exactly the ones whose union found both ends already connected. Collect them, and connect each to a representative of a different component." },
      { q: "What if cables have costs?", a: "Then it's a minimum spanning tree problem: Kruskal's (sort edges, union-find) or Prim's." },
    ],
  },
  starter: `function makeConnected(n: number, connections: number[][]): number {

}`,
  tests: [
    { args: [4, [[0, 1], [0, 2], [1, 2]]], expected: 1 },
    { args: [6, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3]]], expected: 2 },
    { args: [6, [[0, 1], [0, 2], [0, 3], [1, 2]]], expected: -1, label: "Too few cables" },
    { args: [5, [[0, 1], [0, 2], [3, 4], [2, 3]]], expected: 0, label: "Already connected" },
    { args: [1, []], expected: 0, label: "One computer" },
  ],
};

export default note;
