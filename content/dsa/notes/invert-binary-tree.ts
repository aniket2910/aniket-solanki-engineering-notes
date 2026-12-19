import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "invert-binary-tree",
  pattern: "Visit every node, swap children",
  topics: ["Tree", "Depth-First Search", "Breadth-First Search", "Binary Tree"],
  companies: ["Google", "Amazon", "Meta", "Microsoft", "Apple", "Bloomberg"],
  gist: "Swap the left and right child of every node. Any traversal works, as long as each node is swapped exactly once.",
  statement: `Turn a binary tree into its mirror image: at every node, the left and right sides trade places. Return the root.`,
  constraints: ["0 ≤ number of nodes ≤ 100", "-100 ≤ Node.val ≤ 100"],
  examples: [
    { input: "root = [4, 2, 7, 1, 3, 6, 9]", output: "[4, 7, 2, 9, 6, 3, 1]" },
    { input: "root = [2, 1, 3]", output: "[2, 3, 1]" },
  ],
  predict: [
    { input: "root = []", output: "[]", why: "Nothing to invert; return null." },
    { input: "root = [1, 2]", output: "[1, null, 2]", why: "The left child becomes the right child." },
    { input: "root = [1]", output: "[1]", why: "A leaf has nothing to swap." },
  ],
  edgeCases: ["Empty tree", "Single node", "Node with only one child (the null moves too)"],
  hints: [
    "What does inverting a tree do to the root's two children? And then to their children?",
    "If you swap a node's children, do you still need to invert the subtrees below them?",
    "For each node: swap `left` and `right`, then invert both children. Return the root. Recursion, stack or queue all work.",
  ],
  approaches: [
    {
      name: "BFS, swap level by level",
      idea: "Walk the tree with a queue; for each node, swap its children and enqueue them. Iterative, so no recursion-depth worry.",
      complexity: { time: "O(n)", space: "O(w)", why: "Each node swapped once; the queue holds up to one level." },
      code: `function invertTree(root: TreeNode | null): TreeNode | null {
  if (!root) return root;
  let level: TreeNode[] = [root];
  while (level.length) {
    const next: TreeNode[] = [];
    for (const node of level) {
      const tmp = node.left;
      node.left = node.right;
      node.right = tmp;
      if (node.left) next.push(node.left);
      if (node.right) next.push(node.right);
    }
    level = next;
  }
  return root;
}`,
    },
    {
      name: "Recursive swap",
      idea: "Invert both subtrees, then hang them on the opposite sides. Destructuring assignment does the swap in one line. The tree is changed in place and the same root is returned.",
      complexity: { time: "O(n)", space: "O(h)", why: "One swap per node; recursion depth h." },
      code: `function invertTree(root: TreeNode | null): TreeNode | null {
  if (!root) return null;
  [root.left, root.right] = [invertTree(root.right), invertTree(root.left)];
  return root;
}`,
    },
  ],
  complexityTalk: `O(n) time because every node must be swapped, and O(h) or O(w) space depending on DFS or BFS. There's nothing to optimise — the interviewer is checking that you can write clean recursion without overthinking, handle null, and avoid swapping a node twice (for example by swapping in both pre- and post-order positions).

Inorder is the one traversal that breaks a naive version: after swapping at the node, the old left subtree is now on the right, so "recurse right" re-inverts it.`,
  interview: {
    script: `"Inverting means every node's left and right children swap. Recursively: if the node is null I return null; otherwise I invert the right subtree and the left subtree and assign them to the opposite sides, then return the node. It changes the tree in place. Each node is swapped once, so O(n) time and O(h) stack. A BFS with a queue does the same swaps iteratively if depth is a concern."`,
    keywords: [
      { term: "Mirror", meaning: "Left and right swapped at every level." },
      { term: "In place", meaning: "Same nodes, rewired; the same root is returned." },
      { term: "Any traversal", meaning: "Pre-, post-order or BFS — just one swap per node." },
    ],
    bonus: ["Mention why inorder traversal would double-swap.", "Offer the BFS version for deep trees.", "Ask whether the input may be mutated; if not, build a mirrored copy."],
    mistakes: ["Assigning root.left = invert(root.right) then using the overwritten root.left", "Swapping in an inorder position", "Forgetting to return the root"],
    followUps: [
      { q: "Return a mirrored copy without changing the input?", a: "Build a new node: new TreeNode(root.val, mirror(root.right), mirror(root.left)). O(n) extra space." },
      { q: "Check if two trees are mirrors?", a: "The Symmetric Tree helper: compare a.left with b.right and a.right with b.left." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function invertTree(root: TreeNode | null): TreeNode | null {

}`,
  tests: [
    { args: [[4, 2, 7, 1, 3, 6, 9]], expected: [4, 7, 2, 9, 6, 3, 1] },
    { args: [[2, 1, 3]], expected: [2, 3, 1] },
    { args: [[]], expected: [], label: "Empty tree" },
    { args: [[1, 2]], expected: [1, null, 2], label: "One child moves sides" },
    { args: [[1]], expected: [1], label: "Single node" },
  ],
};

export default note;
