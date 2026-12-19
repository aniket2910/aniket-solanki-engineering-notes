import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "binary-tree-right-side-view",
  pattern: "BFS by level, keep the last node",
  topics: ["Tree", "Breadth-First Search", "Depth-First Search", "Binary Tree"],
  companies: ["Meta", "Amazon", "Microsoft", "Bloomberg", "Google", "Uber", "Oracle"],
  gist: "The visible node on each level is the rightmost one — which is not always on the right branch. Take the last node of every BFS level, or the first node reached per depth in a right-first DFS.",
  statement: `Look at a binary tree from its right-hand side: on each level, only the last node is visible. List those visible values from the top level to the bottom one.`,
  constraints: ["0 ≤ number of nodes ≤ 100", "-100 ≤ Node.val ≤ 100"],
  examples: [
    { input: "root = [1, 2, 3, null, 5, null, 4]", output: "[1, 3, 4]" },
    { input: "root = [1, 2, 3, 4, null, null, null, 5]", output: "[1, 3, 4, 5]", explain: "Levels 3 and 4 only exist on the left, so their nodes are visible." },
  ],
  predict: [
    { input: "root = []", output: "[]", why: "Nothing to see." },
    { input: "root = [1, 2]", output: "[1, 2]", why: "The left child is visible because nothing is to its right." },
    { input: "root = [1, null, 3]", output: "[1, 3]", why: "A right chain is all visible." },
  ],
  edgeCases: ["Empty tree", "Left subtree deeper than the right (visible nodes come from the left)", "Single node", "Chains"],
  hints: [
    "Is the answer just \"walk down the right children\"? Try a tree whose left side is deeper.",
    "Which node on each level is visible from the right? How do you get one level at a time?",
    "BFS by level and push the last node of each level. Or DFS visiting right before left, recording a node when `depth === result.length` (first time that depth is reached).",
  ],
  approaches: [
    {
      name: "BFS, last node of each level",
      idea: "Level-order traversal; after (or while) processing a level, its last node is the one seen from the right. Clear and iterative.",
      complexity: { time: "O(n)", space: "O(w)", why: "Each node enqueued once; the queue holds one level." },
      code: `function rightSideView(root: TreeNode | null): number[] {
  const out: number[] = [];
  let level: TreeNode[] = root ? [root] : [];
  while (level.length) {
    out.push(level[level.length - 1].val);
    const next: TreeNode[] = [];
    for (const n of level) {
      if (n.left) next.push(n.left);
      if (n.right) next.push(n.right);
    }
    level = next;
  }
  return out;
}`,
    },
    {
      name: "DFS, right child first",
      idea: "Visit node, right, left, carrying the depth. The first node reached at each depth is the rightmost on that level, and `out.length` tells you whether this depth already has one.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node visited once; recursion depth h." },
      code: `function rightSideView(root: TreeNode | null): number[] {
  const out: number[] = [];
  const dfs = (node: TreeNode | null, depth: number): void => {
    if (!node) return;
    if (depth === out.length) out.push(node.val);
    dfs(node.right, depth + 1);
    dfs(node.left, depth + 1);
  };
  dfs(root, 0);
  return out;
}`,
    },
  ],
  complexityTalk: `Both are O(n) time — every node has to be checked because a single deep left node can be visible. They differ in memory: BFS holds a level (O(w), up to n/2), DFS holds a path (O(h)). Pick by tree shape and say so.

The trap the interviewer is fishing for: "just follow the right pointers". It fails whenever the left subtree is deeper, as the second example shows.`,
  interview: {
    script: `"The visible node on each level is the rightmost node of that level, which isn't always on the right branch — if the left side is deeper, its nodes show. So I do level order and record the last node of every level, O(n) time and O(width) space. Alternatively, a DFS that goes right before left and records a node the first time it reaches a new depth gives the same answer with O(height) space."`,
    keywords: [
      { term: "Rightmost per level", meaning: "What the view really is." },
      { term: "First visit per depth", meaning: "depth === out.length in a right-first DFS." },
      { term: "BFS vs DFS space", meaning: "O(width) vs O(height)." },
    ],
    bonus: ["Give the counterexample to \"just go right\".", "Offer both BFS and DFS with their space trade-off.", "Left view is the mirror: last becomes first, or DFS left-first."],
    mistakes: ["Following only right children", "Recording on every visit in DFS instead of first per depth", "Visiting left before right in the DFS version"],
    followUps: [
      { q: "Left side view?", a: "First node of each BFS level, or DFS left before right with the same depth check." },
      { q: "Top view / bottom view?", a: "BFS with horizontal distance (column). Top view keeps the first node seen per column, bottom view the last." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function rightSideView(root: TreeNode | null): number[] {

}`,
  tests: [
    { args: [[1, 2, 3, null, 5, null, 4]], expected: [1, 3, 4] },
    { args: [[1, 2, 3, 4, null, null, null, 5]], expected: [1, 3, 4, 5], label: "Left side deeper" },
    { args: [[]], expected: [], label: "Empty tree" },
    { args: [[1, 2]], expected: [1, 2], label: "Only a left child" },
    { args: [[1, null, 3]], expected: [1, 3] },
  ],
};

export default note;
