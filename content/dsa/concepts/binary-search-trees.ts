import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "binary-search-trees",
  title: "Binary search trees & the ordering",
  why: "Every BST problem uses one of two facts: each comparison rules out a whole subtree, and inorder traversal is sorted. Know which fact a problem needs and it becomes a short walk.",
  minutes: 7,
  sections: [
    {
      heading: "The invariant, stated precisely",
      body: `A binary search tree is a binary tree where, for **every** node:

- every value in its **left subtree** is less than the node's value,
- every value in its **right subtree** is greater.

The rule is about whole subtrees, not just children. This tree passes every parent-child check and is still invalid:

\`\`\`text
      5
     / \\
    4   6
       / \\
      3   7      ← 3 is in 5's right subtree, but 3 < 5
\`\`\`

Duplicates: most problems (and Validate BST) use strict inequalities. Ask if it isn't stated; some definitions put equal values on one chosen side.`,
    },
    {
      heading: "Fact 1 — Each comparison discards a subtree",
      body: `Like binary search on an array, a comparison at a node tells you which side the target must be on. Search, insert and the BST LCA all walk **one root-to-leaf path**:

\`\`\`ts
let node = root;
while (node && node.val !== target) node = target < node.val ? node.left : node.right;
\`\`\`

| Operation | Cost | Note |
| :--- | :--- | :--- |
| Search | O(h) | **Search in a BST** |
| Insert | O(h) | attach where the search falls off: **Insert into a BST** |
| LCA | O(h) | first node where p and q split: **LCA of a BST** |
| Delete | O(h) | two children → replace with inorder successor |

**h is the catch.** Balanced, h = log n. Insert sorted values into a plain BST and it becomes a chain with h = n, so everything is O(n). Self-balancing trees (**AVL**, **red-black**) rotate after updates to keep h = O(log n) — that's what \`TreeMap\` in Java and \`std::map\` in C++ are.`,
    },
    {
      heading: "Fact 2 — Inorder traversal is sorted",
      body: `Left subtree, node, right subtree — on a BST that is ascending order. Any question about **rank or order** becomes an inorder walk:

- **Kth Smallest Element** — the kth node popped by iterative inorder; stop early for O(h + k).
- **Validate BST** — the inorder sequence must be strictly increasing; compare each value with the previous one.
- Kth largest — reverse inorder (right, node, left).
- BST iterator — the iterative inorder stack, paused between \`next()\` calls: amortised O(1), O(h) memory.

The iterative loop to know cold:

\`\`\`ts
let cur = root;
const stack: TreeNode[] = [];
while (cur || stack.length) {
  while (cur) { stack.push(cur); cur = cur.left; }
  const node = stack.pop()!;
  // node.val is the next value in sorted order
  cur = node.right;
}
\`\`\``,
    },
    {
      heading: "Bounds — the invariant as parameters",
      body: `Every node in a BST has an allowed open range (low, high) set by its ancestors. Going left, the parent's value becomes the new **high**; going right, the new **low**.

\`\`\`ts
const valid = (n: TreeNode | null, low: number, high: number): boolean =>
  !n || (low < n.val && n.val < high && valid(n.left, low, n.val) && valid(n.right, n.val, high));
valid(root, -Infinity, Infinity);
\`\`\`

This is the "pass information down" pattern from the binary tree section, specialised to ordering. It's how **Validate BST** catches the grandchild case above, and it's why inserting at the search's dead end is always safe: the new value satisfies every bound on the way down.

Start the bounds at ±∞, not at the integer limits, or a node equal to the limit is wrongly rejected.`,
    },
    {
      heading: "BST vs general binary tree",
      body: `Several problems exist in both versions. The BST version is cheaper because ordering replaces searching.

| Problem | General tree | BST |
| :--- | :--- | :--- |
| Find a value | O(n) — search everywhere | O(h) — one path |
| Lowest common ancestor | O(n) postorder, both sides | O(h) — walk until p and q split |
| Kth smallest | O(n log n) — collect and sort | O(h + k) — inorder, stop early |

In an interview, if the input is a BST and your solution never compares values to steer, you are probably missing the intended approach.`,
    },
  ],
  keywords: [
    { term: "BST invariant", meaning: "Whole left subtree < node < whole right subtree." },
    { term: "O(h)", meaning: "log n balanced, n skewed." },
    { term: "Inorder = sorted", meaning: "The basis for kth smallest, validate, iterator." },
    { term: "Bounds (low, high)", meaning: "Ancestors' constraints passed down." },
    { term: "Inorder successor", meaning: "Leftmost node of the right subtree; used in delete." },
    { term: "AVL / red-black", meaning: "Self-balancing BSTs that keep h = O(log n)." },
  ],
  bonus: [
    "Qualify every O(log n) with \"if balanced\" and name what keeps it balanced.",
    "Show the grandchild counterexample when discussing validation.",
    "Offer the subtree-size augmentation for frequent kth-smallest queries.",
    "Prefer the iterative walk for O(1) space on search, insert and LCA.",
  ],
  questions: [
    { q: "Why isn't checking each node against its children enough to validate a BST?", a: "The invariant covers whole subtrees. A node can be a correct child of its parent while violating a grandparent's bound, like 3 under 6 in 5's right subtree." },
    { q: "Why is a BST operation O(h) and not O(log n)?", a: "Each step descends one level, so the cost is the height. Only a balanced tree has h = log n; sorted inserts make a chain with h = n." },
    { q: "How do you delete a node with two children?", a: "Replace its value with its inorder successor (leftmost of the right subtree), then delete that successor from the right subtree; it has at most one child, so that delete is simple." },
    { q: "How do you make kth smallest O(h) per query with frequent updates?", a: "Store each node's subtree size. At a node with left size L: k ≤ L go left; k = L + 1 return the node; else go right with k − L − 1. Update sizes along insert/delete paths." },
  ],
  recap: [
    "Invariant: whole left subtree < node < whole right subtree.",
    "Search, insert, LCA: one path, O(h); h = log n only when balanced.",
    "Inorder is sorted: kth smallest, validate, iterator.",
    "Validate with (low, high) bounds starting at ±∞.",
    "If the input is a BST, steer by comparing values.",
  ],
};

export default note;
