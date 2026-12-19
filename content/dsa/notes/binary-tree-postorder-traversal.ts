import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "binary-tree-postorder-traversal",
  pattern: "DFS — left, right, node",
  topics: ["Tree", "Depth-First Search", "Stack", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Google", "Meta", "Bloomberg"],
  gist: "Children before the parent. Iteratively, the cheap trick is a reversed node-right-left preorder; the real test is a single stack that knows when a node's right side is finished.",
  statement: `Given the \`root\` of a binary tree, return the **postorder** traversal of its node values.

Postorder visits the whole left subtree, then the whole right subtree, then the node itself.`,
  constraints: ["0 ≤ number of nodes ≤ 100", "-100 ≤ Node.val ≤ 100"],
  examples: [
    { input: "root = [1, null, 2, 3]", output: "[3, 2, 1]" },
    { input: "root = [1, 2, 3, 4, 5, null, 8, null, null, 6, 7, 9]", output: "[4, 6, 7, 5, 2, 9, 8, 3, 1]" },
  ],
  predict: [
    { input: "root = [1, 2, 3]", output: "[2, 3, 1]", why: "Both children, then the root last." },
    { input: "root = []", output: "[]", why: "Empty tree." },
    { input: "root = [1]", output: "[1]", why: "A leaf is its own postorder." },
  ],
  edgeCases: ["Empty tree", "Single node", "Skewed tree in either direction"],
  hints: [
    "The root is always last. Which traversal puts the root first — and what happens if you reverse it?",
    "Preorder with the children swapped (node, right, left) reversed is (left, right, node). Can a stack produce node-right-left?",
    "For one stack and no reversal: slide left pushing nodes. Peek the top; if it has an unvisited right child, go there; otherwise pop and record it, and remember it as `last` so its parent knows the right side is done.",
  ],
  approaches: [
    {
      name: "Recursive DFS",
      idea: "Recurse left, recurse right, then record the node. Natural whenever a parent needs its children's results first.",
      complexity: { time: "O(n)", space: "O(h)", why: "One visit per node; one call frame per level." },
      code: `function postorderTraversal(root: TreeNode | null): number[] {
  const out: number[] = [];
  const dfs = (node: TreeNode | null): void => {
    if (!node) return;
    dfs(node.left);
    dfs(node.right);
    out.push(node.val);
  };
  dfs(root);
  return out;
}`,
    },
    {
      name: "Reverse of node-right-left",
      idea: "Run the iterative preorder but push left before right, which produces node-right-left. Reversing that list gives left-right-node. Short and correct, but it stores the whole output before it can emit anything.",
      complexity: { time: "O(n)", space: "O(n)", why: "Linear walk plus a reverse; the stack can grow to O(n) on wide trees." },
      code: `function postorderTraversal(root: TreeNode | null): number[] {
  const out: number[] = [];
  if (!root) return out;
  const stack: TreeNode[] = [root];
  while (stack.length) {
    const node = stack.pop()!;
    out.push(node.val);
    if (node.left) stack.push(node.left);
    if (node.right) stack.push(node.right);
  }
  return out.reverse();
}`,
    },
    {
      name: "One stack with a last-visited pointer",
      idea: "Slide left pushing nodes. Look at the top without popping: if it has a right child that isn't the node just recorded, go right and slide left again. Otherwise both subtrees are done, so pop it, record it and mark it as `last`.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node is pushed and popped once; the stack holds one root-to-node path." },
      code: `function postorderTraversal(root: TreeNode | null): number[] {
  const out: number[] = [];
  const stack: TreeNode[] = [];
  let cur = root;
  let last: TreeNode | null = null;
  while (cur || stack.length) {
    while (cur) {
      stack.push(cur);
      cur = cur.left;
    }
    const top = stack[stack.length - 1];
    if (top.right && top.right !== last) {
      cur = top.right;
    } else {
      stack.pop();
      out.push(top.val);
      last = top;
    }
  }
  return out;
}`,
    },
  ],
  complexityTalk: `All three are O(n) time. The difference is space and honesty: the reverse trick needs the whole output in memory before the first value is correct, so it can't stream (for example, freeing nodes bottom-up as you go). The one-stack version is O(h), emits values in true postorder, and is what an interviewer means by "do it iteratively properly".

Postorder matters because it is the shape of every **"return info up"** problem — height, balanced, diameter, max path sum all compute a node's answer after both children report.`,
  interview: {
    script: `"Postorder is left, right, node: a parent is handled after both children. Recursively that's trivial. Iteratively, a quick trick is to do preorder as node-right-left and reverse it, but that needs O(n) extra and can't stream. The proper version uses one stack and a last-visited pointer: I slide left pushing nodes, then peek. If the top has a right child I haven't just finished, I go right. Otherwise both sides are done, so I pop it, record it and set last to it. Each node is pushed and popped once: O(n) time, O(h) space."`,
    keywords: [
      { term: "Postorder", meaning: "L-R-N; children before parent." },
      { term: "Last-visited pointer", meaning: "Tells a node whether its right subtree just finished." },
      { term: "Reverse preorder trick", meaning: "Node-right-left reversed is left-right-node." },
      { term: "Bottom-up", meaning: "Postorder is how child results flow to the parent." },
    ],
    bonus: ["Name the reverse trick, then explain why it is weaker.", "Tie postorder to bottom-up problems (height, diameter).", "Mention deleting a tree safely needs postorder."],
    mistakes: ["Checking only `top.right` without `!== last` (infinite loop)", "Pushing right before left in the reverse trick", "Popping before checking the right child"],
    followUps: [
      { q: "Where is postorder used?", a: "Freeing or deleting a tree, evaluating an expression tree, computing sizes/heights — anything where a node needs its children's answers first." },
      { q: "Two-stack version?", a: "Stack 1 pops a node and pushes it onto stack 2, then pushes its left and right. Popping stack 2 gives postorder. Same as the reverse trick." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function postorderTraversal(root: TreeNode | null): number[] {

}`,
  tests: [
    { args: [[1, null, 2, 3]], expected: [3, 2, 1] },
    { args: [[1, 2, 3, 4, 5, null, 8, null, null, 6, 7, 9]], expected: [4, 6, 7, 5, 2, 9, 8, 3, 1] },
    { args: [[]], expected: [], label: "Empty tree" },
    { args: [[1]], expected: [1], label: "Single node" },
    { args: [[1, null, 2, null, 3]], expected: [3, 2, 1], label: "Right chain" },
  ],
};

export default note;
