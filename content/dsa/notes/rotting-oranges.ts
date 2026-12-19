import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "rotting-oranges",
  pattern: "Multi-source BFS (queue, level by level)",
  topics: ["Array", "Breadth-First Search", "Matrix", "Queue"],
  companies: ["Amazon", "Microsoft", "Google", "Meta", "Bloomberg", "Apple", "Walmart Labs", "Flipkart"],
  gist: "Every rotten orange spreads at the same time — start BFS from all of them at once, and the number of levels is the answer.",
  statement: `A grid holds empty cells (\`0\`), fresh oranges (\`1\`) and rotten ones (\`2\`). With each minute, rot spreads from every rotten orange to the fresh ones directly **above, below, left and right** of it.

After **how many minutes** is nothing fresh left? Answer \`-1\` if some orange stays fresh for ever.`,
  constraints: ["1 ≤ m, n ≤ 10", "grid[i][j] is 0, 1 or 2"],
  examples: [
    { input: "grid = [[2,1,1],[1,1,0],[0,1,1]]", output: "4" },
    { input: "grid = [[2,1,1],[0,1,1],[1,0,1]]", output: "-1", explain: "The bottom-left orange is never reached." },
    { input: "grid = [[0,2]]", output: "0", explain: "No fresh oranges at minute 0." },
  ],
  predict: [
    { input: "grid = [[2,1,1,1,2]]", output: "2", why: "Both ends rot inward at the same time and meet in the middle. One-at-a-time BFS from the left would wrongly say 3." },
    { input: "grid = [[1]]", output: "-1", why: "A fresh orange with no rotten source never rots." },
    { input: "grid = [[0]]", output: "0", why: "Nothing fresh to begin with." },
  ],
  edgeCases: ["No fresh oranges at the start (0)", "Fresh oranges but no rotten ones (−1)", "A fresh orange walled off by empty cells (−1)", "Several rotten sources", "Diagonal neighbours don't count"],
  hints: [
    "Spreading 'one step per minute' to neighbours is a shortest-distance-in-steps question. Which traversal finds the fewest steps on an unweighted grid?",
    "All rotten oranges spread at the same time. What happens if you put every one of them into the queue before the search starts?",
    "Queue all rotten cells and count the fresh ones. Process the queue one level (minute) at a time; rot each fresh neighbour, decrement the count, enqueue it. Answer: minutes elapsed if fresh hits 0, else −1.",
  ],
  approaches: [
    {
      name: "Simulate minute by minute",
      idea: "Each minute, scan the whole grid and mark fresh oranges next to a rotten one (using a copy so new rot doesn't spread in the same minute). Stop when nothing changes. Correct, but rescans every cell every minute.",
      complexity: { time: "O((m·n)²)", space: "O(m·n)", why: "Up to m·n minutes, each scanning all m·n cells." },
      code: `function orangesRotting(grid: number[][]): number {
  let g = grid.map((row) => [...row]);
  let minutes = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (true) {
    const next = g.map((row) => [...row]);
    let changed = false;
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < g[0].length; c++) {
        if (g[r][c] !== 1) continue;
        if (dirs.some(([dr, dc]) => g[r + dr]?.[c + dc] === 2)) {
          next[r][c] = 2;
          changed = true;
        }
      }
    }
    if (!changed) break;
    g = next;
    minutes++;
  }
  return g.some((row) => row.includes(1)) ? -1 : minutes;
}`,
    },
    {
      name: "Multi-source BFS",
      idea: "Put every rotten orange in the queue at minute 0 and count the fresh ones. Process the queue one level at a time; each level is one minute. A fresh neighbour is rotted when first reached, so it's enqueued exactly once. When the queue empties, any fresh orange left was unreachable.",
      complexity: { time: "O(m·n)", space: "O(m·n)", why: "Each cell enters the queue at most once and checks four neighbours. The queue can hold every cell." },
      code: `function orangesRotting(grid: number[][]): number {
  const rows = grid.length;
  const cols = grid[0].length;
  const g = grid.map((row) => [...row]);
  let queue: [number, number][] = [];
  let fresh = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (g[r][c] === 2) queue.push([r, c]);
      else if (g[r][c] === 1) fresh++;
    }
  }
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let minutes = 0;
  while (queue.length && fresh > 0) {
    const next: [number, number][] = [];
    for (const [r, c] of queue) {
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || g[nr][nc] !== 1) continue;
        g[nr][nc] = 2;
        fresh--;
        next.push([nr, nc]);
      }
    }
    queue = next;
    minutes++;
  }
  return fresh === 0 ? minutes : -1;
}`,
    },
  ],
  complexityTalk: `BFS visits each cell once and checks four neighbours, so O(m·n) time and O(m·n) space for the queue. That's optimal — every cell must be looked at to know whether a fresh orange exists.

**Why BFS, not DFS:** the answer is the *time* for rot to reach the farthest orange, which is a shortest-path distance on an unweighted grid. BFS discovers cells in order of distance; DFS doesn't, so it would need to revisit cells with better times.

**Why multi-source:** running a separate BFS from each rotten orange is O(k·m·n) and then needs a min over sources. Seeding the queue with all sources at distance 0 gives the same result in one pass — equivalent to adding a virtual super-source connected to every rotten orange.

**Two subtle details:** the \`fresh > 0\` guard in the loop stops an extra minute being counted after the last orange rots, and the -1 check is simply "fresh is still above zero".`,
  interview: {
    script: `"Rot spreads one step per minute to all neighbours at the same time, so the answer is the shortest-path distance from the nearest rotten orange to the farthest fresh one — that's BFS. Because all rotten oranges start spreading at once, I seed the queue with all of them: a multi-source BFS. I also count the fresh oranges up front. Then I process the queue level by level; each level is one minute. Every fresh neighbour I reach becomes rotten, the fresh count goes down, and it joins the next level. I stop when the queue is empty or no fresh oranges remain. If fresh is zero I return the minutes, otherwise minus one. Each cell is enqueued at most once, so O(m times n) time and space."`,
    keywords: [
      { term: "Multi-source BFS", meaning: "All starting points enter the queue at distance 0." },
      { term: "Level-order processing", meaning: "One BFS level = one minute." },
      { term: "Mark on enqueue", meaning: "Rot the cell when it's added, so it's never queued twice." },
      { term: "Fresh counter", meaning: "Decides −1 without a final grid scan." },
    ],
    bonus: ["Explain why BFS (shortest path, unweighted).", "Mention the virtual super-source view.", "Avoid mutating the caller's grid, or say you would copy it."],
    mistakes: ["Starting BFS from one rotten orange at a time", "Counting an extra minute after the last rot (no `fresh > 0` guard)", "Marking cells when dequeued instead of enqueued (duplicates in the queue)", "Returning 0 instead of −1 when fresh oranges are unreachable", "Including diagonal neighbours"],
    followUps: [
      { q: "01 Matrix (distance of each cell to the nearest 0)?", a: "Same multi-source BFS: seed every 0, expand outwards, the level at which a cell is reached is its distance." },
      { q: "Walls and Gates?", a: "Multi-source BFS from every gate, filling empty rooms with their level; walls are skipped." },
      { q: "What if rotting took different times per cell?", a: "Weighted edges → Dijkstra with a min-heap instead of a plain queue." },
    ],
  },
  starter: `function orangesRotting(grid: number[][]): number {

}`,
  tests: [
    { args: [[[2, 1, 1], [1, 1, 0], [0, 1, 1]]], expected: 4 },
    { args: [[[2, 1, 1], [0, 1, 1], [1, 0, 1]]], expected: -1, label: "Unreachable orange" },
    { args: [[[0, 2]]], expected: 0, label: "No fresh oranges" },
    { args: [[[2, 1, 1, 1, 2]]], expected: 2, label: "Two sources at once" },
    { args: [[[1]]], expected: -1, label: "No rotten source" },
    { args: [[[0]]], expected: 0, label: "Empty cell only" },
  ],
};

export default note;
