import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "kth-smallest-element-in-a-bst",
  pattern: "Inorder traversal, stop at the kth",
  topics: ["Tree", "Depth-First Search", "Binary Search Tree", "Binary Tree"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Uber", "Bloomberg", "Oracle"],
  gist: "Inorder visits a BST in sorted order, so the kth node popped is the answer. Stop there: O(h + k), not O(n).",
  statement: `Line up all values of a binary search tree from small to large. Return the one in place **\`k\`**, counting from 1.`,
  constraints: ["1 ≤ k ≤ n ≤ 10⁴", "0 ≤ Node.val ≤ 10⁴"],
  examples: [
    { input: "root = [3, 1, 4, null, 2], k = 1", output: "1" },
    { input: "root = [5, 3, 6, 2, 4, null, null, 1], k = 3", output: "3" },
  ],
  predict: [
    { input: "root = [1], k = 1", output: "1", why: "One node." },
    { input: "root = [5, 3, 6, 2, 4, null, null, 1], k = 6", output: "6", why: "k = n is the maximum, the last inorder node." },
    { input: "root = [2, 1, 3], k = 2", output: "2", why: "The root is the middle of the sorted order." },
  ],
  edgeCases: ["k = 1 (leftmost node)", "k = n (rightmost node)", "Skewed tree", "1-indexed k (off by one)"],
  hints: [
    "Which traversal order lists a BST's values from smallest to largest?",
    "Do you need the whole sorted list to find the kth item?",
    "Iterative inorder: slide left pushing nodes, pop, decrement k; when k hits 0 return the popped value. Otherwise go to its right child.",
  ],
  approaches: [
    {
      name: "Full inorder into an array",
      idea: "Collect all values inorder (which is sorted) and return the (k − 1)th. Simple, but always visits all n nodes and stores them.",
      complexity: { time: "O(n)", space: "O(n)", why: "Full traversal and an array of n values." },
      code: `function kthSmallest(root: TreeNode | null, k: number): number {
  const vals: number[] = [];
  const dfs = (n: TreeNode | null): void => {
    if (!n) return;
    dfs(n.left);
    vals.push(n.val);
    dfs(n.right);
  };
  dfs(root);
  return vals[k - 1];
}`,
    },
    {
      name: "Iterative inorder with early stop",
      idea: "Run the slide-left / pop / step-right loop and count pops. The kth pop is the kth smallest; return immediately without touching the rest of the tree.",
      complexity: { time: "O(h + k)", space: "O(h)", why: "Reaching the minimum costs h steps, then k pops; the stack holds one path." },
      code: `function kthSmallest(root: TreeNode | null, k: number): number {
  const stack: TreeNode[] = [];
  let cur = root;
  while (cur || stack.length) {
    while (cur) {
      stack.push(cur);
      cur = cur.left;
    }
    const node = stack.pop()!;
    if (--k === 0) return node.val;
    cur = node.right;
  }
  return -1;
}`,
    },
  ],
  complexityTalk: `O(h + k): h to slide down to the smallest value, then k pops. For small k on a balanced tree that's far less than n. The full-array version is O(n) every time.

The follow-up is the real interview: **"the tree is modified often and kth smallest is asked often"**. Then store each node's subtree size (an order-statistic tree). At a node with left size L: if k ≤ L go left; if k = L + 1 it's this node; else go right with k − L − 1. That's O(h) per query, and sizes are updated on the insert/delete path in O(h).`,
  interview: {
    script: `"Inorder traversal of a BST visits values in sorted order, so the kth node I visit is the answer. I do it iteratively: slide left pushing nodes, pop one, decrement k, and if k hits zero return it; otherwise move to its right child. I stop as soon as I find it, so it's O(h + k) time and O(h) space instead of O(n). If the tree changes often and this is queried often, I'd store subtree sizes in each node and walk down choosing left, here or right by comparing k with the left size: O(h) per query."`,
    keywords: [
      { term: "Inorder = sorted", meaning: "BST inorder visits values ascending." },
      { term: "Early termination", meaning: "Stop at the kth pop: O(h + k)." },
      { term: "Order-statistic tree", meaning: "Subtree sizes in each node enable O(h) rank queries." },
    ],
    bonus: ["Quote O(h + k), not O(n).", "Raise the frequent-updates follow-up yourself.", "Mention kth largest = reverse inorder (right, node, left)."],
    mistakes: ["Treating k as 0-indexed", "Collecting everything when early exit is easy", "A recursive version that keeps going after finding the answer"],
    followUps: [
      { q: "Frequent inserts/deletes and kth queries?", a: "Augment each node with its subtree size. Navigate by comparing k to the left subtree's size; update sizes along the insert/delete path. O(h) each." },
      { q: "Kth largest?", a: "Reverse inorder (right, node, left) and stop at the kth pop." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function kthSmallest(root: TreeNode | null, k: number): number {

}`,
  tests: [
    { args: [[3, 1, 4, null, 2], 1], expected: 1 },
    { args: [[5, 3, 6, 2, 4, null, null, 1], 3], expected: 3 },
    { args: [[1], 1], expected: 1, label: "Single node" },
    { args: [[5, 3, 6, 2, 4, null, null, 1], 6], expected: 6, label: "k = n" },
    { args: [[2, 1, 3], 2], expected: 2, label: "Root is the answer" },
  ],
};

export default note;
