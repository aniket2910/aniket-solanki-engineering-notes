import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "maximum-depth-of-binary-tree",
  pattern: "Return info up (height)",
  topics: ["Tree", "Depth-First Search", "Breadth-First Search", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Google", "Meta", "Apple", "Bloomberg", "LinkedIn", "Adobe"],
  gist: "A tree's depth is 1 + the deeper of its two subtrees. The smallest example of a function that trusts its recursive calls.",
  statement: `How many levels does a binary tree have? In other words, count the nodes on the longest way down from the root to a leaf.`,
  constraints: ["0 ≤ number of nodes ≤ 10⁴", "-100 ≤ Node.val ≤ 100"],
  examples: [
    { input: "root = [3, 9, 20, null, null, 15, 7]", output: "3" },
    { input: "root = [1, null, 2]", output: "2" },
  ],
  predict: [
    { input: "root = []", output: "0", why: "An empty tree has no nodes on any path." },
    { input: "root = [1]", output: "1", why: "Depth counts nodes, not edges." },
    { input: "root = [1, 2, 3, 4, null, null, null, 5]", output: "4", why: "1 → 2 → 4 → 5 is the longest path." },
  ],
  edgeCases: ["Empty tree → 0", "Single node → 1 (nodes, not edges)", "Skewed tree of 10⁴ nodes (recursion depth 10⁴)"],
  hints: [
    "If someone told you the depth of the left subtree and of the right subtree, what is the depth of the whole tree?",
    "What should the function return for an empty tree so that a leaf comes out as 1?",
    "`maxDepth(null) = 0`; otherwise `1 + max(maxDepth(left), maxDepth(right))`. For BFS, count how many levels the queue goes through.",
  ],
  approaches: [
    {
      name: "BFS, count the levels",
      idea: "Process the tree level by level and count how many levels there are. Useful when recursion depth is a concern.",
      complexity: { time: "O(n)", space: "O(w)", why: "Each node is queued once; the queue holds one level, w = max width." },
      code: `function maxDepth(root: TreeNode | null): number {
  if (!root) return 0;
  let depth = 0;
  let level: TreeNode[] = [root];
  while (level.length) {
    depth++;
    const next: TreeNode[] = [];
    for (const node of level) {
      if (node.left) next.push(node.left);
      if (node.right) next.push(node.right);
    }
    level = next;
  }
  return depth;
}`,
    },
    {
      name: "Recursive DFS (return the height up)",
      idea: "An empty tree has depth 0. Otherwise the depth is one (this node) plus the larger of the two subtree depths. Each call answers only for its own subtree and trusts the calls below it.",
      complexity: { time: "O(n)", space: "O(h)", why: "Every node is visited once; the call stack is as deep as the tree." },
      code: `function maxDepth(root: TreeNode | null): number {
  if (!root) return 0;
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}`,
    },
  ],
  complexityTalk: `Both are O(n): you can't know the deepest leaf without looking at every node. The space comparison is the real discussion — DFS uses O(h) (log n balanced, n skewed), BFS uses O(w) (up to n/2 on a full tree).

The recursive one-liner is the template for every **"return info up"** problem: Balanced Tree returns height (or −1), Diameter returns height and updates a global, Max Path Sum returns the best downward gain. Get comfortable trusting the recursive call here.`,
  interview: {
    script: `"The depth of a tree is one for the root plus the deeper of its two subtrees, and an empty tree has depth zero. So recursively: if root is null return 0, else return 1 plus the max of the two recursive calls. Every node is visited once, O(n) time, and the stack is O(h) — log n if balanced, n if skewed. If the tree could be very deep I'd switch to BFS and count levels, which uses O(width) memory instead and avoids stack overflow."`,
    keywords: [
      { term: "Height / depth", meaning: "Nodes on the longest root-to-leaf path." },
      { term: "Postorder recursion", meaning: "Children answer first, parent combines." },
      { term: "Base case null → 0", meaning: "Makes a leaf come out as 1 without a special case." },
      { term: "O(h) vs O(w)", meaning: "DFS stack vs BFS queue memory." },
    ],
    bonus: ["State the recurrence before coding.", "Mention the skewed-tree stack risk and the BFS fallback.", "Note it is the base of balanced/diameter problems."],
    mistakes: ["Counting edges instead of nodes", "Special-casing leaves unnecessarily", "Returning -1 for an empty tree"],
    followUps: [
      { q: "Minimum depth?", a: "Careful: a node with one child isn't a leaf, so min(left, right) is wrong when one side is null. BFS and stop at the first leaf is cleanest." },
      { q: "Iterative DFS?", a: "Stack of [node, depth] pairs; track the max depth seen when popping." },
      { q: "N-ary tree?", a: "1 + max over all children's depths." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function maxDepth(root: TreeNode | null): number {

}`,
  tests: [
    { args: [[3, 9, 20, null, null, 15, 7]], expected: 3 },
    { args: [[1, null, 2]], expected: 2 },
    { args: [[]], expected: 0, label: "Empty tree" },
    { args: [[1]], expected: 1, label: "Single node" },
    { args: [[1, 2, 3, 4, null, null, null, 5]], expected: 4, label: "Deep left branch" },
  ],
};

export default note;
