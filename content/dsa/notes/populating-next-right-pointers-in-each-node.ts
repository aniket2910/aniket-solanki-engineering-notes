import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "populating-next-right-pointers-in-each-node",
  pattern: "Use the level above as a linked list",
  topics: ["Tree", "Breadth-First Search", "Linked List", "Binary Tree"],
  companies: ["Microsoft", "Amazon", "Meta", "Bloomberg", "Google", "Apple"],
  gist: "BFS links each level easily in O(w) space. The real question: once a level is linked, walk it like a linked list to link the level below in O(1) space.",
  statement: `In a **perfect** binary tree every level is completely full. Each node has an extra pointer, \`next\`, that starts as \`null\`.

Make \`next\` point to the node immediately to the right on the same level, and leave it \`null\` for the last node of a level. Return the root. The expected output lists each level along its \`next\` pointers and closes it with \`#\`.`,
  constraints: ["0 ≤ number of nodes ≤ 2¹² − 1", "-1000 ≤ Node.val ≤ 1000", "Follow-up: use only constant extra space (recursion stack doesn't count)"],
  examples: [
    { input: "root = [1, 2, 3, 4, 5, 6, 7]", output: "[1, #, 2, 3, #, 4, 5, 6, 7, #]" },
    { input: "root = []", output: "[]" },
  ],
  predict: [
    { input: "root = [1]", output: "[1, #]", why: "A single node's next stays null." },
    { input: "root = [1, 2, 3]", output: "[1, #, 2, 3, #]", why: "2.next = 3; 3 is last on its level." },
    { input: "root = [0, 1, 2, 3, 4, 5, 6]", output: "[0, #, 1, 2, #, 3, 4, 5, 6, #]", why: "4.next = 5 crosses between two different parents — the case a naive per-parent link misses." },
  ],
  edgeCases: ["Empty tree", "Single node", "Links that cross between cousins (4 → 5)", "Last node on each level must stay null"],
  hints: [
    "Level order visits each level's nodes left to right. How would you link them?",
    "To avoid the queue: inside one parent, `left.next = right`. What links the parent's right child to the next parent's left child?",
    "Walk each level using `next` pointers already set: for node `cur`, set `cur.left.next = cur.right` and, if `cur.next`, `cur.right.next = cur.next.left`. Then move down to `leftmost.left`.",
  ],
  approaches: [
    {
      name: "BFS, link each level",
      idea: "Level-order traversal; within a level, set each node's next to the following node in the level array. Works for any tree, not only perfect ones, but uses a queue.",
      complexity: { time: "O(n)", space: "O(w)", why: "Each node is enqueued once; the last level holds about n/2 nodes." },
      code: `function connect(root: _Node | null): _Node | null {
  let level: _Node[] = root ? [root] : [];
  while (level.length) {
    const next: _Node[] = [];
    for (let i = 0; i < level.length; i++) {
      if (i + 1 < level.length) level[i].next = level[i + 1];
      if (level[i].left) next.push(level[i].left!);
      if (level[i].right) next.push(level[i].right!);
    }
    level = next;
  }
  return root;
}`,
    },
    {
      name: "Walk the linked level above, O(1) space",
      idea: "Once a level is linked, it is a linked list. Walk it with `cur`: link `cur.left → cur.right`, and link `cur.right → cur.next.left` to cross to the next parent. When the level is done, drop to the leftmost node of the next level.",
      complexity: { time: "O(n)", space: "O(1)", why: "Each node is the `cur` once; only two pointers of extra state." },
      code: `function connect(root: _Node | null): _Node | null {
  let leftmost = root;
  while (leftmost && leftmost.left) {
    for (let cur: _Node | null = leftmost; cur; cur = cur.next) {
      cur.left!.next = cur.right;
      if (cur.next) cur.right!.next = cur.next.left;
    }
    leftmost = leftmost.left;
  }
  return root;
}`,
    },
  ],
  complexityTalk: `BFS is O(n) time and O(n) space (the bottom level of a perfect tree holds half the nodes). The follow-up asks for constant space, and the insight is that **the pointers you just built are a free queue**: level k, already linked, lets you visit its nodes in order and link level k + 1 without storing anything.

The perfect-tree guarantee is what makes \`cur.left\` and \`cur.next.left\` safe to use. In the general version (Populating Next Right Pointers II) you keep a dummy head and a tail for the next level while walking the current one — same O(1) idea, more bookkeeping.`,
  interview: {
    script: `"With BFS I'd link each node to the next one in its level, O(n) time and O(n) space. For constant space I use the fact that once a level is linked, it's a linked list I can walk. Starting at the leftmost node of a level, for each node cur I set cur.left.next to cur.right, and if cur.next exists, cur.right.next to cur.next.left — that crosses between cousins. Then I move to the leftmost node of the next level. Each node is visited once: O(n) time, O(1) space. It relies on the tree being perfect; for an arbitrary tree I'd build the next level with a dummy head and tail."`,
    keywords: [
      { term: "Perfect binary tree", meaning: "Every parent has two children; all leaves on one level." },
      { term: "Level as a linked list", meaning: "Follow next pointers instead of a queue." },
      { term: "Cousin link", meaning: "cur.right.next = cur.next.left." },
      { term: "O(1) space", meaning: "Only leftmost and cur pointers." },
    ],
    bonus: ["Explain why the perfect-tree property is needed.", "Describe the dummy-head version for arbitrary trees.", "Name the cousin link as the case a per-parent solution misses."],
    mistakes: ["Only linking left → right inside a parent", "Forgetting the last node on each level stays null", "Moving down with leftmost.next instead of leftmost.left"],
    followUps: [
      { q: "Any binary tree (not perfect)?", a: "Walk the current level via next; keep a dummy node and a tail for the level below, appending each existing child. Then move to dummy.next. O(n), O(1)." },
      { q: "Recursive version?", a: "connect(node): link node.left → node.right and node.right → node.next?.left, then recurse into both children. O(h) stack." },
    ],
  },
  starter: `/**
 * class _Node {
 *   val: number
 *   left: _Node | null
 *   right: _Node | null
 *   next: _Node | null
 * }
 */
function connect(root: _Node | null): _Node | null {

}`,
  tests: [
    { args: [[1, 2, 3, 4, 5, 6, 7]], expected: [1, "#", 2, 3, "#", 4, 5, 6, 7, "#"] },
    { args: [[]], expected: [], label: "Empty tree" },
    { args: [[1]], expected: [1, "#"], label: "Single node" },
    { args: [[1, 2, 3]], expected: [1, "#", 2, 3, "#"] },
    { args: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]], expected: [0, "#", 1, 2, "#", 3, 4, 5, 6, "#", 7, 8, 9, 10, 11, 12, 13, 14, "#"], label: "Four levels" },
  ],
};

export default note;
