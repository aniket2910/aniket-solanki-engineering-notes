import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "validate-binary-search-tree",
  pattern: "Pass bounds down (or inorder must increase)",
  topics: ["Tree", "Depth-First Search", "Binary Search Tree", "Binary Tree"],
  companies: ["Amazon", "Meta", "Microsoft", "Bloomberg", "Google", "Apple", "Uber", "LinkedIn"],
  gist: "Checking each node against its children isn't enough — every node must fit between bounds set by all its ancestors. Pass (low, high) down, or check that the inorder sequence is strictly increasing.",
  statement: `Does this binary tree follow the **binary search tree** rule? For every node, everything on its left must be **smaller** and everything on its right must be **bigger**. That covers the whole subtree, not only the direct children, and equal values are not allowed.`,
  constraints: ["1 ≤ number of nodes ≤ 10⁴", "-2³¹ ≤ Node.val ≤ 2³¹ − 1"],
  examples: [
    { input: "root = [2, 1, 3]", output: "true" },
    { input: "root = [5, 1, 4, null, null, 3, 6]", output: "false", explain: "4 is in the root's right subtree but smaller than 5." },
  ],
  predict: [
    { input: "root = [5, 4, 6, null, null, 3, 7]", output: "false", why: "3 is a fine left child of 6, but it sits in 5's right subtree. A parent-child check misses this." },
    { input: "root = [2, 2, 2]", output: "false", why: "Duplicates break the strict inequality." },
    { input: "root = [2147483647]", output: "true", why: "Bounds must start at ±∞, not at the integer limits, or the extreme value fails." },
  ],
  edgeCases: ["Violation deeper than one level (grandchild vs grandparent)", "Duplicate values (invalid)", "Values at ±2³¹ (initial bounds must be ±∞ or null)", "Single node"],
  hints: [
    "Is it enough to check `left.val < node.val < right.val` at every node? Try the first predict case.",
    "Each node has an allowed range. Going left, which end of the range changes? Going right?",
    "`valid(node, low, high)`: null → true; if `node.val <= low || node.val >= high` → false; recurse `valid(left, low, node.val)` and `valid(right, node.val, high)`. Start with (−∞, +∞). Or: inorder must be strictly increasing.",
  ],
  approaches: [
    {
      name: "Inorder into an array, check sorted",
      idea: "A BST read inorder is strictly increasing. Collect the inorder sequence and check each value is greater than the previous one. Simple, but stores all n values.",
      complexity: { time: "O(n)", space: "O(n)", why: "One traversal plus an array of n values." },
      code: `function isValidBST(root: TreeNode | null): boolean {
  const vals: number[] = [];
  const dfs = (n: TreeNode | null): void => {
    if (!n) return;
    dfs(n.left);
    vals.push(n.val);
    dfs(n.right);
  };
  dfs(root);
  for (let i = 1; i < vals.length; i++) if (vals[i] <= vals[i - 1]) return false;
  return true;
}`,
    },
    {
      name: "Iterative inorder with a previous value",
      idea: "The same idea without the array: walk inorder with a stack and compare each value only to the previous one. Stops at the first violation.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node pushed and popped once; the stack holds one path." },
      code: `function isValidBST(root: TreeNode | null): boolean {
  const stack: TreeNode[] = [];
  let cur = root;
  let prev = -Infinity;
  while (cur || stack.length) {
    while (cur) {
      stack.push(cur);
      cur = cur.left;
    }
    const node = stack.pop()!;
    if (node.val <= prev) return false;
    prev = node.val;
    cur = node.right;
  }
  return true;
}`,
    },
    {
      name: "Recursive bounds (low, high)",
      idea: "Every node must lie strictly between a lower and an upper bound inherited from its ancestors. Going left, the node's value becomes the new upper bound; going right, the new lower bound. Starting at (−∞, +∞) handles the integer-limit values.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each node checked once against two numbers; recursion depth h." },
      code: `function isValidBST(root: TreeNode | null): boolean {
  const valid = (node: TreeNode | null, low: number, high: number): boolean => {
    if (!node) return true;
    if (node.val <= low || node.val >= high) return false;
    return valid(node.left, low, node.val) && valid(node.right, node.val, high);
  };
  return valid(root, -Infinity, Infinity);
}`,
    },
  ],
  complexityTalk: `All correct versions are O(n) time: every node must be checked, because a single bad leaf invalidates the tree. The O(n) array version is fine; the interviewer usually wants O(h) space, from either bounds recursion or a streaming inorder with \`prev\`.

The real test is the **local-check trap**: comparing a node only with its children is O(n) and wrong. A BST property is about **whole subtrees**, so the constraint must come from all ancestors — that's what the (low, high) pair carries. The second trap is initial bounds: using \`Number.MIN_SAFE_INTEGER\` is fine in JS, but in Java/C++ using \`INT_MIN\` fails on a node equal to INT_MIN; ±∞ or null avoids it.`,
  interview: {
    script: `"Checking each node only against its children isn't enough — a node deep in the right subtree must still be greater than the root. So I pass an allowed range down: start with minus infinity to infinity; going left, the current value becomes the upper bound; going right, it becomes the lower bound. A node outside its range, including equal to a bound, makes the tree invalid. Every node is checked once: O(n) time and O(h) stack. Equivalently, an inorder traversal of a BST is strictly increasing, so I could walk inorder and compare each value to the previous one."`,
    keywords: [
      { term: "BST invariant", meaning: "Whole left subtree < node < whole right subtree." },
      { term: "Bounds (low, high)", meaning: "The range every ancestor allows for this node." },
      { term: "Inorder is sorted", meaning: "Strictly increasing iff valid BST." },
      { term: "Strict inequality", meaning: "Duplicates make it invalid (by this problem's definition)." },
    ],
    bonus: ["Give the parent-child counterexample before coding.", "Mention integer-limit bounds and why ±∞ is safer.", "Offer both bounds and inorder versions."],
    mistakes: ["Only comparing with direct children", "Using < instead of <= in the violation check (accepts duplicates)", "Initial bounds at INT_MIN/INT_MAX", "Resetting prev per subtree in the inorder version"],
    followUps: [
      { q: "Duplicates allowed on the left?", a: "Change the left check to node.val <= high and keep right strict; in the inorder version allow equal neighbours only where the tree's rule says so." },
      { q: "Recover a BST where two nodes were swapped?", a: "Inorder: find the first pair where prev > cur (first = prev) and the last such pair (second = cur), then swap their values. Morris traversal makes it O(1) space." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function isValidBST(root: TreeNode | null): boolean {

}`,
  tests: [
    { args: [[2, 1, 3]], expected: true },
    { args: [[5, 1, 4, null, null, 3, 6]], expected: false },
    { args: [[5, 4, 6, null, null, 3, 7]], expected: false, label: "Grandchild violates the root" },
    { args: [[2, 2, 2]], expected: false, label: "Duplicates" },
    { args: [[2147483647]], expected: true, label: "Integer limit" },
    { args: [[1]], expected: true, label: "Single node" },
  ],
};

export default note;
