import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "search-in-a-binary-search-tree",
  pattern: "Walk one path using the ordering",
  topics: ["Tree", "Binary Search Tree", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Google", "Apple", "Bloomberg"],
  gist: "Binary search on a tree: each comparison throws away a whole subtree, so the walk is one root-to-leaf path, O(h).",
  statement: `Look for \`val\` in a binary search tree. Return the node that holds it, along with everything below it, or \`null\` if it is not there.`,
  constraints: ["1 ≤ number of nodes ≤ 5000", "1 ≤ Node.val ≤ 10⁷", "root is a valid BST", "1 ≤ val ≤ 10⁷"],
  examples: [
    { input: "root = [4, 2, 7, 1, 3], val = 2", output: "[2, 1, 3]" },
    { input: "root = [4, 2, 7, 1, 3], val = 5", output: "[]", explain: "5 would be 7's left child, which doesn't exist." },
  ],
  predict: [
    { input: "root = [4, 2, 7, 1, 3], val = 4", output: "[4, 2, 7, 1, 3]", why: "The root matches: return the whole tree." },
    { input: "root = [4, 2, 7, 1, 3], val = 3", output: "[3]", why: "A leaf match returns just that leaf." },
    { input: "root = [1], val = 2", output: "[]", why: "Not found → null." },
  ],
  edgeCases: ["Match at the root", "Match at a leaf", "Value absent", "Skewed BST (h = n)"],
  hints: [
    "In a plain binary tree you'd have to search everywhere. What does the BST property let you skip?",
    "At a node with value x, if val < x, can the target be in the right subtree?",
    "Loop: while node and node.val !== val, move to `node.left` if val < node.val else `node.right`. Return node (null if you fell off).",
  ],
  approaches: [
    {
      name: "Search every node",
      idea: "Ignore the ordering and DFS the whole tree until the value is found. Correct, but O(n) — it wastes the one thing a BST gives you.",
      complexity: { time: "O(n)", space: "O(h)", why: "Might visit every node; recursion depth h." },
      code: `function searchBST(root: TreeNode | null, val: number): TreeNode | null {
  if (!root) return null;
  if (root.val === val) return root;
  return searchBST(root.left, val) ?? searchBST(root.right, val);
}`,
    },
    {
      name: "Iterative BST walk",
      idea: "Compare at each node and move left if the target is smaller, right if larger. Each step discards a whole subtree, so only one path is followed. A loop instead of recursion keeps space at O(1).",
      complexity: { time: "O(h)", space: "O(1)", why: "One step per level; h = log n balanced, n skewed. No stack." },
      code: `function searchBST(root: TreeNode | null, val: number): TreeNode | null {
  let node = root;
  while (node && node.val !== val) node = val < node.val ? node.left : node.right;
  return node;
}`,
    },
  ],
  complexityTalk: `O(h) time: O(log n) when the tree is balanced, O(n) when it degenerates into a chain (inserting sorted data into a plain BST does exactly this). That gap is why self-balancing trees (AVL, red-black) exist — they guarantee h = O(log n).

The iterative version is O(1) space; the recursive version is tail-recursive but JavaScript engines don't eliminate tail calls, so it still uses O(h) stack. Say the balanced/unbalanced distinction out loud whenever you quote O(log n) for a BST.`,
  interview: {
    script: `"Because it's a BST, every comparison tells me which side the value must be on. Starting at the root, if the value matches I return the node; if it's smaller I go left, otherwise right. If I fall off the tree it isn't there and I return null. That's one root-to-leaf path, O(h) time — log n if balanced, n in the worst case — and O(1) space with a loop."`,
    keywords: [
      { term: "BST property", meaning: "Left subtree < node < right subtree." },
      { term: "O(h)", meaning: "log n balanced, n skewed." },
      { term: "Pruning", meaning: "Each comparison discards a whole subtree." },
      { term: "Self-balancing tree", meaning: "AVL / red-black keep h = O(log n)." },
    ],
    bonus: ["Quote O(h) and qualify it.", "Use the loop for O(1) space.", "Mention that JS has no tail-call elimination in practice."],
    mistakes: ["Searching both sides (O(n))", "Claiming O(log n) without the balanced caveat", "Returning the value instead of the node"],
    followUps: [
      { q: "Find the closest value to a target?", a: "Same walk, tracking the node with the smallest |node.val − target| along the path. O(h)." },
      { q: "Floor / ceiling of a value?", a: "Walk down; when going right from a node, it's a floor candidate; when going left, a ceiling candidate." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function searchBST(root: TreeNode | null, val: number): TreeNode | null {

}`,
  tests: [
    { args: [[4, 2, 7, 1, 3], 2], expected: [2, 1, 3] },
    { args: [[4, 2, 7, 1, 3], 5], expected: [], label: "Not found" },
    { args: [[4, 2, 7, 1, 3], 4], expected: [4, 2, 7, 1, 3], label: "Match at the root" },
    { args: [[4, 2, 7, 1, 3], 3], expected: [3], label: "Match at a leaf" },
    { args: [[1, null, 2, null, 3, null, 4], 3], expected: [3, null, 4], label: "Skewed tree" },
  ],
};

export default note;
