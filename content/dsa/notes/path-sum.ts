import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "path-sum",
  pattern: "Pass info down (remaining target)",
  topics: ["Tree", "Depth-First Search", "Breadth-First Search", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Meta", "Google", "Bloomberg", "Adobe"],
  gist: "Carry the remaining sum down the tree and check it only at leaves. The trap is treating a node with one child as the end of a path.",
  statement: `Is there a way from the root **down to a leaf** (a node without children) whose values add up to exactly \`targetSum\`? Return \`true\` or \`false\`.`,
  constraints: ["0 ≤ number of nodes ≤ 5000", "-1000 ≤ Node.val ≤ 1000", "-1000 ≤ targetSum ≤ 1000"],
  examples: [
    { input: "root = [5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1], targetSum = 22", output: "true", explain: "5 → 4 → 11 → 2 adds to 22." },
    { input: "root = [1, 2, 3], targetSum = 5", output: "false", explain: "The paths sum to 3 and 4." },
  ],
  predict: [
    { input: "root = [], targetSum = 0", output: "false", why: "An empty tree has no root-to-leaf path, not even an empty one." },
    { input: "root = [1, 2], targetSum = 1", output: "false", why: "1 is not a leaf (it has a left child), so the path 1 alone doesn't count." },
    { input: "root = [-2, null, -3], targetSum = -5", output: "true", why: "Negative values work the same way; you can't prune when the sum overshoots." },
  ],
  edgeCases: ["Empty tree → false, even for target 0", "Node with exactly one child is not a leaf", "Negative values (no early pruning)", "Single node equal to target → true"],
  hints: [
    "As you step from a node to its child, how does the target you still need to reach change?",
    "Only a leaf can finish a path. What should happen at a node that has one child?",
    "`hasPathSum(node, t)`: null → false; leaf → `node.val === t`; otherwise recurse into both children with `t - node.val` and OR the results.",
  ],
  approaches: [
    {
      name: "Collect every root-to-leaf sum",
      idea: "DFS to every leaf carrying the running sum, push each leaf's total into a list, then check whether the target is in the list. Correct, but stores n/2 sums and can't stop early.",
      complexity: { time: "O(n)", space: "O(n)", why: "Visits every node; stores up to one sum per leaf (about n/2)." },
      code: `function hasPathSum(root: TreeNode | null, targetSum: number): boolean {
  const sums: number[] = [];
  const dfs = (node: TreeNode | null, sum: number): void => {
    if (!node) return;
    sum += node.val;
    if (!node.left && !node.right) sums.push(sum);
    dfs(node.left, sum);
    dfs(node.right, sum);
  };
  dfs(root, 0);
  return sums.includes(targetSum);
}`,
    },
    {
      name: "DFS with the remaining target",
      idea: "Subtract each node's value from the target on the way down. At a leaf, the path works if what remains equals the leaf's value. The `||` short-circuits, so the search stops at the first valid path.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node at most once; only the current path is on the stack." },
      code: `function hasPathSum(root: TreeNode | null, targetSum: number): boolean {
  if (!root) return false;
  if (!root.left && !root.right) return root.val === targetSum;
  const rest = targetSum - root.val;
  return hasPathSum(root.left, rest) || hasPathSum(root.right, rest);
}`,
    },
  ],
  complexityTalk: `Worst case O(n) — if no path matches, every node must be checked. Space is O(h) for the recursion. Values can be negative, so you **cannot prune** a branch just because the running sum passed the target; that's the assumption interviewers watch for.

The design point: information flows **down** here (the remaining target is a parameter), while in Max Depth it flows **up** (the return value). Recognising which direction a problem needs is the whole skill in tree recursion.`,
  interview: {
    script: `"I'll carry the remaining target down the tree. At each node I subtract its value. A path must end at a leaf, so a node with one child doesn't count — if I hit null I return false, and at a leaf I return whether its value equals what's left. Otherwise I recurse into both children and OR the results, which stops at the first match. Values can be negative, so I can't prune early. O(n) time worst case, O(h) stack."`,
    keywords: [
      { term: "Root-to-leaf path", meaning: "Must end at a node with no children." },
      { term: "Pass info down", meaning: "Remaining target as a parameter, not a return value." },
      { term: "Short-circuit OR", meaning: "Stop the search at the first valid path." },
      { term: "No pruning with negatives", meaning: "Overshooting the target proves nothing." },
    ],
    bonus: ["Call out the one-child trap explicitly.", "Say why negative values prevent pruning.", "Offer the iterative stack of [node, remaining] pairs."],
    mistakes: ["Returning true at a null child when the remaining is 0 (counts non-leaf paths)", "Returning true for an empty tree with target 0", "Pruning on sum > target"],
    followUps: [
      { q: "Path Sum II — return all such paths?", a: "Backtracking: push the node onto a path array, recurse, and pop after. Copy the path when a leaf matches." },
      { q: "Path Sum III — any downward path, not just root-to-leaf?", a: "Prefix sums on the current path: count how many earlier prefixes equal current − target, using a hash map you add to on entry and remove from on exit. O(n)." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function hasPathSum(root: TreeNode | null, targetSum: number): boolean {

}`,
  tests: [
    { args: [[5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1], 22], expected: true },
    { args: [[1, 2, 3], 5], expected: false },
    { args: [[], 0], expected: false, label: "Empty tree, target 0" },
    { args: [[1, 2], 1], expected: false, label: "One-child node is not a leaf" },
    { args: [[-2, null, -3], -5], expected: true, label: "Negative values" },
    { args: [[7], 7], expected: true, label: "Single node" },
  ],
};

export default note;
