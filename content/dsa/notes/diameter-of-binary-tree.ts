import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "diameter-of-binary-tree",
  pattern: "Return height up, update a global answer",
  topics: ["Tree", "Depth-First Search", "Binary Tree"],
  companies: ["Meta", "Amazon", "Google", "Microsoft", "Bloomberg", "Apple", "Uber"],
  gist: "The longest path bends at some node: left height + right height. Return height to the parent, but record the bend at every node.",
  statement: `Given the \`root\` of a binary tree, return the length of its **diameter**: the number of **edges** on the longest path between any two nodes. The path does not have to pass through the root.`,
  constraints: ["1 ≤ number of nodes ≤ 10⁴", "-100 ≤ Node.val ≤ 100"],
  examples: [
    { input: "root = [1, 2, 3, 4, 5]", output: "3", explain: "4 → 2 → 1 → 3 or 5 → 2 → 1 → 3." },
    { input: "root = [1, 2]", output: "1" },
  ],
  predict: [
    { input: "root = [1]", output: "0", why: "One node: no edges." },
    { input: "root = [1, 2, null, 3, 4, 5, null, null, 6]", output: "4", why: "5 → 3 → 2 → 4 → 6 bends at 2, not at the root." },
    { input: "root = [1, 2, 3]", output: "2", why: "Leaf to leaf through the root: two edges." },
  ],
  edgeCases: ["Single node → 0", "Longest path doesn't pass through the root", "Chain → n − 1", "Edges vs nodes (off by one)"],
  hints: [
    "Any path in a tree has one highest node where it bends. If the bend is at node X, how long is the longest such path?",
    "The longest path bending at X = height of X's left subtree + height of X's right subtree (in edges). You need those heights at every node.",
    "Write `height(node)` returning 1 + max(left, right) (null = 0), and before returning, update `best = max(best, left + right)`. Answer = best.",
  ],
  approaches: [
    {
      name: "Height recomputed at every node",
      idea: "For each node, compute left and right heights with a separate function, take their sum as a candidate, and recurse into both children. Correct, but each height call re-walks its subtree.",
      complexity: { time: "O(n²) worst", space: "O(h)", why: "A chain recomputes the height of n, n − 1, … nodes." },
      code: `function diameterOfBinaryTree(root: TreeNode | null): number {
  const height = (n: TreeNode | null): number => (n ? 1 + Math.max(height(n.left), height(n.right)) : 0);
  if (!root) return 0;
  const through = height(root.left) + height(root.right);
  return Math.max(through, diameterOfBinaryTree(root.left), diameterOfBinaryTree(root.right));
}`,
    },
    {
      name: "One pass: return height, record the bend",
      idea: "A postorder helper returns the height of a subtree (in nodes, null = 0). At each node, left height + right height is the number of edges in the longest path bending there, so update a running best. The return value and the answer are different things — that's the pattern.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node is visited once; recursion depth h." },
      code: `function diameterOfBinaryTree(root: TreeNode | null): number {
  let best = 0;
  const height = (node: TreeNode | null): number => {
    if (!node) return 0;
    const left = height(node.left);
    const right = height(node.right);
    best = Math.max(best, left + right);
    return 1 + Math.max(left, right);
  };
  height(root);
  return best;
}`,
    },
  ],
  complexityTalk: `Brute force is O(n²) on a skewed tree because heights are recomputed for every ancestor. The single postorder pass is O(n).

The concept being tested: **what a node returns to its parent is not the same as the answer**. A parent can only extend a path that goes down one side (so it gets the height), while the full answer can bend at the node (left + right). Holding the answer in an outer variable while returning something else is the exact shape of **Binary Tree Maximum Path Sum** — this is its easy version.`,
  interview: {
    script: `"Every path has a highest node where it bends, and the longest path bending at a node is its left height plus its right height in edges. So I do one postorder pass with a helper that returns the height of a subtree. At each node I get both children's heights, update a global best with left plus right, and return one plus the max to the parent — because the parent can only continue down one side. The answer is the best seen. Each node once: O(n) time, O(h) stack."`,
    keywords: [
      { term: "Diameter", meaning: "Longest path between any two nodes, in edges." },
      { term: "Bend / apex node", meaning: "The highest node on a path; left + right height there." },
      { term: "Return vs record", meaning: "Return the one-sided height, record the two-sided path." },
      { term: "Postorder", meaning: "Both heights known before the node decides." },
    ],
    bonus: ["Say explicitly why the return value differs from the answer.", "Mention the path need not go through the root.", "Link it to Max Path Sum as the weighted version."],
    mistakes: ["Returning left + right + 1 to the parent", "Answering only for the root", "Counting nodes instead of edges"],
    followUps: [
      { q: "Diameter of a general tree / graph tree?", a: "Two BFS passes: from any node find the farthest node A, then from A the farthest node B. dist(A, B) is the diameter. Or the same DFS keeping the top two child heights." },
      { q: "Return the path itself?", a: "Track which node gave the best bend and each node's deeper child, then walk down both sides from that node." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function diameterOfBinaryTree(root: TreeNode | null): number {

}`,
  tests: [
    { args: [[1, 2, 3, 4, 5]], expected: 3 },
    { args: [[1, 2]], expected: 1 },
    { args: [[1]], expected: 0, label: "Single node" },
    { args: [[1, 2, null, 3, 4, 5, null, null, 6]], expected: 4, label: "Path avoids the root" },
    { args: [[1, 2, null, 3, null, 4]], expected: 3, label: "Chain" },
  ],
};

export default note;
