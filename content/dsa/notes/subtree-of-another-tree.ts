import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "subtree-of-another-tree",
  pattern: "Same Tree at every node (or serialise + string match)",
  topics: ["Tree", "Depth-First Search", "String Matching", "Hash Function", "Binary Tree"],
  companies: ["Amazon", "Meta", "Microsoft", "Google", "Bloomberg", "eBay"],
  gist: "Try Same Tree at every node of the big tree. The follow-up is O(n + m) by serialising both trees with null markers and searching one string in the other.",
  statement: `Is there a node in the tree \`root\` from which everything downward looks **exactly like** the tree \`subRoot\`, in shape and in values? Return \`true\` or \`false\`.`,
  constraints: ["1 ≤ nodes in root ≤ 2000", "1 ≤ nodes in subRoot ≤ 1000", "-10⁴ ≤ Node.val ≤ 10⁴"],
  examples: [
    { input: "root = [3, 4, 5, 1, 2], subRoot = [4, 1, 2]", output: "true" },
    { input: "root = [3, 4, 5, 1, 2, null, null, null, null, 0], subRoot = [4, 1, 2]", output: "false", explain: "The 4 in root has an extra descendant 0, so its subtree isn't identical." },
  ],
  predict: [
    { input: "root = [1, 1], subRoot = [1]", output: "true", why: "The leaf 1 is a full subtree matching [1]; the root 1 isn't, but one match is enough." },
    { input: "root = [12], subRoot = [2]", output: "false", why: "A naive string search without separators would find \"2\" inside \"12\"." },
    { input: "root = [1, 2, 3], subRoot = [1, 2]", output: "false", why: "The root's subtree also contains 3, which subRoot doesn't." },
  ],
  edgeCases: ["Match must include all descendants", "Repeated values (first matching value may not be the right node)", "Multi-digit values (serialisation needs separators)", "subRoot equals the whole tree"],
  hints: [
    "You already know how to tell whether two trees are identical. Where in `root` could `subRoot` start?",
    "Try every node of `root` as a candidate start, and run Same Tree from there. What's the cost?",
    "`isSubtree(r, s)`: if r is null return false; return `same(r, s) || isSubtree(r.left, s) || isSubtree(r.right, s)`. For O(n + m), serialise both with separators and null markers and use a substring search.",
  ],
  approaches: [
    {
      name: "Same Tree at every node",
      idea: "Walk every node of `root`; at each, check whether the tree rooted there is identical to `subRoot`. The identical check stops at the first mismatch, so in practice it's usually fast.",
      complexity: { time: "O(n · m)", space: "O(h)", why: "Up to n starting nodes, each comparison up to m nodes." },
      code: `function isSubtree(root: TreeNode | null, subRoot: TreeNode | null): boolean {
  const same = (a: TreeNode | null, b: TreeNode | null): boolean => {
    if (!a && !b) return true;
    if (!a || !b) return false;
    return a.val === b.val && same(a.left, b.left) && same(a.right, b.right);
  };
  if (!root) return !subRoot;
  return same(root, subRoot) || isSubtree(root.left, subRoot) || isSubtree(root.right, subRoot);
}`,
    },
    {
      name: "Serialise + substring search",
      idea: "Write each tree in preorder with a leading separator on every value and a marker for null (\",3,4,#,#,…\"). A subtree's serialisation is a contiguous block of the bigger tree's serialisation, and the separator stops \"2\" matching inside \"12\". Then do a linear-time string search (KMP).",
      complexity: { time: "O(n + m)", space: "O(n + m)", why: "Serialising is linear; KMP builds its failure table in O(m) and scans in O(n)." },
      code: `function isSubtree(root: TreeNode | null, subRoot: TreeNode | null): boolean {
  const ser = (n: TreeNode | null, out: string[]): void => {
    if (!n) {
      out.push(",#");
      return;
    }
    out.push("," + n.val);
    ser(n.left, out);
    ser(n.right, out);
  };
  const a: string[] = [];
  const b: string[] = [];
  ser(root, a);
  ser(subRoot, b);
  // KMP over tokens, so values never split.
  const fail = new Array<number>(b.length).fill(0);
  for (let i = 1, k = 0; i < b.length; i++) {
    while (k && b[i] !== b[k]) k = fail[k - 1];
    if (b[i] === b[k]) k++;
    fail[i] = k;
  }
  for (let i = 0, k = 0; i < a.length; i++) {
    while (k && a[i] !== b[k]) k = fail[k - 1];
    if (a[i] === b[k]) k++;
    if (k === b.length) return true;
  }
  return false;
}`,
    },
  ],
  complexityTalk: `O(n·m) is the expected first answer and usually acceptable at these sizes (2000 × 1000). The follow-up "can you do better?" wants **O(n + m)**: serialise both trees and do a linear string search.

Two details make serialisation correct: **null markers** (without them, different shapes produce the same string) and a **separator before every value** (without it, \`2\` matches inside \`12\`). Using KMP over tokens rather than characters sidesteps the separator problem entirely. Tree hashing (Merkle-style) is the other O(n + m) idea.`,
  interview: {
    script: `"A subtree means a node plus all its descendants, so subRoot must be identical to the tree rooted at some node. The straightforward approach runs Same Tree from every node of root, which is O(n times m) worst case and O(h) space. To get linear time, I serialise both trees in preorder with null markers and a separator before each value, so shapes can't collide and 2 can't match inside 12. Then subRoot is a subtree exactly when its serialisation appears contiguously in root's, which KMP checks in O(n plus m)."`,
    keywords: [
      { term: "Subtree", meaning: "A node and all its descendants — not a partial match." },
      { term: "Serialisation with null markers", meaning: "Turns a tree into a unique string." },
      { term: "KMP", meaning: "Linear-time substring search using a failure table." },
      { term: "Merkle / tree hashing", meaning: "Hash each subtree from its children; compare hashes." },
    ],
    bonus: ["Give O(n·m) first, then offer O(n + m) unprompted.", "Explain the separator and null-marker pitfalls.", "Mention Merkle hashing as an alternative."],
    mistakes: ["Stopping at the first node whose value matches subRoot's root", "Serialising without nulls or separators", "Using inorder serialisation (not unique)"],
    followUps: [
      { q: "Why preorder and not inorder for serialisation?", a: "Preorder with null markers uniquely determines a tree. Inorder with nulls doesn't, because different shapes can produce the same sequence." },
      { q: "Find all duplicate subtrees?", a: "Serialise each subtree postorder, count serialisations in a map, and report the ones seen twice. O(n) with ids instead of full strings." },
    ],
  },
  starter: `/**
 * class TreeNode {
 *   val: number
 *   left: TreeNode | null
 *   right: TreeNode | null
 * }
 */
function isSubtree(root: TreeNode | null, subRoot: TreeNode | null): boolean {

}`,
  tests: [
    { args: [[3, 4, 5, 1, 2], [4, 1, 2]], expected: true },
    { args: [[3, 4, 5, 1, 2, null, null, null, null, 0], [4, 1, 2]], expected: false, label: "Extra descendant" },
    { args: [[1, 1], [1]], expected: true, label: "Repeated values" },
    { args: [[12], [2]], expected: false, label: "Multi-digit value" },
    { args: [[1, 2, 3], [1, 2]], expected: false, label: "Partial match isn't a subtree" },
    { args: [[1, 2, 3], [1, 2, 3]], expected: true, label: "Whole tree" },
  ],
};

export default note;
