import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "insert-into-a-binary-search-tree",
  pattern: "Walk to the empty slot, attach a leaf",
  topics: ["Tree", "Binary Search Tree", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Google", "Apple", "Bloomberg"],
  gist: "Search for the value as if it were there; where the search falls off the tree is exactly where the new leaf goes. No restructuring needed.",
  statement: `Add the value \`val\`, which the tree does not hold yet, to a binary search tree and return the root. More than one resulting tree can be correct; attaching a new leaf is the simple choice.`,
  constraints: ["0 ≤ number of nodes ≤ 10⁴", "-10⁸ ≤ Node.val, val ≤ 10⁸", "All values unique; val is not in the tree"],
  examples: [
    { input: "root = [4, 2, 7, 1, 3], val = 5", output: "[4, 2, 7, 1, 3, 5]", explain: "5 > 4 → go right to 7; 5 < 7 → 7's left is empty, so 5 goes there." },
    { input: "root = [40, 20, 60, 10, 30, 50, 70], val = 25", output: "[40, 20, 60, 10, 30, 50, 70, null, null, 25]" },
  ],
  predict: [
    { input: "root = [], val = 5", output: "[5]", why: "Empty tree: the new node is the root, so the function must return it." },
    { input: "root = [4, 2, 7], val = 1", output: "[4, 2, 7, 1]", why: "Smaller than 4 and 2: becomes 2's left child." },
    { input: "root = [4, 2, 7], val = 8", output: "[4, 2, 7, null, null, null, 8]", why: "Larger than everything: rightmost leaf." },
  ],
  edgeCases: ["Empty tree (return the new node)", "New minimum or maximum", "Skewed tree (O(n) walk)"],
  hints: [
    "If you searched for `val` in this tree, where would the search end?",
    "The empty spot where the search ends always keeps the BST property. Why?",
    "Walk with `cur`: if val < cur.val, go left (attach there if left is null); else go right likewise. Handle an empty root by returning a new node.",
  ],
  approaches: [
    {
      name: "Recursive insert",
      idea: "If the subtree is empty, the new node is the subtree. Otherwise insert into the correct side and reassign that child. Elegant; uses O(h) stack.",
      complexity: { time: "O(h)", space: "O(h)", why: "One step per level; one stack frame per level." },
      code: `function insertIntoBST(root: TreeNode | null, val: number): TreeNode | null {
  if (!root) return new TreeNode(val);
  if (val < root.val) root.left = insertIntoBST(root.left, val);
  else root.right = insertIntoBST(root.right, val);
  return root;
}`,
    },
    {
      name: "Iterative walk to the empty slot",
      idea: "Walk down comparing at each node. When the child on the chosen side is null, attach the new node there and stop. Same path as a search, constant extra space.",
      complexity: { time: "O(h)", space: "O(1)", why: "One root-to-leaf path; only a pointer of extra state." },
      code: `function insertIntoBST(root: TreeNode | null, val: number): TreeNode | null {
  const node = new TreeNode(val);
  if (!root) return node;
  let cur = root;
  while (true) {
    if (val < cur.val) {
      if (!cur.left) {
        cur.left = node;
        break;
      }
      cur = cur.left;
    } else {
      if (!cur.right) {
        cur.right = node;
        break;
      }
      cur = cur.right;
    }
  }
  return root;
}`,
    },
  ],
  complexityTalk: `O(h): log n for a balanced tree, n for a skewed one. Inserting already-sorted values into a plain BST produces a chain, so every later operation becomes O(n) — the classic motivation for **AVL** and **red-black** trees, which rebalance with rotations after insertion to keep h = O(log n).

Why the leaf position is always valid: every comparison on the way down is a constraint the new value satisfies, so it sits on the correct side of every ancestor — exactly the bounds that Validate BST checks.`,
  interview: {
    script: `"I search for the value as if it were in the tree. At each node I go left if the value is smaller and right if larger; when the side I want is empty, I attach a new node there. Every comparison on the way down is a constraint the new value satisfies, so the BST property holds. If the tree is empty, the new node is the root. O(h) time, O(1) space iteratively. On a skewed tree h is n, which is why balanced trees rotate after inserting."`,
    keywords: [
      { term: "Leaf insertion", meaning: "New value goes where the search falls off." },
      { term: "O(h)", meaning: "log n balanced, n skewed." },
      { term: "Rotations", meaning: "How AVL/red-black trees rebalance after inserting." },
      { term: "Return the root", meaning: "Needed when the tree was empty." },
    ],
    bonus: ["Explain why the leaf position always preserves the invariant.", "Mention sorted inserts degrade a plain BST.", "Offer recursive and iterative forms."],
    mistakes: ["Not handling an empty tree", "Forgetting to reassign the child in the recursive version", "Walking past the null slot and losing the parent"],
    followUps: [
      { q: "Delete a node from a BST?", a: "Leaf: remove. One child: replace with the child. Two children: copy the inorder successor's value (leftmost of the right subtree) and delete the successor from the right subtree. O(h)." },
      { q: "Build a balanced BST from a sorted array?", a: "Pick the middle element as the root and recurse on each half. O(n), height log n." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function insertIntoBST(root: TreeNode | null, val: number): TreeNode | null {

}`,
  tests: [
    { args: [[4, 2, 7, 1, 3], 5], expected: [4, 2, 7, 1, 3, 5] },
    { args: [[40, 20, 60, 10, 30, 50, 70], 25], expected: [40, 20, 60, 10, 30, 50, 70, null, null, 25] },
    { args: [[], 5], expected: [5], label: "Empty tree" },
    { args: [[4, 2, 7], 1], expected: [4, 2, 7, 1], label: "New minimum" },
    { args: [[4, 2, 7], 8], expected: [4, 2, 7, null, null, null, 8], label: "New maximum" },
  ],
};

export default note;
