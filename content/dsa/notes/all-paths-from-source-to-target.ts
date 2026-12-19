import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "all-paths-from-source-to-target",
  pattern: "DFS with backtracking on a DAG",
  topics: ["Graph", "Backtracking", "Depth-First Search", "Breadth-First Search"],
  companies: ["Amazon", "Google", "Meta", "Microsoft", "Bloomberg", "Uber"],
  gist: "List every path in a DAG — push a node, recurse, pop. No visited set is needed because a DAG has no cycles.",
  statement: `\`graph\` describes a directed graph with **no cycles**: \`graph[i]\` lists the nodes that node \`i\` points to.

With \`n\` nodes numbered from \`0\`, collect **every** route that starts at node \`0\` and ends at node \`n - 1\`. Any order is fine.`,
  constraints: ["2 ≤ n ≤ 15", "0 ≤ graph[i][j] < n, graph[i][j] ≠ i", "All graph[i] values are unique", "The input graph is a DAG"],
  examples: [
    { input: "graph = [[1, 2], [3], [3], []]", output: "[[0, 1, 3], [0, 2, 3]]" },
    { input: "graph = [[4, 3, 1], [3, 2, 4], [3], [4], []]", output: "[[0,4],[0,3,4],[0,1,3,4],[0,1,2,3,4],[0,1,4]]" },
  ],
  predict: [
    { input: "graph = [[1], []]", output: "[[0, 1]]", why: "One edge, one path." },
    { input: "graph = [[], []]", output: "[]", why: "Node 0 has no way out, so no path reaches node 1." },
    { input: "graph = [[1, 2], [2], []]", output: "[[0, 1, 2], [0, 2]]", why: "Two routes into node 2: through 1, and directly." },
  ],
  edgeCases: ["No path at all → empty list", "n = 2 with a direct edge", "Dead-end nodes that don't reach the target", "Dense DAG where the number of paths is exponential"],
  hints: [
    "You need every path, not just whether one exists. Which traversal naturally follows one path all the way before trying the next?",
    "Keep the current path in an array. When you reach node n − 1, save a copy. Do you need a visited set in a DAG?",
    "`dfs(u)`: push u; if u === n − 1 record `[...path]`, else for each v in graph[u] call dfs(v); pop u. Start with dfs(0).",
  ],
  approaches: [
    {
      name: "BFS over partial paths",
      idea: "Queue whole paths, starting with [0]. Pop a path; if it ends at n − 1, record it, otherwise extend it with each neighbour and enqueue the copies. Correct, but every partial path is copied in full and held in the queue at once.",
      complexity: { time: "O(2ⁿ · n)", space: "O(2ⁿ · n)", why: "A DAG can have up to 2ⁿ⁻² paths of length up to n; the queue may hold all partial paths at once." },
      code: `function allPathsSourceTarget(graph: number[][]): number[][] {
  const target = graph.length - 1;
  const result: number[][] = [];
  const queue: number[][] = [[0]];
  for (let head = 0; head < queue.length; head++) {
    const path = queue[head];
    const last = path[path.length - 1];
    if (last === target) {
      result.push(path);
      continue;
    }
    for (const v of graph[last]) queue.push([...path, v]);
  }
  return result;
}`,
    },
    {
      name: "DFS with backtracking",
      idea: "Walk one path at a time with a single shared array: push the node, recurse into each neighbour, pop on the way back. Copy the array only when the target is reached. No visited set: a DAG has no cycles, and revisiting a node through a different route is exactly what produces the different paths.",
      complexity: { time: "O(2ⁿ · n)", space: "O(n) extra", why: "Output-sensitive: up to 2ⁿ⁻² paths, each copied in O(n). Beyond the output, only the path and the recursion stack (depth ≤ n)." },
      code: `function allPathsSourceTarget(graph: number[][]): number[][] {
  const target = graph.length - 1;
  const result: number[][] = [];
  const path: number[] = [];
  const dfs = (u: number): void => {
    path.push(u);
    if (u === target) result.push([...path]);
    else for (const v of graph[u]) dfs(v);
    path.pop(); // backtrack
  };
  dfs(0);
  return result;
}`,
    },
  ],
  complexityTalk: `The answer itself can be exponential: in a DAG where every node points to every later node, there are 2ⁿ⁻² paths from 0 to n − 1. So no algorithm beats O(2ⁿ · n) in the worst case — that's the cost of **writing out** the output. That's why n ≤ 15.

The difference between the approaches is memory: BFS holds every partial path in the queue at once, while DFS with backtracking keeps one path of length ≤ n plus the output.

**Why no visited set:** visited is for cycles and for "process each node once". Here the graph is acyclic and a node **should** be revisited along different routes. If the graph could have cycles, you'd track \`onPath\` (nodes on the current path), not a global visited.`,
  interview: {
    script: `"Since I need every path, I use DFS with backtracking. I keep one path array: I push the current node, and if it's the target I save a copy; otherwise I recurse into each neighbour, then pop the node on the way back. I don't need a visited set because the graph is a DAG — there are no cycles, and visiting a node again through a different route is how I get different paths. The output can have up to 2 to the n − 2 paths, each up to n long, so the time is O(2ⁿ · n), which is unavoidable because I have to write them all out. Extra space beyond the output is just the O(n) path and stack."`,
    keywords: [
      { term: "DAG", meaning: "Directed acyclic graph: edges have a direction and there are no cycles." },
      { term: "Backtracking", meaning: "Push, recurse, pop — one shared path array explores every branch." },
      { term: "Output-sensitive", meaning: "The running time is dominated by the size of the answer." },
      { term: "Copy at the leaf", meaning: "Save `[...path]`, not `path`, or every saved path is the same mutated array." },
    ],
    bonus: [
      "Explain why there's no visited set, and what you'd use if cycles were possible (an on-path set).",
      "State the 2ⁿ⁻² worst case to justify the small n.",
      "Mention memoising suffix paths from each node as an alternative (paths from u = u + paths from each neighbour).",
    ],
    mistakes: [
      "Pushing `path` instead of a copy",
      "Forgetting to pop (paths grow across branches)",
      "Adding a global visited set, which drops valid paths",
      "Stopping at the first path found",
    ],
    followUps: [
      { q: "Only count the paths?", a: "DP on the DAG: ways[n−1] = 1 and ways[u] = sum of ways[v] over u's edges, computed in reverse topological order or with memoised DFS. O(V + E)." },
      { q: "What if the graph might have cycles?", a: "Keep an onPath boolean array: set it on push, clear it on pop, and skip neighbours already on the path. The number of simple paths can still be exponential." },
    ],
  },
  starter: `function allPathsSourceTarget(graph: number[][]): number[][] {

}`,
  tests: [
    { args: [[[1, 2], [3], [3], []]], expected: [[0, 1, 3], [0, 2, 3]] },
    { args: [[[4, 3, 1], [3, 2, 4], [3], [4], []]], expected: [[0, 4], [0, 3, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 4]] },
    { args: [[[1], []]], expected: [[0, 1]], label: "Single edge" },
    { args: [[[], []]], expected: [], label: "No path" },
    { args: [[[1, 2], [2], []]], expected: [[0, 1, 2], [0, 2]], label: "Two routes into the target" },
  ],
};

export default note;
