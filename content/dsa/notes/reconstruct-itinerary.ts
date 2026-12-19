import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "reconstruct-itinerary",
  pattern: "Eulerian path (Hierholzer's algorithm)",
  topics: ["Graph", "Depth-First Search", "Eulerian Circuit", "Sorting"],
  companies: ["Google", "Amazon", "Meta", "Uber", "Microsoft", "Bloomberg", "Apple"],
  gist: "Use every ticket exactly once — an Eulerian path. Greedy smallest-first DFS, adding each airport to the route only when it's stuck, then reverse.",
  statement: `You find a pile of used plane tickets, each \`[from, to]\`. The trip started at \`"JFK"\` and used **every ticket exactly once**.

Put the airports in the order they were visited. If several orders are possible, choose the one that comes **first alphabetically**, comparing airport by airport. At least one order always works.`,
  constraints: ["1 ≤ tickets.length ≤ 300", "tickets[i].length = 2, each airport is 3 uppercase letters", "from ≠ to", "At least one valid itinerary exists"],
  examples: [
    { input: `tickets = [["MUC","LHR"],["JFK","MUC"],["SFO","SJC"],["LHR","SFO"]]`, output: `["JFK","MUC","LHR","SFO","SJC"]`, explain: "Only one way to chain the four tickets." },
    { input: `tickets = [["JFK","SFO"],["JFK","ATL"],["SFO","ATL"],["ATL","JFK"],["ATL","SFO"]]`, output: `["JFK","ATL","JFK","SFO","ATL","SFO"]`, explain: `["JFK","SFO","ATL","JFK","ATL","SFO"] is also valid but larger in lexical order.` },
  ],
  predict: [
    { input: `tickets = [["JFK","KUL"],["JFK","NRT"],["NRT","JFK"]]`, output: `["JFK","NRT","JFK","KUL"]`, why: "KUL is smaller, but it's a dead end: going there first strands the other two tickets. Greedy-only fails here." },
    { input: `tickets = [["JFK","AAA"]]`, output: `["JFK","AAA"]`, why: "One ticket." },
    { input: `tickets = [["JFK","A"],["A","JFK"],["JFK","A"]]`, output: `["JFK","A","JFK","A"]`, why: "Duplicate tickets are separate edges and each must be used." },
  ],
  edgeCases: ["A lexically smaller branch that is a dead end", "Duplicate tickets between the same pair", "Revisiting JFK mid-route", "A single ticket"],
  hints: [
    "Airports are vertices and tickets are edges. \"Use every edge exactly once\" has a name in graph theory — what is it?",
    "Greedily taking the smallest destination can get stuck before all tickets are used. Instead of undoing, what if an airport is only written down once it has no tickets left?",
    "Sort each airport's destinations (store them in reverse so `pop()` gives the smallest). DFS from JFK: while the airport has tickets, pop one and recurse; then push the airport onto `route`. Return `route` reversed.",
  ],
  approaches: [
    {
      name: "Backtracking over sorted tickets",
      idea: "Sort destinations. DFS from JFK, trying the smallest unused ticket first; when the route has used all tickets, stop. If a branch dead-ends early, un-use the ticket and try the next. The first complete route found is the lexically smallest, but bad branches can cost exponential time.",
      complexity: { time: "O(E^d) worst case", space: "O(E)", why: "d is the max out-degree; backtracking may try many orderings before finding one that uses every ticket." },
      code: `function findItinerary(tickets: string[][]): string[] {
  const graph = new Map<string, { to: string; used: boolean }[]>();
  for (const [from, to] of [...tickets].sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))) {
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from)!.push({ to, used: false });
  }
  const route = ["JFK"];
  const dfs = (airport: string): boolean => {
    if (route.length === tickets.length + 1) return true;
    for (const t of graph.get(airport) ?? []) {
      if (t.used) continue;
      t.used = true;
      route.push(t.to);
      if (dfs(t.to)) return true;
      route.pop();
      t.used = false;
    }
    return false;
  };
  dfs("JFK");
  return route;
}`,
    },
    {
      name: "Hierholzer's algorithm (post-order DFS)",
      idea: "Keep each airport's destinations sorted descending, so pop() takes the smallest. DFS from JFK: while the current airport has tickets left, pop the smallest and visit it. Only when an airport is out of tickets is it appended to the route. A dead end therefore gets appended first and ends up last after reversal — the detour is spliced in automatically, with no undoing.",
      complexity: { time: "O(E log E)", space: "O(E)", why: "Sorting the tickets dominates; the DFS itself pops each ticket exactly once. The graph, stack and route hold O(E) entries." },
      code: `function findItinerary(tickets: string[][]): string[] {
  const graph = new Map<string, string[]>();
  // Sort descending so pop() returns the lexically smallest destination.
  const sorted = [...tickets].sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0));
  for (const [from, to] of sorted) {
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from)!.push(to);
  }
  const route: string[] = [];
  const stack = ["JFK"];
  while (stack.length) {
    const top = stack[stack.length - 1];
    const next = graph.get(top);
    if (next && next.length) stack.push(next.pop()!);
    else route.push(stack.pop()!); // stuck: this airport is final in what's left
  }
  return route.reverse();
}`,
    },
  ],
  complexityTalk: `The tempting greedy ("always fly to the smallest destination") is O(E log E) but **wrong**: it can walk into a dead end like KUL while tickets remain elsewhere. Backtracking fixes correctness but can blow up exponentially in a graph full of choices.

**Hierholzer's algorithm** gets both: it's still greedy smallest-first, but it records an airport only **after** all its tickets are used (post-order). The first airport to get stuck must be the end of the whole trip (an Eulerian path ends at the one vertex with more in-edges than out-edges), so it's written first and reversed to last. Each ticket is popped once: O(E) for the walk, O(E log E) with the sort.

Using an explicit stack instead of recursion keeps it safe for long routes.`,
  interview: {
    script: `"Airports are vertices and tickets are directed edges, and I need a path that uses every edge exactly once — an Eulerian path. Plain greedy smallest-first can dead-end, so I use Hierholzer's algorithm. I sort each airport's destinations so I always take the smallest first. Then I DFS from JFK with a stack: while the top airport still has tickets, I pop its smallest destination and push it. When an airport has no tickets left, I move it to the route. Dead ends are recorded first, so reversing the route at the end gives the right order, with any detour spliced in. Each ticket is used once, so it's O(E log E) for the sort and O(E) space."`,
    keywords: [
      { term: "Eulerian path", meaning: "A path that uses every edge exactly once." },
      { term: "Hierholzer's algorithm", meaning: "DFS that records a vertex once its edges run out, then reverses." },
      { term: "Post-order", meaning: "Add the node after exploring all its outgoing edges." },
      { term: "Lexical order", meaning: "Sort destinations so the smallest is tried first." },
    ],
    bonus: [
      "Give the KUL/NRT counterexample to show why plain greedy fails.",
      "Explain why the first stuck airport is the true end of the trip.",
      "Store destinations in reverse so pop() is O(1) (or use a min-heap per airport).",
    ],
    mistakes: [
      "Plain greedy without post-order (fails on dead ends)",
      "Marking airports visited instead of tickets (airports repeat; tickets don't)",
      "Forgetting to reverse the route",
      "Collapsing duplicate tickets into one edge",
    ],
    followUps: [
      { q: "When does an Eulerian path exist in a directed graph?", a: "All vertices with edges are connected, and either every vertex has in-degree = out-degree (a circuit), or exactly one has out − in = 1 (the start) and one has in − out = 1 (the end)." },
      { q: "What if no start were given?", a: "Pick the vertex with out − in = 1 if there is one, otherwise any vertex with an outgoing edge." },
      { q: "Undirected version?", a: "Same algorithm, but remove each edge from both endpoints when used. A path exists when 0 or 2 vertices have odd degree." },
    ],
  },
  starter: `function findItinerary(tickets: string[][]): string[] {

}`,
  tests: [
    { args: [[["MUC", "LHR"], ["JFK", "MUC"], ["SFO", "SJC"], ["LHR", "SFO"]]], expected: ["JFK", "MUC", "LHR", "SFO", "SJC"] },
    { args: [[["JFK", "SFO"], ["JFK", "ATL"], ["SFO", "ATL"], ["ATL", "JFK"], ["ATL", "SFO"]]], expected: ["JFK", "ATL", "JFK", "SFO", "ATL", "SFO"] },
    { args: [[["JFK", "KUL"], ["JFK", "NRT"], ["NRT", "JFK"]]], expected: ["JFK", "NRT", "JFK", "KUL"], label: "Smallest branch is a dead end" },
    { args: [[["JFK", "AAA"]]], expected: ["JFK", "AAA"], label: "Single ticket" },
    { args: [[["JFK", "A"], ["A", "JFK"], ["JFK", "A"]]], expected: ["JFK", "A", "JFK", "A"], label: "Duplicate tickets" },
  ],
};

export default note;
