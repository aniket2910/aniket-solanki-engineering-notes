import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "binary-tree-preorder-traversal",
  pattern: "DFS — node, left, right",
  topics: ["Tree", "Depth-First Search", "Stack", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Google", "Meta", "Bloomberg", "Adobe"],
  gist: "Visit the node before its children. The recursive version is three lines; the interview is about the iterative version with an explicit stack.",
  statement: `Given the \`root\` of a binary tree, return the **preorder** traversal of its node values.

Preorder visits a node first, then its whole left subtree, then its whole right subtree.`,
  constraints: ["0 ≤ number of nodes ≤ 100", "-100 ≤ Node.val ≤ 100"],
  examples: [
    { input: "root = [1, null, 2, 3]", output: "[1, 2, 3]", explain: "1 has no left child; its right child 2 has a left child 3." },
    { input: "root = [1, 2, 3, 4, 5, null, 8, null, null, 6, 7, 9]", output: "[1, 2, 4, 5, 6, 7, 3, 8, 9]" },
  ],
  predict: [
    { input: "root = []", output: "[]", why: "Empty tree: nothing to visit." },
    { input: "root = [1, 2, 3]", output: "[1, 2, 3]", why: "Root, then left, then right." },
    { input: "root = [1, 2, null, 3]", output: "[1, 2, 3]", why: "A left-leaning chain reads top to bottom." },
  ],
  edgeCases: ["Empty tree", "Single node", "Left-only or right-only chain (depth = n, recursion depth = n)"],
  hints: [
    "Write the order as a sentence: \"me, then everything on my left, then everything on my right\". That sentence is already a recursive function.",
    "To avoid recursion, keep your own stack of nodes still to visit. Which child must be pushed first so the left one comes out first?",
    "Push root. While the stack is not empty: pop a node, record it, push its right child, then its left child (stack is LIFO, so left is popped next).",
  ],
  approaches: [
    {
      name: "Recursive DFS",
      idea: "A helper visits a node: record its value, recurse left, recurse right. The call stack remembers where to come back to.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node is visited once; the call stack holds one frame per level, h = height (n for a chain, log n when balanced)." },
      code: `function preorderTraversal(root: TreeNode | null): number[] {
  const out: number[] = [];
  const dfs = (node: TreeNode | null): void => {
    if (!node) return;
    out.push(node.val);
    dfs(node.left);
    dfs(node.right);
  };
  dfs(root);
  return out;
}`,
    },
    {
      name: "Iterative with an explicit stack",
      idea: "Replace the call stack with an array. Pop a node, record it, then push right before left so left is processed first. Same order, no recursion-depth limit.",
      complexity: { time: "O(n)", space: "O(h)", why: "Every node is pushed and popped once; the stack holds at most about one pending right child per level." },
      code: `function preorderTraversal(root: TreeNode | null): number[] {
  const out: number[] = [];
  if (!root) return out;
  const stack: TreeNode[] = [root];
  while (stack.length) {
    const node = stack.pop()!;
    out.push(node.val);
    if (node.right) stack.push(node.right);
    if (node.left) stack.push(node.left);
  }
  return out;
}`,
    },
  ],
  complexityTalk: `Both versions are O(n) time — every node is touched once — and O(h) extra space, where h is the height. The interviewer is probing whether you know **h is not log n in general**: a skewed tree of 10⁵ nodes has h = 10⁵, which overflows the JS call stack in the recursive version. The explicit stack lives on the heap, so it survives.

The O(1)-space answer is **Morris traversal**: temporarily point each node's inorder predecessor back at it, so the tree itself remembers the way back. Mention it; rarely asked to code it.`,
  interview: {
    script: `"Preorder is node, left, right. Recursively that's three lines: record the value, recurse left, recurse right, O(n) time and O(h) stack. Since recursion can blow the stack on a skewed tree, I'll do it iteratively: push the root, and while the stack isn't empty, pop a node, record it, then push its right child before its left so the left comes out next. Every node is pushed and popped once, so O(n) time and O(h) space. For O(1) space there's Morris traversal, which threads the tree temporarily."`,
    keywords: [
      { term: "Preorder", meaning: "Node before its subtrees: N-L-R." },
      { term: "Explicit stack", meaning: "Your own array replaces the call stack; same order, no depth limit." },
      { term: "O(h) space", meaning: "Height, not n — but h = n for a skewed tree." },
      { term: "Morris traversal", meaning: "O(1)-space traversal using temporary threads to the predecessor." },
    ],
    bonus: ["Say why right is pushed before left (LIFO).", "Point out the recursion-depth risk on a skewed tree.", "Mention preorder is how a tree is serialised and copied: parents are created before children."],
    mistakes: ["Pushing left before right (gives node-right-left)", "Pushing null children and not checking on pop", "Calling h = log n without saying \"if balanced\""],
    followUps: [
      { q: "Where is preorder actually used?", a: "Serialising a tree (parent comes first, so it can be rebuilt top-down), copying a tree, and printing a directory listing." },
      { q: "O(1) extra space?", a: "Morris traversal: for each node with a left child, find its inorder predecessor and point its right at the node; record the node when you first arrive, and remove the thread on the second visit." },
      { q: "N-ary tree preorder?", a: "Same stack idea: pop, record, push children in reverse order." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function preorderTraversal(root: TreeNode | null): number[] {

}`,
  tests: [
    { args: [[1, null, 2, 3]], expected: [1, 2, 3] },
    { args: [[1, 2, 3, 4, 5, null, 8, null, null, 6, 7, 9]], expected: [1, 2, 4, 5, 6, 7, 3, 8, 9] },
    { args: [[]], expected: [], label: "Empty tree" },
    { args: [[1]], expected: [1], label: "Single node" },
    { args: [[1, 2, null, 3, null, 4]], expected: [1, 2, 3, 4], label: "Left chain" },
  ],
};

export default note;
