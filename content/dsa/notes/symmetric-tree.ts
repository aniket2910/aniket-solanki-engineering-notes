import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "symmetric-tree",
  pattern: "Two-pointer recursion on mirrored nodes",
  topics: ["Tree", "Depth-First Search", "Breadth-First Search", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Meta", "Google", "Bloomberg", "LinkedIn", "Apple"],
  gist: "A tree is symmetric when its left and right subtrees are mirrors. Compare two nodes at a time: outer with outer, inner with inner.",
  statement: `Draw a vertical line through the root of a binary tree. Is the left half the **mirror image** of the right half? Return \`true\` or \`false\`.`,
  constraints: ["1 ≤ number of nodes ≤ 1000", "-100 ≤ Node.val ≤ 100"],
  examples: [
    { input: "root = [1, 2, 2, 3, 4, 4, 3]", output: "true" },
    { input: "root = [1, 2, 2, null, 3, null, 3]", output: "false", explain: "Both 3s are right children; a mirror needs one left and one right." },
  ],
  predict: [
    { input: "root = [1]", output: "true", why: "A single node mirrors itself." },
    { input: "root = [1, 2, 3]", output: "false", why: "The two children have different values." },
    { input: "root = [1, 2, 2, 2, null, 2]", output: "false", why: "Same values everywhere, but the shape isn't mirrored." },
  ],
  edgeCases: ["Single node", "Equal values with mismatched shape", "One side null, the other not"],
  hints: [
    "Comparing the tree to itself is hard; comparing two trees is easier. Which two subtrees must match?",
    "When are two trees mirrors of each other? Think about which child of one lines up with which child of the other.",
    "`mirror(a, b)`: both null → true; one null → false; else `a.val === b.val && mirror(a.left, b.right) && mirror(a.right, b.left)`. Call `mirror(root.left, root.right)`.",
  ],
  approaches: [
    {
      name: "Compare each level to its reverse",
      idea: "BFS level by level, writing null for missing children so shape is kept. A symmetric tree has every level read the same forwards and backwards. Works, but stores whole levels including null placeholders.",
      complexity: { time: "O(n)", space: "O(w)", why: "Each node and each null slot is touched once; the queue holds one level." },
      code: `function isSymmetric(root: TreeNode | null): boolean {
  let level: (TreeNode | null)[] = [root];
  while (level.some((n) => n)) {
    const vals = level.map((n) => (n ? n.val : null));
    for (let i = 0, j = vals.length - 1; i < j; i++, j--) if (vals[i] !== vals[j]) return false;
    const next: (TreeNode | null)[] = [];
    for (const n of level) if (n) next.push(n.left, n.right);
    level = next;
  }
  return true;
}`,
    },
    {
      name: "Mirror recursion on pairs",
      idea: "Two trees are mirrors when their roots match, the left of one mirrors the right of the other, and the right of one mirrors the left of the other. Start with the root's two children. Stops at the first mismatch.",
      complexity: { time: "O(n)", space: "O(h)", why: "Each pair compares two nodes once; recursion depth is the tree height." },
      code: `function isSymmetric(root: TreeNode | null): boolean {
  const mirror = (a: TreeNode | null, b: TreeNode | null): boolean => {
    if (!a && !b) return true;
    if (!a || !b) return false;
    return a.val === b.val && mirror(a.left, b.right) && mirror(a.right, b.left);
  };
  return !root || mirror(root.left, root.right);
}`,
    },
  ],
  complexityTalk: `O(n): every node is compared once in the worst case (a symmetric tree), and the recursion exits at the first mismatch otherwise. Space O(h) recursive, or O(w) with an iterative queue of pairs.

What the interviewer is checking is the **pairing**: outer with outer (\`a.left\`, \`b.right\`) and inner with inner (\`a.right\`, \`b.left\`). Comparing only values per level without null placeholders gives false positives on shape, as the third predict case shows.`,
  interview: {
    script: `"A tree is symmetric if its left and right subtrees are mirrors of each other, so I write a helper that takes two nodes. If both are null they match; if only one is null they don't. Otherwise their values must be equal, the left of the first must mirror the right of the second, and the right of the first must mirror the left of the second. I call it on root.left and root.right. Every node is compared once: O(n) time, O(h) stack. Iteratively I'd push pairs onto a queue in the same outer and inner order."`,
    keywords: [
      { term: "Mirror", meaning: "Left of one lines up with right of the other." },
      { term: "Pairwise recursion", meaning: "A helper takes two nodes, not one." },
      { term: "Outer / inner pairs", meaning: "(a.left, b.right) and (a.right, b.left)." },
      { term: "Shape and value", meaning: "Null positions must match, not just values." },
    ],
    bonus: ["Offer the iterative queue-of-pairs version.", "Show why per-level value checks without nulls fail.", "Point out Same Tree is the same helper with non-crossed children."],
    mistakes: ["Comparing a.left with b.left (that's Same Tree)", "Ignoring nulls when checking a level", "Calling mirror(root, root) and doing twice the work (still correct but wasteful)"],
    followUps: [
      { q: "Iteratively?", a: "Queue of pairs starting with [root.left, root.right]. Pop a pair, apply the same three checks, push [a.left, b.right] and [a.right, b.left]." },
      { q: "Make a tree symmetric by mirroring?", a: "That's Invert Binary Tree: a tree is symmetric iff its left subtree equals the inverted right subtree." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function isSymmetric(root: TreeNode | null): boolean {

}`,
  tests: [
    { args: [[1, 2, 2, 3, 4, 4, 3]], expected: true },
    { args: [[1, 2, 2, null, 3, null, 3]], expected: false },
    { args: [[1]], expected: true, label: "Single node" },
    { args: [[1, 2, 3]], expected: false, label: "Different child values" },
    { args: [[1, 2, 2, 2, null, 2]], expected: false, label: "Same values, wrong shape" },
  ],
};

export default note;
