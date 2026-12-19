// LeetCode's input conventions: a list is an array, a tree its level-order array with nulls,
// a graph a 1-indexed adjacency list. Converts both ways.

import { GraphNode, ListNode, TreeNode, type AnyNode } from './nodes.ts';

export function toList(values: unknown): ListNode | null {
  if (!Array.isArray(values)) return null;
  const dummy = new ListNode();
  let tail = dummy;
  for (const v of values) tail = tail.next = new ListNode(v as number);
  return dummy.next;
}

export function fromList(head: AnyNode | null | undefined): unknown[] {
  const out: unknown[] = [];
  const seen = new Set<AnyNode>();
  for (let n = head; n; n = n.next) {
    if (seen.has(n)) throw new Error("The returned list has a cycle.");
    seen.add(n);
    out.push(n.val);
  }
  return out;
}

export function toTree(values: unknown): TreeNode | null {
  if (!Array.isArray(values) || !values.length || values[0] === null) return null;
  const root = new TreeNode(values[0] as number);
  const queue = [root];
  let i = 1;
  while (queue.length && i < values.length) {
    const node = queue.shift()!;
    if (i < values.length && values[i] !== null) queue.push((node.left = new TreeNode(values[i] as number)));
    i++;
    if (i < values.length && values[i] !== null) queue.push((node.right = new TreeNode(values[i] as number)));
    i++;
  }
  return root;
}

export function fromTree(root: AnyNode | null | undefined): unknown[] {
  const out: unknown[] = [];
  const queue: (AnyNode | null | undefined)[] = [root];
  while (queue.length) {
    const n = queue.shift();
    if (!n) {
      out.push(null);
      continue;
    }
    out.push(n.val);
    queue.push(n.left ?? null, n.right ?? null);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

export function findInTree(root: AnyNode | null, val: unknown): AnyNode | null {
  if (!root) return null;
  if (root.val === val) return root;
  return findInTree(root.left ?? null, val) ?? findInTree(root.right ?? null, val);
}

/** [[2,4],[1,3],[2,4],[1,3]] (1-indexed neighbours) → node 1. */
export function toGraph(adj: unknown): GraphNode | null {
  if (!Array.isArray(adj) || !adj.length) return null;
  const nodes = adj.map((_, i) => new GraphNode(i + 1));
  adj.forEach((ns: number[], i) => (nodes[i].neighbors = ns.map((n) => nodes[n - 1])));
  return nodes[0];
}

export function fromGraph(start: GraphNode | null, original: GraphNode | null): unknown {
  if (!start) return [];
  const byVal = new Map<number, GraphNode>();
  const stack = [start];
  const originals = new Set<GraphNode>();
  for (const s = [original]; s.length; ) {
    const n = s.pop();
    if (!n || originals.has(n)) continue;
    originals.add(n);
    s.push(...n.neighbors);
  }
  while (stack.length) {
    const n = stack.pop()!;
    if (byVal.has(n.val)) continue;
    if (originals.has(n)) throw new Error(`Node ${n.val} is the original node, not a copy.`);
    byVal.set(n.val, n);
    stack.push(...n.neighbors);
  }
  return [...byVal.keys()].sort((a, b) => a - b).map((v) => byVal.get(v)!.neighbors.map((n) => n.val));
}

export function nextPointers(root: AnyNode | null): unknown[] {
  const out: unknown[] = [];
  for (let level = root; level; level = level.left ?? null) {
    for (let n: AnyNode | null | undefined = level; n; n = n.next) out.push(n.val);
    out.push("#");
  }
  return out;
}
