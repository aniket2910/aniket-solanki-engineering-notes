import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "binary-tree-maximum-path-sum",
  pattern: "Return best one-sided gain, record the bend",
  topics: ["Tree", "Depth-First Search", "Dynamic Programming", "Binary Tree"],
  companies: ["Meta", "Amazon", "Google", "Microsoft", "DoorDash", "Bloomberg", "Apple", "Uber"],
  gist: "Diameter with weights and negatives. Each node returns the best downward path it can offer its parent (dropping negative branches), and records the best path that bends at it.",
  statement: `Think of a **path** as a walk along the edges of a binary tree that never visits a node twice. It can start and end anywhere, may skip the root, and has at least one node.

Add up the values on a path to get its sum. Return the **biggest sum** any path in the tree can have.`,
  constraints: ["1 ≤ number of nodes ≤ 3 × 10⁴", "-1000 ≤ Node.val ≤ 1000"],
  examples: [
    { input: "root = [1, 2, 3]", output: "6", explain: "2 → 1 → 3." },
    { input: "root = [-10, 9, 20, null, null, 15, 7]", output: "42", explain: "15 → 20 → 7; the root −10 only lowers it." },
  ],
  predict: [
    { input: "root = [-3]", output: "-3", why: "The path must have at least one node, so the answer can be negative." },
    { input: "root = [-1, -2, -3]", output: "-1", why: "All negative: the best path is the single largest node." },
    { input: "root = [2, -1]", output: "2", why: "Taking −1 only hurts; the node alone wins." },
  ],
  edgeCases: ["All values negative (answer is the max single node, not 0)", "Single node", "Best path avoids the root", "Negative subtrees should be dropped, not added"],
  hints: [
    "As in Diameter, every path has one highest node where it bends. What's the best path that bends at a given node?",
    "A parent can only extend a path that goes down one side of its child. What should the child return to its parent — and what if that value is negative?",
    "`gain(node)` returns `node.val + max(0, gain(left), gain(right))`. At each node, update `best = max(best, node.val + max(0, gain(left)) + max(0, gain(right)))`. Start best at −∞.",
  ],
  approaches: [
    {
      name: "Try every node as the bend, recomputing gains",
      idea: "For each node, compute the best downward path from its left child and right child with a separate function, combine them with the node, and recurse into both children. Correct, but recomputes the same gains repeatedly.",
      complexity: { time: "O(n²) worst", space: "O(h)", why: "Each gain call walks a whole subtree, once per ancestor." },
      code: `function maxPathSum(root: TreeNode | null): number {
  const down = (n: TreeNode | null): number => (n ? n.val + Math.max(0, down(n.left), down(n.right)) : 0);
  if (!root) return -Infinity;
  const here = root.val + Math.max(0, down(root.left)) + Math.max(0, down(root.right));
  return Math.max(here, maxPathSum(root.left), maxPathSum(root.right));
}`,
    },
    {
      name: "One postorder pass: return gain, record the bend",
      idea: "Each call returns the best sum of a path that starts at this node and goes down one side, clamping a negative child gain to 0 (don't take it). At the same node, the best path bending here is node + left gain + right gain; compare it against a running best. Return and record are different values, exactly as in Diameter.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node is visited once with O(1) work; recursion depth h." },
      code: `function maxPathSum(root: TreeNode | null): number {
  let best = -Infinity;
  const gain = (node: TreeNode | null): number => {
    if (!node) return 0;
    const left = Math.max(0, gain(node.left));
    const right = Math.max(0, gain(node.right));
    best = Math.max(best, node.val + left + right);
    return node.val + Math.max(left, right);
  };
  gain(root);
  return best;
}`,
    },
  ],
  complexityTalk: `O(n) time and O(h) space — the same as Diameter, because it is Diameter with weights. The O(n²) version recomputes downward gains for every ancestor.

What makes it Hard is three decisions you must justify: (1) the parent can only use **one** side of a child (a path can't fork), so the return value is one-sided; (2) a **negative gain is dropped** with max(0, ·), because not extending is allowed; (3) **best starts at −∞**, not 0, because a path must contain at least one node and every value may be negative.`,
  interview: {
    script: `"Every path has a highest node where it bends, so I do one postorder pass. Each call returns the best sum of a path starting at that node and going down one side, because a parent can only extend one branch. If a child's gain is negative I treat it as zero — I just don't take that branch. At each node I also consider the path that bends here, node value plus left gain plus right gain, and update a global best. Best starts at negative infinity since all values could be negative and the path needs at least one node. O(n) time, O(h) space."`,
    keywords: [
      { term: "Gain", meaning: "Best one-sided downward sum from a node." },
      { term: "Clamp negatives to 0", meaning: "Dropping a branch is allowed." },
      { term: "Bend / apex", meaning: "node + left gain + right gain, recorded, never returned." },
      { term: "Tree DP", meaning: "Each subtree's answer computed once, combined at the parent." },
    ],
    bonus: ["Say it's Diameter with weights.", "Explain why the return is one-sided.", "Justify −∞ for the initial best with the all-negative case."],
    mistakes: ["Returning node + left + right to the parent (forks the path)", "Initialising best to 0", "Not clamping negative gains", "Clamping the node's own value instead of the child gains"],
    followUps: [
      { q: "Return the path, not just the sum?", a: "Record which node gave the best bend and which children contributed; then walk each side down following the child that gave the larger gain." },
      { q: "Paths must start at the root?", a: "Then there's no bend: answer = gain(root), but don't clamp the root itself — it must be included." },
      { q: "Max path sum between two leaves?", a: "Only update best at nodes with both children present, and don't clamp (leaves must be included)." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function maxPathSum(root: TreeNode | null): number {

}`,
  tests: [
    { args: [[1, 2, 3]], expected: 6 },
    { args: [[-10, 9, 20, null, null, 15, 7]], expected: 42, label: "Path avoids the root" },
    { args: [[-3]], expected: -3, label: "Single negative node" },
    { args: [[-1, -2, -3]], expected: -1, label: "All negative" },
    { args: [[2, -1]], expected: 2, label: "Drop the negative child" },
    { args: [[5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1]], expected: 48 },
  ],
};

export default note;
