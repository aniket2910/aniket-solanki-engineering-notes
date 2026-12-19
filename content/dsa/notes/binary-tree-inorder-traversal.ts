import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "binary-tree-inorder-traversal",
  pattern: "DFS — left, node, right",
  topics: ["Tree", "Depth-First Search", "Stack", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Google", "Meta", "Bloomberg", "Apple", "Uber"],
  gist: "Visit the left subtree, then the node, then the right subtree. The iterative version — slide left, pop, step right — is the one to own, because every BST problem reuses it.",
  statement: `Given the \`root\` of a binary tree, return the **inorder** traversal of its node values.

Inorder visits the whole left subtree, then the node, then the whole right subtree. On a binary search tree this gives the values in sorted order.`,
  constraints: ["0 ≤ number of nodes ≤ 100", "-100 ≤ Node.val ≤ 100"],
  examples: [
    { input: "root = [1, null, 2, 3]", output: "[1, 3, 2]", explain: "1 has no left, so it comes first; then 2's left subtree (3), then 2." },
    { input: "root = [1, 2, 3, 4, 5, null, 8, null, null, 6, 7, 9]", output: "[4, 2, 6, 5, 7, 1, 3, 9, 8]" },
  ],
  predict: [
    { input: "root = [2, 1, 3]", output: "[1, 2, 3]", why: "A BST read inorder comes out sorted." },
    { input: "root = []", output: "[]", why: "Nothing to visit." },
    { input: "root = [1, 2, null, 3]", output: "[3, 2, 1]", why: "A left chain is read bottom to top." },
  ],
  edgeCases: ["Empty tree", "Single node", "Left-only chain (output is reversed depth order)", "Right-only chain (output is depth order)"],
  hints: [
    "Before a node can be recorded, everything to its left must be done. How far left do you go before recording anything?",
    "With an explicit stack: keep pushing nodes as you walk left. The node on top is the next one to record. What happens after you record it?",
    "Loop: while cur, push cur and go left. Then pop, record it, and set cur = popped.right. Stop when cur is null and the stack is empty.",
  ],
  approaches: [
    {
      name: "Recursive DFS",
      idea: "Recurse left, record the node, recurse right. The call stack does the bookkeeping.",
      complexity: { time: "O(n)", space: "O(h)", why: "One visit per node; one stack frame per level of height h." },
      code: `function inorderTraversal(root: TreeNode | null): number[] {
  const out: number[] = [];
  const dfs = (node: TreeNode | null): void => {
    if (!node) return;
    dfs(node.left);
    out.push(node.val);
    dfs(node.right);
  };
  dfs(root);
  return out;
}`,
    },
    {
      name: "Iterative — slide left, pop, step right",
      idea: "Walk left pushing every node, because each one must wait for its left subtree. When you can't go left, the top of the stack is the next node in order: pop and record it, then repeat the process on its right subtree.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node is pushed once and popped once; the stack holds one path from the root, at most h nodes." },
      code: `function inorderTraversal(root: TreeNode | null): number[] {
  const out: number[] = [];
  const stack: TreeNode[] = [];
  let cur = root;
  while (cur || stack.length) {
    while (cur) {
      stack.push(cur);
      cur = cur.left;
    }
    const node = stack.pop()!;
    out.push(node.val);
    cur = node.right;
  }
  return out;
}`,
    },
  ],
  complexityTalk: `O(n) time, O(h) space for both. The iterative loop looks nested but is still linear: each node enters the stack once and leaves once, so the inner \`while\` runs n times **in total**, not per outer iteration — the same amortised argument as two pointers.

Why the interviewer cares: this loop is the engine of **Validate BST**, **Kth Smallest in a BST** and the **BST iterator** (next() in amortised O(1), O(h) memory). Knowing it cold means those become one-line changes. Morris traversal brings space to O(1) by threading predecessors.`,
  interview: {
    script: `"Inorder is left, node, right. The recursive version is three lines and O(h) stack. Iteratively, every node has to wait until its left subtree is finished, so I walk left pushing each node onto a stack. When I can't go further left, the top of the stack is the next value in order: I pop it, record it, and move to its right child, then repeat the slide-left. Each node is pushed and popped exactly once, so O(n) time and O(h) space. On a BST this produces sorted order, which is why the same loop solves kth smallest and validate BST."`,
    keywords: [
      { term: "Inorder", meaning: "L-N-R; sorted order on a BST." },
      { term: "Slide left", meaning: "Push the whole left spine before recording anything." },
      { term: "Amortised O(1) per node", meaning: "Each node is pushed and popped once even though the loops nest." },
      { term: "BST iterator", meaning: "The same stack, paused between next() calls." },
    ],
    bonus: ["Link it to BST sorted order unprompted.", "Explain why the nested while is still O(n).", "Offer Morris traversal for O(1) space."],
    mistakes: ["Loop condition only `while (stack.length)` — exits early when the stack empties at the root", "Forgetting `cur = node.right` and looping forever", "Assuming h = log n for any tree"],
    followUps: [
      { q: "Design a BST iterator with next() and hasNext()?", a: "Keep this stack as a field. The constructor slides left from the root; next() pops, slides left from popped.right, and returns the value. Amortised O(1), O(h) memory." },
      { q: "O(1) space?", a: "Morris: for a node with a left child, find its predecessor (rightmost of the left subtree). If its right is null, thread it to the node and go left; if it already points to the node, remove the thread, record the node, go right." },
      { q: "Inorder successor of a node in a BST?", a: "If it has a right child: leftmost node of the right subtree. Otherwise walk from the root, remembering the last node where you went left." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function inorderTraversal(root: TreeNode | null): number[] {

}`,
  tests: [
    { args: [[1, null, 2, 3]], expected: [1, 3, 2] },
    { args: [[1, 2, 3, 4, 5, null, 8, null, null, 6, 7, 9]], expected: [4, 2, 6, 5, 7, 1, 3, 9, 8] },
    { args: [[]], expected: [], label: "Empty tree" },
    { args: [[1]], expected: [1], label: "Single node" },
    { args: [[4, 2, 6, 1, 3, 5, 7]], expected: [1, 2, 3, 4, 5, 6, 7], label: "BST comes out sorted" },
  ],
};

export default note;
