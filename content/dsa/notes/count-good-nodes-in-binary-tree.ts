import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "count-good-nodes-in-binary-tree",
  pattern: "Pass info down (max on the path)",
  topics: ["Tree", "Depth-First Search", "Breadth-First Search", "Binary Tree"],
  companies: ["Microsoft", "Amazon", "Meta", "Google", "Bloomberg"],
  gist: "A node is good if nothing above it on its path is bigger. Carry the path maximum down as a parameter; no need to store the path.",
  statement: `Walk from the root down to some node. Call that node **good** when nothing you passed on the way was bigger than it. The root is always good.

Count the good nodes in the tree.`,
  constraints: ["1 ≤ number of nodes ≤ 10⁵", "-10⁴ ≤ Node.val ≤ 10⁴"],
  examples: [
    { input: "root = [3, 1, 4, 3, null, 1, 5]", output: "4", explain: "Good: the root 3, 4, 5, and the 3 under 1 (path 3 → 1 → 3)." },
    { input: "root = [3, 3, null, 4, 2]", output: "3", explain: "2 is not good because 3 is above it." },
  ],
  predict: [
    { input: "root = [1]", output: "1", why: "The root is always good." },
    { input: "root = [2, 2, 2]", output: "3", why: "Equal values count: nothing is greater." },
    { input: "root = [5, 4, 6, 3, null, null, 7]", output: "3", why: "5, 6, 7 are good; 4 and 3 sit under 5." },
  ],
  edgeCases: ["Single node (root is always good)", "Equal values (≥ counts as good)", "Strictly decreasing path (only the root is good)", "Negative values (start the max at −∞ or at root.val)"],
  hints: [
    "To decide whether a node is good, what is the one fact about its ancestors you need?",
    "That fact changes as you go down. Can each call receive it from its parent instead of looking back up?",
    "`dfs(node, maxSoFar)`: good if `node.val >= maxSoFar`; recurse into children with `max(maxSoFar, node.val)`; return 1/0 plus both children's counts.",
  ],
  approaches: [
    {
      name: "Store the whole path",
      idea: "DFS with an explicit path array; at each node compare against every ancestor on the path. Correct, but rescans the path at every node.",
      complexity: { time: "O(n · h)", space: "O(h)", why: "Each node scans up to h ancestors; the path array holds one root-to-node path." },
      code: `function goodNodes(root: TreeNode | null): number {
  const path: number[] = [];
  const dfs = (node: TreeNode | null): number => {
    if (!node) return 0;
    const good = path.every((v) => v <= node.val) ? 1 : 0;
    path.push(node.val);
    const total = good + dfs(node.left) + dfs(node.right);
    path.pop();
    return total;
  };
  return dfs(root);
}`,
    },
    {
      name: "DFS carrying the path maximum",
      idea: "Only the largest ancestor matters, so pass it down. A node is good when its value is at least that maximum; its children receive the updated maximum. Each call returns the count in its subtree.",
      complexity: { time: "O(n)", space: "O(h)", why: "One visit per node with O(1) work; recursion depth h." },
      code: `function goodNodes(root: TreeNode | null): number {
  const dfs = (node: TreeNode | null, maxSoFar: number): number => {
    if (!node) return 0;
    const good = node.val >= maxSoFar ? 1 : 0;
    const next = Math.max(maxSoFar, node.val);
    return good + dfs(node.left, next) + dfs(node.right, next);
  };
  return dfs(root, -Infinity);
}`,
    },
  ],
  complexityTalk: `The step from O(n·h) to O(n) is noticing that "no ancestor is greater" only depends on the **maximum** ancestor, which is one number you can pass down. On a skewed tree h = n, so the path-scan version is O(n²) at 10⁵ nodes — too slow.

This is the "pass info down" direction: state flows from parent to child as a parameter, while the count flows back up as the return value. Many tree problems use both directions at once, exactly like this.`,
  interview: {
    script: `"A node is good if no ancestor is greater, which only depends on the maximum value on the path above it. So I DFS and pass that maximum down: at each node, it's good if its value is at least the max, and its children get max of the max and this value. Each call returns the count of good nodes in its subtree. Start with negative infinity so the root counts. O(n) time, O(h) stack; for a 10⁵-node chain I'd use an explicit stack of [node, max] pairs."`,
    keywords: [
      { term: "Pass info down", meaning: "Ancestor state as a parameter." },
      { term: "Path maximum", meaning: "The one ancestor fact that matters." },
      { term: "Return count up", meaning: "Subtree totals combine at the parent." },
      { term: ">= not >", meaning: "Equal values are good." },
    ],
    bonus: ["Explain why one number replaces the whole path.", "Mention the explicit-stack version for deep trees.", "Point out the inclusive comparison."],
    mistakes: ["Using > instead of >= (equal values are good)", "Starting max at 0 (breaks with negative values)", "Updating a shared global max instead of a per-path value"],
    followUps: [
      { q: "Iteratively?", a: "Stack of [node, maxSoFar]; pop, count if good, push children with the updated max. Same O(n)." },
      { q: "Count nodes greater than all descendants instead?", a: "Flip the direction: return the subtree maximum up (postorder) and compare the node with its children's maxima." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function goodNodes(root: TreeNode | null): number {

}`,
  tests: [
    { args: [[3, 1, 4, 3, null, 1, 5]], expected: 4 },
    { args: [[3, 3, null, 4, 2]], expected: 3 },
    { args: [[1]], expected: 1, label: "Single node" },
    { args: [[2, 2, 2]], expected: 3, label: "Equal values count" },
    { args: [[-1, -2, -3]], expected: 1, label: "Negative values" },
  ],
};

export default note;
