import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "lowest-common-ancestor-of-a-binary-tree",
  pattern: "Return info up (found p / found q)",
  topics: ["Tree", "Depth-First Search", "Binary Tree"],
  companies: ["Meta", "Amazon", "Microsoft", "Google", "LinkedIn", "Apple", "Bloomberg", "Atlassian"],
  gist: "Each call returns p, q, or the LCA if found in its subtree. The first node that gets a non-null answer from both sides is the LCA.",
  statement: `\`p\` and \`q\` are two nodes of a binary tree with no repeated values. Find the **deepest** node that has both of them in its subtree. A node belongs to its own subtree, so the answer can be \`p\` or \`q\` itself.`,
  constraints: ["2 ≤ number of nodes ≤ 10⁵", "-10⁹ ≤ Node.val ≤ 10⁹", "All values unique", "p ≠ q, both in the tree"],
  examples: [
    { input: "root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], p = 5, q = 1", output: "3" },
    { input: "root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], p = 5, q = 4", output: "5", explain: "5 is an ancestor of 4, and a node is its own descendant." },
  ],
  predict: [
    { input: "root = [1, 2], p = 1, q = 2", output: "1", why: "p is q's parent." },
    { input: "root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], p = 7, q = 4", output: "2", why: "Siblings: their parent." },
    { input: "root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], p = 6, q = 8", output: "3", why: "On opposite sides of the root." },
  ],
  edgeCases: ["One node is an ancestor of the other", "p and q are siblings", "p and q on opposite sides of the root", "Deep tree (10⁵ nodes, recursion depth)"],
  hints: [
    "If p is in the left subtree and q in the right subtree of some node, what is that node?",
    "Let a function report what it found in a subtree: nothing, p, q, or the answer. What should a node return when the left side reports something and the right side reports something?",
    "`lca(node)`: null, p or q → return node. Get `left = lca(node.left)`, `right = lca(node.right)`. Both non-null → node is the LCA; else return whichever is non-null.",
  ],
  approaches: [
    {
      name: "Root-to-node paths",
      idea: "Find the path from the root to p and the path from the root to q (DFS with backtracking). Walk both paths together from the root; the last node they share is the LCA. Easy to reason about, but two searches and two path arrays.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each path search is O(n); each path holds at most h nodes." },
      code: `function lowestCommonAncestor(root: TreeNode | null, p: TreeNode | null, q: TreeNode | null): TreeNode | null {
  const path = (node: TreeNode | null, target: TreeNode | null, acc: TreeNode[]): boolean => {
    if (!node) return false;
    acc.push(node);
    if (node === target || path(node.left, target, acc) || path(node.right, target, acc)) return true;
    acc.pop();
    return false;
  };
  const a: TreeNode[] = [];
  const b: TreeNode[] = [];
  path(root, p, a);
  path(root, q, b);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i ? a[i - 1] : null;
}`,
    },
    {
      name: "One postorder pass",
      idea: "Return the node itself if it is null, p or q. Otherwise ask both children. If both sides return something, p and q are split across this node, so it's the LCA. If only one side returns something, pass that up (it's either p, q, or an LCA found lower down).",
      complexity: { time: "O(n)", space: "O(h)", why: "Every node visited at most once; recursion depth h." },
      code: `function lowestCommonAncestor(root: TreeNode | null, p: TreeNode | null, q: TreeNode | null): TreeNode | null {
  if (!root || root === p || root === q) return root;
  const left = lowestCommonAncestor(root.left, p, q);
  const right = lowestCommonAncestor(root.right, p, q);
  if (left && right) return root;
  return left ?? right;
}`,
    },
  ],
  complexityTalk: `Both are O(n): with no ordering in the tree, either node could be anywhere, so worst case every node is checked. The single-pass version is preferred for clarity and one walk instead of two.

Why returning p early is safe: if p is found and q is below p, the LCA **is** p, and nothing above can contradict it. If q is elsewhere, the other branch will report it and the split node becomes the answer. That reasoning relies on **both nodes existing** — ask about it, and if not guaranteed, count matches and verify.`,
  interview: {
    script: `"I do one postorder pass where each call returns what it found in its subtree. If the node is null, p or q, I return it immediately. Otherwise I recurse left and right. If both sides return non-null, p and q are on different sides, so this node is the lowest common ancestor. If only one side returns something, I pass it up — it's either p, q, or an LCA already found. Returning p early is fine because if q is under p, then p is the answer. O(n) time, O(h) stack. This assumes both nodes exist; if not, I'd count how many targets were actually found."`,
    keywords: [
      { term: "Lowest common ancestor", meaning: "Deepest node with both targets in its subtree (inclusive)." },
      { term: "Split point", meaning: "Node where p and q fall on different sides." },
      { term: "Bubble up", meaning: "Pass the non-null result to the parent." },
      { term: "Existence assumption", meaning: "Early return of p is only safe when both nodes exist." },
    ],
    bonus: ["Explain why the early return is correct.", "Ask whether both nodes are guaranteed to exist.", "Contrast with the BST version, which uses values to go one way."],
    mistakes: ["Comparing values instead of node references when duplicates are possible", "Continuing to search below p unnecessarily (still correct, just more work)", "Returning root when only one side is non-null"],
    followUps: [
      { q: "What if p or q may not be in the tree?", a: "Do the full traversal without early return and count how many of p, q were seen; only return the LCA if the count is 2." },
      { q: "Nodes have parent pointers?", a: "It becomes Intersection of Two Linked Lists: walk up from p and q, switching to the other start when one hits null." },
      { q: "Many LCA queries?", a: "Binary lifting: precompute 2^k ancestors and depths in O(n log n); each query is O(log n)." },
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
    { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 1], expected: 3 },
    { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 4], expected: 5, label: "Ancestor of itself" },
    { args: [[1, 2], 1, 2], expected: 1, label: "Parent and child" },
    { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 7, 4], expected: 2, label: "Siblings" },
    { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 6, 8], expected: 3, label: "Opposite sides" },
  ],
};

export default note;
