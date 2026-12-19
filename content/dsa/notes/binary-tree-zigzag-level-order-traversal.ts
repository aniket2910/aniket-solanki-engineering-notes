import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "binary-tree-zigzag-level-order-traversal",
  pattern: "BFS by level, alternate direction",
  topics: ["Tree", "Breadth-First Search", "Binary Tree"],
  companies: ["Amazon", "Microsoft", "Meta", "Bloomberg", "Google", "LinkedIn", "Apple", "Adobe"],
  gist: "Plain level order, but every other row is read right to left. Keep the BFS untouched and only change how each row is written.",
  statement: `Read a binary tree level by level, but **switch direction each time**: the root's level goes left to right, the next goes right to left, and so on. Return one inner list per level.`,
  constraints: ["0 ≤ number of nodes ≤ 2000", "-100 ≤ Node.val ≤ 100"],
  examples: [
    { input: "root = [3, 9, 20, null, null, 15, 7]", output: "[[3], [20, 9], [15, 7]]" },
    { input: "root = [1]", output: "[[1]]" },
  ],
  predict: [
    { input: "root = []", output: "[]", why: "No levels." },
    { input: "root = [1, 2, 3, 4, 5, 6, 7]", output: "[[1], [3, 2], [4, 5, 6, 7]]", why: "Level 2 is reversed; level 3 goes back to left to right." },
    { input: "root = [1, 2, 3, 4, null, null, 5]", output: "[[1], [3, 2], [4, 5]]", why: "Gaps don't change the direction rule." },
  ],
  edgeCases: ["Empty tree", "Single node", "Odd-depth rows reversed, even-depth rows not", "Levels with gaps"],
  hints: [
    "Start from ordinary level order traversal. Which rows differ from it?",
    "Changing the order you enqueue children quickly gets confusing. Is it easier to change how each row is filled instead?",
    "BFS as usual. Keep a flag `leftToRight` that flips each level; for a row of size k, write the i-th node to index i or k − 1 − i.",
  ],
  approaches: [
    {
      name: "Level order, then reverse odd rows",
      idea: "Run the normal BFS, and reverse every second row before pushing it. Clear and correct; the reverse costs O(row length), which adds up to O(n) overall.",
      complexity: { time: "O(n)", space: "O(w)", why: "Each node is processed once and each value is reversed at most once." },
      code: `function zigzagLevelOrder(root: TreeNode | null): number[][] {
  const rows: number[][] = [];
  let level: TreeNode[] = root ? [root] : [];
  while (level.length) {
    const row = level.map((n) => n.val);
    rows.push(rows.length % 2 ? row.reverse() : row);
    level = level.flatMap((n) => [n.left, n.right].filter((c): c is TreeNode => c !== null));
  }
  return rows;
}`,
    },
    {
      name: "Level order, fill each row by index",
      idea: "Same BFS. The row size is known before the level is processed, so allocate the row and write the i-th node to index i (left to right) or k − 1 − i (right to left). No reversal, and the children are always enqueued left then right.",
      complexity: { time: "O(n)", space: "O(w)", why: "One pass, each node written once; queue holds one level." },
      code: `function zigzagLevelOrder(root: TreeNode | null): number[][] {
  const rows: number[][] = [];
  if (!root) return rows;
  let level: TreeNode[] = [root];
  let leftToRight = true;
  while (level.length) {
    const k = level.length;
    const row = new Array<number>(k);
    const next: TreeNode[] = [];
    for (let i = 0; i < k; i++) {
      const node = level[i];
      row[leftToRight ? i : k - 1 - i] = node.val;
      if (node.left) next.push(node.left);
      if (node.right) next.push(node.right);
    }
    rows.push(row);
    level = next;
    leftToRight = !leftToRight;
  }
  return rows;
}`,
    },
  ],
  complexityTalk: `Both are O(n) time and O(w) space; reversing a row is linear in that row, so it doesn't change the total. The interviewer mostly wants to see that you **don't break the BFS** to get the order: messing with which child is enqueued first leads to wrong orders two levels down.

The fill-by-index version is what to say if asked "can you avoid the reverse?". A deque (push to front or back depending on direction) is the other common answer.`,
  interview: {
    script: `"This is level order with every other row reversed. I keep the BFS exactly as normal — children always enqueued left then right — and only change how I fill each row. Since I know the level's size before processing it, I allocate the row and write the i-th node either at index i or at k minus one minus i, flipping the direction after each level. Every node is handled once: O(n) time, O(width) space. Reversing alternate rows after the fact is also O(n) overall."`,
    keywords: [
      { term: "Zigzag / spiral order", meaning: "Alternate left-to-right and right-to-left per level." },
      { term: "Level size snapshot", meaning: "Row length known before processing the level." },
      { term: "Index mirroring", meaning: "Write to k − 1 − i instead of reversing." },
      { term: "Deque", meaning: "Alternative: add to the front or back depending on direction." },
    ],
    bonus: ["Keep the enqueue order fixed and explain why.", "Note reversing rows is still O(n) total.", "Mention the two-stack approach as another classic."],
    mistakes: ["Swapping child enqueue order per level (breaks deeper levels)", "Starting right to left on level 0", "Flipping the flag per node instead of per level"],
    followUps: [
      { q: "Two-stack version?", a: "Pop from the current stack; on left-to-right levels push left then right onto the next stack, otherwise right then left. Stacks reverse the order naturally." },
      { q: "Vertical order traversal?", a: "BFS carrying a column index; group values by column in a map, then output columns from min to max." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function zigzagLevelOrder(root: TreeNode | null): number[][] {

}`,
  tests: [
    { args: [[3, 9, 20, null, null, 15, 7]], expected: [[3], [20, 9], [15, 7]] },
    { args: [[1]], expected: [[1]], label: "Single node" },
    { args: [[]], expected: [], label: "Empty tree" },
    { args: [[1, 2, 3, 4, 5, 6, 7]], expected: [[1], [3, 2], [4, 5, 6, 7]], label: "Full tree" },
    { args: [[1, 2, 3, 4, null, null, 5]], expected: [[1], [3, 2], [4, 5]], label: "Gaps in a level" },
  ],
};

export default note;
