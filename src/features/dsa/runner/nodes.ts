// LeetCode's node classes and hidden APIs, provided to the user's code as globals.

export class ListNode {
  val: number;
  next: ListNode | null;
  constructor(val?: number, next?: ListNode | null) {
    this.val = val === undefined ? 0 : val;
    this.next = next === undefined ? null : next;
  }
}

export class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
  next: TreeNode | null = null;
  constructor(val?: number, left?: TreeNode | null, right?: TreeNode | null) {
    this.val = val === undefined ? 0 : val;
    this.left = left === undefined ? null : left;
    this.right = right === undefined ? null : right;
  }
}

/** LeetCode's graph node (Clone Graph) and next-pointer node share this shape. */
export class GraphNode {
  val: number;
  neighbors: GraphNode[];
  constructor(val?: number, neighbors?: GraphNode[]) {
    this.val = val === undefined ? 0 : val;
    this.neighbors = neighbors === undefined ? [] : neighbors;
  }
}

// LeetCode's "hidden API" problems call a function they don't define. The harness
// provides it, answering for whatever the current test case set.
export const hidden = { pick: 0, bad: 0, calls: 0 };

function guess(num: number): number {
  hidden.calls++;
  return num > hidden.pick ? -1 : num < hidden.pick ? 1 : 0;
}

function isBadVersion(version: number): boolean {
  hidden.calls++;
  return version >= hidden.bad;
}

export const harnessGlobals = { ListNode, TreeNode, _Node: GraphNode, Node: GraphNode, guess, isBadVersion };

export type AnyNode = { val: unknown; next?: AnyNode | null; left?: AnyNode | null; right?: AnyNode | null };
