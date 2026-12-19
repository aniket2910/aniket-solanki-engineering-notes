import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "binary-trees",
  title: "Binary trees & recursion that trusts itself",
  why: "All eighteen Binary Tree problems are one of four shapes: a DFS traversal, a BFS by level, information passed down, or information returned up. Spot the shape and the code nearly writes itself.",
  minutes: 10,
  sections: [
    {
      heading: "The node, and how a tree arrives in a test",
      body: `A binary tree node holds a value and up to two children:

\`\`\`ts
class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
  constructor(val = 0, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
\`\`\`

Tests write a tree as its **level-order array with nulls**: \`[3, 9, 20, null, null, 15, 7]\` means 3 has children 9 and 20; 9 has none (two nulls); 20 has 15 and 7. Trailing nulls are dropped. Sketch the tree from the array before reading the problem — most wrong answers come from misreading it.

| Term | Meaning |
| :--- | :--- |
| Leaf | node with no children |
| Depth of a node | edges (or nodes) from the root to it |
| Height of a tree | nodes on the longest root-to-leaf path |
| h | height; log n when balanced, n when skewed |
| w | width of the widest level; up to n/2 |

**The sentence to say:** recursion and DFS cost **O(h)** space, BFS costs **O(w)**. Never quote O(log n) without "if balanced".`,
    },
    {
      heading: "Shape 1 — DFS traversals (recursive and iterative)",
      body: `The three orders differ only in **when the node is recorded** relative to its subtrees.

| Order | Sequence | Natural use |
| :--- | :--- | :--- |
| Preorder | node, left, right | copy / serialise a tree (parent first) |
| Inorder | left, node, right | BST → sorted order |
| Postorder | left, right, node | anything needing children's answers first |

Recursion is three lines for each. The iterative forms are the interview:

\`\`\`ts
// Preorder: pop, record, push right then left.
const stack = [root];
while (stack.length) {
  const n = stack.pop()!;
  out.push(n.val);
  if (n.right) stack.push(n.right);
  if (n.left) stack.push(n.left);
}

// Inorder: slide left, pop, step right.
let cur = root;
while (cur || stack.length) {
  while (cur) { stack.push(cur); cur = cur.left; }
  const n = stack.pop()!;
  out.push(n.val);
  cur = n.right;
}
\`\`\`

Postorder iteratively: the same slide-left loop, but **peek** the top and only pop it when it has no right child or its right child was the last node recorded.

Why iterative matters: a skewed tree of 10⁵ nodes overflows the JS call stack; an explicit stack lives on the heap. **Morris traversal** reaches O(1) space by temporarily threading each inorder predecessor back to its successor.

Used by **Preorder**, **Inorder** and **Postorder Traversal**, and as the engine inside most of the BST section.`,
    },
    {
      heading: "Shape 2 — BFS by level (snapshot the size)",
      body: `A queue visits nodes in order of distance from the root. To group by level, **capture the level's size before processing it** — or build the next level in a fresh array:

\`\`\`ts
let level = root ? [root] : [];
while (level.length) {
  const next: TreeNode[] = [];
  for (const n of level) {
    // ... use n; it's on the current level ...
    if (n.left) next.push(n.left);
    if (n.right) next.push(n.right);
  }
  level = next;
}
\`\`\`

JavaScript's \`array.shift()\` is O(n); a BFS built on it quietly becomes O(n²). Per-level arrays or a head index keep it linear.

One template, many problems:

- **Level Order Traversal** — each level becomes a row.
- **Zigzag Level Order** — write row index i or k − 1 − i, alternating.
- **Right Side View** — keep the last node of each level.
- **Maximum Depth** — count the levels.
- **Populating Next Right Pointers** — link each node to the next in its level; then the O(1) trick walks the linked level above as a list.`,
    },
    {
      heading: "Shape 3 — Pass information down (parameters)",
      body: `When a node's decision depends on its **ancestors**, give the recursive call a parameter carrying exactly what it needs.

| Problem | Parameter | Decision at the node |
| :--- | :--- | :--- |
| Path Sum | remaining target | at a leaf: val === remaining |
| Count Good Nodes | max on the path so far | good if val ≥ max |
| Right Side View (DFS) | depth | record if depth === out.length |
| Validate BST | (low, high) bounds | low < val < high |

The question to ask: **"what is the smallest fact about the path above me that decides my answer?"** For Good Nodes it's one number (the max), not the whole path — that's the O(n·h) → O(n) step.`,
    },
    {
      heading: "Shape 4 — Return information up (postorder)",
      body: `When a node's answer depends on its **subtrees**, let each call return a summary of its subtree and combine at the parent. Trust the recursive call: assume it returns the right thing for its subtree and only reason about one node.

\`\`\`ts
const height = (n: TreeNode | null): number =>
  n ? 1 + Math.max(height(n.left), height(n.right)) : 0;
\`\`\`

The powerful variant: **what you return is not the answer**. The parent can only extend a path down one side, so you return a one-sided value, while the answer — a path that bends at this node — is recorded in an outer variable.

| Problem | Return to parent | Record at the node |
| :--- | :--- | :--- |
| Maximum Depth | height | — |
| Balanced Binary Tree | height, or −1 if unbalanced | — (−1 propagates) |
| Diameter | height | left + right |
| Max Path Sum | val + max(0, best side) | val + left gain + right gain |
| Lowest Common Ancestor | p, q, LCA or null | node where both sides are non-null |

Balanced and Diameter both have an O(n²) "call height at every node" version; the fix is always to return the height from the same pass.`,
    },
    {
      heading: "Two trees at once",
      body: `Some problems walk **two nodes in lockstep**. The helper takes a pair, handles null cases first, then recurses on pairs of children.

- **Same Tree** — pair (a.left, b.left) and (a.right, b.right).
- **Symmetric Tree** — pair crosswise: (a.left, b.right) and (a.right, b.left).
- **Subtree of Another Tree** — Same Tree from every node (O(n·m)), or serialise both with null markers and separators and run a linear string search (O(n + m)).
- **Invert Binary Tree** — one tree, but the same swap-the-children idea that makes a mirror.

The null checks always come first: both null → match, exactly one null → no match.`,
    },
    {
      heading: "How to not get lost",
      body: `1. **Draw the tree from the array** before anything else.
2. **Name the direction**: does the node need its ancestors (pass down), its subtrees (return up), or its level (BFS)?
3. **Write the null case first** and make it return the identity: 0 for heights and sums, true for "is valid", null for "found node".
4. **Test three shapes out loud**: empty, single node, and a skewed chain. Chains catch off-by-one and stack-depth issues; single nodes catch leaf definitions (Path Sum: a node with one child is not a leaf).`,
    },
  ],
  keywords: [
    { term: "O(h) vs O(w)", meaning: "DFS memory is height, BFS memory is width." },
    { term: "Preorder / inorder / postorder", meaning: "Where the node is recorded relative to its subtrees." },
    { term: "Level-size snapshot", meaning: "Process exactly the nodes of one level per round." },
    { term: "Pass down / return up", meaning: "Ancestor info as parameters; subtree info as return values." },
    { term: "Return vs record", meaning: "Return a one-sided value, record the bending answer globally." },
    { term: "Morris traversal", meaning: "O(1)-space traversal with temporary threads." },
  ],
  bonus: [
    "Say \"O(h), which is log n only if the tree is balanced\" every time.",
    "Offer the iterative version and mention the call-stack limit on skewed trees.",
    "Name the O(n²) recompute-height trap before giving the one-pass answer.",
    "Point out that Max Path Sum is Diameter with weights.",
  ],
  questions: [
    { q: "When would you pick BFS over DFS on a tree?", a: "When the problem is about levels (level order, right view, minimum depth, nearest node) or the tree may be very deep. DFS is better when the tree is wide or the answer comes from subtrees." },
    { q: "Why is \"call height at every node\" O(n²)?", a: "Each height call walks its whole subtree, and every ancestor calls it again. On a chain that's n + (n−1) + … = O(n²). Returning height from one postorder pass computes each once." },
    { q: "Why can't a node return left + right + val to its parent in Max Path Sum?", a: "That path already uses both children, so it can't also go up to the parent — a path can't fork. The parent can only extend one side." },
    { q: "Why does the iterative inorder loop run in O(n) despite the nested while?", a: "Each node is pushed once and popped once across the whole run; the inner loop's total iterations are n, not n per outer iteration." },
    { q: "What makes a tree serialisation unique?", a: "Preorder (or postorder or level order) with explicit null markers. Without the markers, different shapes produce the same sequence." },
  ],
  recap: [
    "Draw the tree from the level-order array; O(h) for DFS, O(w) for BFS.",
    "Iterative inorder: slide left, pop, step right — the engine of BST problems.",
    "BFS by level: snapshot the size or build the next level in a new array.",
    "Ancestors' info goes down as parameters; subtree info comes up as return values.",
    "Return one side, record the bend: Diameter and Max Path Sum.",
  ],
};

export default note;
