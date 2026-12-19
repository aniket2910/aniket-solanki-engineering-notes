import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "same-tree",
  pattern: "Two-pointer recursion on matching nodes",
  topics: ["Tree", "Depth-First Search", "Breadth-First Search", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Bloomberg", "Google", "Meta", "Apple"],
  gist: "Walk both trees in lockstep. Two trees are the same when both roots are null, or both exist with equal values and equal subtrees.",
  statement: `Are two binary trees identical? They must have the same shape, and the same value in every place.`,
  constraints: ["0 ≤ number of nodes in each tree ≤ 100", "-10⁴ ≤ Node.val ≤ 10⁴"],
  examples: [
    { input: "p = [1, 2, 3], q = [1, 2, 3]", output: "true" },
    { input: "p = [1, 2], q = [1, null, 2]", output: "false", explain: "Same values, different shape." },
  ],
  predict: [
    { input: "p = [], q = []", output: "true", why: "Two empty trees are identical." },
    { input: "p = [1, 2, 1], q = [1, 1, 2]", output: "false", why: "Same values, but the children are in a different order." },
    { input: "p = [1], q = []", output: "false", why: "One null, one not." },
  ],
  edgeCases: ["Both empty", "One empty", "Same values in a different shape", "Same shape with one different value"],
  hints: [
    "Two trees are the same if their roots match and... what about the rest?",
    "There are three cases at each pair of nodes: both null, exactly one null, both present. What does each return?",
    "`same(p, q)`: both null → true; one null → false; else `p.val === q.val && same(p.left, q.left) && same(p.right, q.right)`.",
  ],
  approaches: [
    {
      name: "Serialise both and compare strings",
      idea: "Write each tree as a preorder string with a marker for null (the marker is essential, or different shapes collide). Compare the strings. Simple, but builds two O(n) strings and can't stop at the first difference.",
      complexity: { time: "O(n + m)", space: "O(n + m)", why: "Full walk of both trees and two strings of that length." },
      code: `function isSameTree(p: TreeNode | null, q: TreeNode | null): boolean {
  const ser = (n: TreeNode | null): string => (n ? n.val + "," + ser(n.left) + "," + ser(n.right) : "#");
  return ser(p) === ser(q);
}`,
    },
    {
      name: "Lockstep recursion",
      idea: "Compare the two roots: if both are null, match; if one is null, no match; if the values differ, no match. Otherwise both left subtrees and both right subtrees must match. `&&` stops at the first difference.",
      complexity: { time: "O(min(n, m))", space: "O(min(h₁, h₂))", why: "Stops at the first mismatch, so it never visits more nodes than the smaller tree; one frame per level." },
      code: `function isSameTree(p: TreeNode | null, q: TreeNode | null): boolean {
  if (!p && !q) return true;
  if (!p || !q) return false;
  return p.val === q.val && isSameTree(p.left, q.left) && isSameTree(p.right, q.right);
}`,
    },
  ],
  complexityTalk: `Lockstep comparison is O(min(n, m)) — it stops at the first mismatch and can't go deeper than the shallower tree. Serialisation is always O(n + m) and allocates.

The serialisation idea isn't wasted though: it's the fast path for **Subtree of Another Tree**, where serialising both and doing a string search (with KMP) gives O(n + m) total. Note the null markers and a separator are what make that safe.`,
  interview: {
    script: `"I compare the two trees node by node in lockstep. If both nodes are null they match. If exactly one is null they don't. Otherwise their values must be equal, and recursively their left subtrees must be the same and their right subtrees must be the same. The && short-circuits at the first difference. That's O(min(n, m)) time and O(height) stack. An alternative is to serialise both with null markers and compare strings, which is O(n + m) but is the idea behind the fast Subtree of Another Tree solution."`,
    keywords: [
      { term: "Lockstep traversal", meaning: "Walk both trees together, one pair at a time." },
      { term: "Structural equality", meaning: "Same shape and same values." },
      { term: "Null markers", meaning: "Needed when serialising, or shapes collide." },
      { term: "Short-circuit", meaning: "Stop at the first mismatch." },
    ],
    bonus: ["Handle the null cases before reading .val.", "Mention serialisation and its null-marker requirement.", "Connect to Symmetric Tree (crossed children) and Subtree."],
    mistakes: ["Reading p.val before checking for null", "Serialising without null markers", "Comparing only inorder sequences (different trees can share one)"],
    followUps: [
      { q: "Are two trees the same up to swapping children (flip equivalent)?", a: "Values equal and either (same(l1, l2) && same(r1, r2)) or (same(l1, r2) && same(r1, l2))." },
      { q: "Iteratively?", a: "A queue or stack of [p, q] pairs with the same three checks, pushing [p.left, q.left] and [p.right, q.right]." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function isSameTree(p: TreeNode | null, q: TreeNode | null): boolean {

}`,
  tests: [
    { args: [[1, 2, 3], [1, 2, 3]], expected: true },
    { args: [[1, 2], [1, null, 2]], expected: false, label: "Different shape" },
    { args: [[1, 2, 1], [1, 1, 2]], expected: false, label: "Swapped children" },
    { args: [[], []], expected: true, label: "Both empty" },
    { args: [[1], []], expected: false, label: "One empty" },
  ],
};

export default note;
