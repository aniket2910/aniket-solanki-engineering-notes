import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "lowest-common-ancestor-of-a-binary-search-tree",
  pattern: "Walk down until p and q split",
  topics: ["Tree", "Depth-First Search", "Binary Search Tree", "Binary Tree"],
  companies: ["Amazon", "Meta", "Microsoft", "LinkedIn", "Google", "Apple", "Bloomberg"],
  gist: "Values tell you where p and q are. While both are smaller go left, while both are larger go right; the first node that isn't on one side of both is the LCA.",
  statement: `\`p\` and \`q\` are two nodes of a binary search tree with no repeated values. Find the **deepest** node that has both of them in its subtree. A node belongs to its own subtree, so the answer can be \`p\` or \`q\` itself.`,
  constraints: ["2 ≤ number of nodes ≤ 10⁵", "-10⁹ ≤ Node.val ≤ 10⁹", "All values unique", "p ≠ q, both in the BST"],
  examples: [
    { input: "root = [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p = 2, q = 8", output: "6" },
    { input: "root = [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p = 2, q = 4", output: "2", explain: "2 is an ancestor of 4." },
  ],
  predict: [
    { input: "root = [2, 1], p = 2, q = 1", output: "2", why: "p is q's parent." },
    { input: "root = [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p = 3, q = 5", output: "4", why: "Both less than 6 → left; both greater than 2 → right; 4 splits them." },
    { input: "root = [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p = 0, q = 5", output: "2", why: "0 < 2 < 5: 2 is the split point." },
  ],
  edgeCases: ["One node is the ancestor of the other (node equals p or q)", "p and q on opposite sides of the root", "Skewed BST (h = n)"],
  hints: [
    "The general binary-tree LCA searches both sides. What does the BST ordering tell you about where p and q are?",
    "If both values are less than the current node, where must the LCA be? If they are on different sides — or one equals the node — what is it?",
    "Loop: if both < node.val go left; if both > node.val go right; otherwise return node.",
  ],
  approaches: [
    {
      name: "General binary-tree LCA",
      idea: "Ignore the ordering: postorder search returning p/q/LCA from each subtree, with the split node as the answer. Correct, but O(n) — it can visit the whole tree.",
      complexity: { time: "O(n)", space: "O(h)", why: "May visit every node; recursion depth h." },
      code: `function lowestCommonAncestor(root: TreeNode | null, p: TreeNode | null, q: TreeNode | null): TreeNode | null {
  if (!root || root === p || root === q) return root;
  const left = lowestCommonAncestor(root.left, p, q);
  const right = lowestCommonAncestor(root.right, p, q);
  return left && right ? root : left ?? right;
}`,
    },
    {
      name: "Walk down by value",
      idea: "Start at the root. If both p and q are smaller, the LCA is in the left subtree; if both are larger, it's in the right subtree. Otherwise they split here (or one of them is this node), so this node is the LCA. One path, no recursion.",
      complexity: { time: "O(h)", space: "O(1)", why: "One step per level along a single path; two pointers of state." },
      code: `function lowestCommonAncestor(root: TreeNode | null, p: TreeNode | null, q: TreeNode | null): TreeNode | null {
  let node = root;
  const a = p!.val;
  const b = q!.val;
  while (node) {
    if (a < node.val && b < node.val) node = node.left;
    else if (a > node.val && b > node.val) node = node.right;
    else return node;
  }
  return null;
}`,
    },
  ],
  complexityTalk: `O(h) time and O(1) space vs O(n) for the general version — the BST ordering removes the need to search both sides. h is log n when balanced and n when skewed.

What the interviewer is checking: do you **use the BST property** instead of reaching for the general algorithm, and can you state the split rule precisely — "first node where p and q are not both on the same side", which covers the case where the node equals p or q.`,
  interview: {
    script: `"In a BST the values tell me which side p and q are on. Starting from the root, if both are smaller than the node I go left; if both are larger I go right. The first node where that isn't true — they fall on different sides, or one of them is this node — is the lowest common ancestor, because going any lower would lose one of them. That's a single path: O(h) time, O(1) space with a loop. For a general binary tree I'd need the O(n) postorder version."`,
    keywords: [
      { term: "Split point", meaning: "First node where p and q aren't on the same side." },
      { term: "BST pruning", meaning: "Only one subtree can contain the LCA." },
      { term: "O(h), O(1)", meaning: "One path, iterative." },
    ],
    bonus: ["Contrast with the general binary-tree LCA.", "Explain why the split node is the lowest one.", "Use the iterative form for O(1) space."],
    mistakes: ["Using the general O(n) algorithm and not mentioning the BST shortcut", "Using <= / >= so a node equal to p is skipped", "Comparing node references instead of values for direction"],
    followUps: [
      { q: "What if p or q might not exist?", a: "Find the split node, then confirm both values with two O(h) searches from it." },
      { q: "Distance between two nodes in a BST?", a: "Find the LCA, then depth(p) + depth(q) measured from the LCA, each by an O(h) walk." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function lowestCommonAncestor(root: TreeNode | null, p: TreeNode | null, q: TreeNode | null): TreeNode | null {

}`,
  tests: [
    { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 8], expected: 6 },
    { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 4], expected: 2, label: "Ancestor of itself" },
    { args: [[2, 1], 2, 1], expected: 2, label: "Parent and child" },
    { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 3, 5], expected: 4 },
    { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 0, 5], expected: 2 },
  ],
};

export default note;
