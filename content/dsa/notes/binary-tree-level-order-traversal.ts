import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "binary-tree-level-order-traversal",
  pattern: "BFS by level (snapshot the queue size)",
  topics: ["Tree", "Breadth-First Search", "Queue", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Meta", "Google", "Bloomberg", "Apple", "LinkedIn", "Oracle"],
  gist: "Use a queue, and before processing a level read its size — exactly that many nodes belong to the current level.",
  statement: `Read a binary tree **one level at a time**, from the top down and left to right within a level. Return one inner list per level.`,
  constraints: ["0 ≤ number of nodes ≤ 2000", "-1000 ≤ Node.val ≤ 1000"],
  examples: [
    { input: "root = [3, 9, 20, null, null, 15, 7]", output: "[[3], [9, 20], [15, 7]]" },
    { input: "root = [1]", output: "[[1]]" },
  ],
  predict: [
    { input: "root = []", output: "[]", why: "No levels at all — not [[]]." },
    { input: "root = [1, 2, null, 3]", output: "[[1], [2], [3]]", why: "A chain has one node per level." },
    { input: "root = [1, 2, 3, 4, null, null, 5]", output: "[[1], [2, 3], [4, 5]]", why: "Gaps don't create empty slots; 4 and 5 are on the same level." },
  ],
  edgeCases: ["Empty tree returns []", "Single node", "Skewed tree (n levels of one node)", "Gaps in the middle of a level"],
  hints: [
    "Which data structure hands nodes back in the order they were discovered?",
    "A plain queue mixes levels together. At the moment a level starts, what does the queue contain — and how many items is that?",
    "Loop while the queue is non-empty: `size = queue.length`, pop exactly `size` nodes into one row, pushing their children; push the row.",
  ],
  approaches: [
    {
      name: "DFS with a depth parameter",
      idea: "Preorder DFS carrying the depth. The first time a depth is reached, open a new row; append each node to `rows[depth]`. Left is visited before right, so each row comes out left to right.",
      complexity: { time: "O(n)", space: "O(h)", why: "One visit per node; recursion depth h (output not counted)." },
      code: `function levelOrder(root: TreeNode | null): number[][] {
  const rows: number[][] = [];
  const dfs = (node: TreeNode | null, depth: number): void => {
    if (!node) return;
    if (rows.length === depth) rows.push([]);
    rows[depth].push(node.val);
    dfs(node.left, depth + 1);
    dfs(node.right, depth + 1);
  };
  dfs(root, 0);
  return rows;
}`,
    },
    {
      name: "BFS with a queue, one level at a time",
      idea: "Start with the root in a queue. At the start of each level, the queue holds exactly that level, so record its size and pop that many nodes, pushing their children for the next level. A head index avoids O(n) `shift()` calls.",
      complexity: { time: "O(n)", space: "O(w)", why: "Each node is enqueued and dequeued once; the queue holds at most one level, w = maximum width (up to n/2 for a full tree)." },
      code: `function levelOrder(root: TreeNode | null): number[][] {
  const rows: number[][] = [];
  if (!root) return rows;
  let level: TreeNode[] = [root];
  while (level.length) {
    const row: number[] = [];
    const next: TreeNode[] = [];
    for (const node of level) {
      row.push(node.val);
      if (node.left) next.push(node.left);
      if (node.right) next.push(node.right);
    }
    rows.push(row);
    level = next;
  }
  return rows;
}`,
    },
  ],
  complexityTalk: `O(n) time either way. Space differs: DFS is O(h), BFS is O(w) — the widest level. A complete tree has w ≈ n/2, so BFS can use more memory than DFS; a skewed tree has w = 1 but h = n, so the reverse. Saying that trade-off out loud is the senior signal.

**JS detail:** \`queue.shift()\` is O(n) on arrays, which quietly makes a naive BFS O(n²). Swapping in a fresh array per level (as above) or a head index keeps it linear.

This "snapshot the size" loop is the template for **Zigzag**, **Right Side View**, **Average of Levels**, **Minimum Depth** and **Populating Next Pointers**.`,
  interview: {
    script: `"I'll do BFS with a queue. The key is grouping by level: when a level starts, the queue contains exactly that level, so I take its size and process that many nodes, pushing their children for the next round. Each node goes in and out once, so O(n) time; space is the widest level, up to n over 2. In JavaScript I avoid shift(), which is O(n), by building the next level in a fresh array. A DFS that carries depth and appends to rows[depth] gives the same output in O(h) stack instead."`,
    keywords: [
      { term: "BFS", meaning: "Visit by distance from the root, using a FIFO queue." },
      { term: "Level size snapshot", meaning: "queue.length at the start of a level = nodes in that level." },
      { term: "O(w) space", meaning: "Width of the widest level, up to n/2." },
      { term: "shift() is O(n)", meaning: "Use a head index or per-level arrays." },
    ],
    bonus: ["Compare BFS O(w) vs DFS O(h) memory.", "Mention the shift() cost in JS.", "List the problems this template unlocks."],
    mistakes: ["Returning [[]] for an empty tree", "Reading queue.length inside the loop while it changes", "Pushing null children into the queue"],
    followUps: [
      { q: "Bottom-up level order?", a: "Same BFS, then reverse the rows (or unshift each row)." },
      { q: "Minimum depth?", a: "BFS and return the level number of the first leaf found — it stops early, which DFS can't." },
      { q: "N-ary tree?", a: "Identical, pushing every child instead of left and right." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function levelOrder(root: TreeNode | null): number[][] {

}`,
  tests: [
    { args: [[3, 9, 20, null, null, 15, 7]], expected: [[3], [9, 20], [15, 7]] },
    { args: [[1]], expected: [[1]], label: "Single node" },
    { args: [[]], expected: [], label: "Empty tree" },
    { args: [[1, 2, 3, 4, null, null, 5]], expected: [[1], [2, 3], [4, 5]], label: "Gaps in a level" },
    { args: [[1, 2, null, 3, null, 4]], expected: [[1], [2], [3], [4]], label: "Left chain" },
  ],
};

export default note;
