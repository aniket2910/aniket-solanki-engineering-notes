import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "balanced-binary-tree",
  pattern: "Return info up (height, −1 as a fail flag)",
  topics: ["Tree", "Depth-First Search", "Binary Tree"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg", "Adobe"],
  gist: "Checking every node's balance with a separate height call is O(n²). Return the height and the verdict from one postorder pass instead.",
  statement: `Check whether a binary tree is **height-balanced**. That means: pick any node, compare how tall its left and right sides are, and the gap is never more than 1.`,
  constraints: ["0 ≤ number of nodes ≤ 5000", "-10⁴ ≤ Node.val ≤ 10⁴"],
  examples: [
    { input: "root = [3, 9, 20, null, null, 15, 7]", output: "true" },
    { input: "root = [1, 2, 2, 3, 3, null, null, 4, 4]", output: "false", explain: "The root's left subtree has height 3, its right has height 1." },
  ],
  predict: [
    { input: "root = []", output: "true", why: "An empty tree is balanced." },
    { input: "root = [1, 2, 2, 3, null, null, 3, 4, null, null, 4]", output: "false", why: "The root looks balanced (3 vs 3), but each child has a height-2 subtree against an empty one." },
    { input: "root = [1, null, 2]", output: "true", why: "Heights 0 and 1 differ by exactly 1." },
  ],
  edgeCases: ["Empty tree", "Balanced at the root but not deeper down", "Difference of exactly 1 (still balanced)", "Long chain (unbalanced, and deep recursion)"],
  hints: [
    "The definition talks about heights. If you already have a height function, what is the obvious check — and how many times does it visit each node?",
    "A node's height is computed from its children's heights. Can the same call also report whether the subtree is balanced?",
    "Return the height, or −1 for \"unbalanced\". In the helper: if either child returns −1 or |left − right| > 1, return −1; else return 1 + max(left, right). Answer = helper(root) !== −1.",
  ],
  approaches: [
    {
      name: "Top-down: height at every node",
      idea: "For each node, compute both subtree heights from scratch, check the difference, and recurse into both children. Each height call re-walks its subtree, so nodes near the bottom are measured many times.",
      complexity: { time: "O(n²) worst, O(n log n) balanced", space: "O(h)", why: "A chain re-measures n, n−1, n−2, … nodes; a balanced tree measures each node once per ancestor (log n)." },
      code: `function isBalanced(root: TreeNode | null): boolean {
  const height = (n: TreeNode | null): number => (n ? 1 + Math.max(height(n.left), height(n.right)) : 0);
  if (!root) return true;
  if (Math.abs(height(root.left) - height(root.right)) > 1) return false;
  return isBalanced(root.left) && isBalanced(root.right);
}`,
    },
    {
      name: "Bottom-up: height or −1",
      idea: "A single postorder pass where each call returns its subtree's height, or −1 if anything inside it is unbalanced. The −1 propagates straight to the top, so the search stops as soon as one bad node is found.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node is visited once and does O(1) work after its children report." },
      code: `function isBalanced(root: TreeNode | null): boolean {
  const check = (node: TreeNode | null): number => {
    if (!node) return 0;
    const left = check(node.left);
    if (left === -1) return -1;
    const right = check(node.right);
    if (right === -1) return -1;
    if (Math.abs(left - right) > 1) return -1;
    return 1 + Math.max(left, right);
  };
  return check(root) !== -1;
}`,
    },
  ],
  complexityTalk: `The point of this problem is the O(n²) → O(n) step. The top-down version is "correct but repeats work": every ancestor re-measures the same subtree. Flipping to bottom-up lets each node compute its height **once** from its children's already-known heights.

Using −1 as a sentinel is a common way to return two pieces of information (height and a boolean) in one number. Returning a tuple \`[balanced, height]\` is equally fine and arguably clearer — say which you chose and why.`,
  interview: {
    script: `"The direct way calls a height function at every node and recurses, but that re-walks subtrees and is O(n²) on a skewed tree. Instead I do one postorder pass that returns each subtree's height, or −1 if it's already unbalanced. At a node I get the left result and bail with −1 if it failed, same for the right, then return −1 if the heights differ by more than one, else one plus the max. The tree is balanced if the root doesn't return −1. Each node is processed once: O(n) time, O(h) space."`,
    keywords: [
      { term: "Height-balanced", meaning: "At every node, subtree heights differ by ≤ 1." },
      { term: "Bottom-up / postorder", meaning: "Children's heights are known before the parent decides." },
      { term: "Sentinel −1", meaning: "Encodes \"unbalanced\" in the height return value." },
      { term: "Early exit", meaning: "Stop as soon as one subtree fails." },
    ],
    bonus: ["Name the O(n²) version and why it repeats work before giving O(n).", "Mention the tuple alternative to the sentinel.", "Note AVL trees maintain exactly this invariant."],
    mistakes: ["Only checking the root's subtrees", "Using `>= 1` instead of `> 1`", "Forgetting to propagate −1 from a child"],
    followUps: [
      { q: "Where does this invariant matter?", a: "AVL trees keep every node balanced via rotations, guaranteeing O(log n) height and therefore O(log n) search/insert." },
      { q: "Balance a BST?", a: "Inorder to a sorted array, then build recursively by picking the middle element as root. O(n)." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function isBalanced(root: TreeNode | null): boolean {

}`,
  tests: [
    { args: [[3, 9, 20, null, null, 15, 7]], expected: true },
    { args: [[1, 2, 2, 3, 3, null, null, 4, 4]], expected: false },
    { args: [[]], expected: true, label: "Empty tree" },
    { args: [[1, 2, 2, 3, null, null, 3, 4, null, null, 4]], expected: false, label: "Unbalanced below the root" },
    { args: [[1, null, 2]], expected: true, label: "Difference of exactly 1" },
    { args: [[1, null, 2, null, 3]], expected: false, label: "Right chain" },
  ],
};

export default note;
