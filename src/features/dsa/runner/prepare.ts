// Turns a test's raw arguments into real call arguments, and the return value back into JSON.

import type { ArgKind, JudgeSpec, Test } from '../../../../content/dsa/judge-spec.ts';
import { hidden, ListNode, type AnyNode, type GraphNode } from './nodes.ts';
import { findInTree, fromGraph, fromList, fromTree, nextPointers, toGraph, toList, toTree } from './shapes.ts';

const convert = (kind: ArgKind | undefined, v: unknown) =>
  kind === "list" ? toList(v) : kind === "tree" ? toTree(v) : kind === "graph" ? toGraph(v) : v;

export function prepareArgs(spec: JudgeSpec, raw: unknown[]): unknown[] {
  const args = structuredClone(raw);
  switch (spec.prepare) {
    case "cycleList": {
      const [values, pos] = args as [number[], number];
      const head = toList(values);
      if (head && pos >= 0) {
        let tail = head;
        let target: ListNode | null = null;
        for (let i = 0, n: ListNode | null = head; n; n = n.next, i++) {
          if (i === pos) target = n;
          tail = n;
        }
        tail.next = target;
      }
      return [head];
    }
    case "intersection": {
      const [, listA, listB, skipA, skipB] = args as [number, number[], number[], number, number];
      const headA = toList(listA.slice(0, skipA));
      const headB = toList(listB.slice(0, skipB));
      const shared = toList(listA.slice(skipA));
      const tailOf = (h: ListNode | null) => {
        while (h && h.next) h = h.next;
        return h;
      };
      if (headA) tailOf(headA)!.next = shared;
      if (headB) tailOf(headB)!.next = shared;
      return [headA ?? shared, headB ?? shared];
    }
    case "treeNodes": {
      const [rootArr, p, q] = args;
      const root = toTree(rootArr);
      return [root, findInTree(root, p), findInTree(root, q)];
    }
    case "spread":
      return args;
    case "guessGame":
      hidden.pick = args[1] as number;
      return [args[0]];
    case "badVersion":
      hidden.bad = args[1] as number;
      return [args[0]];
    default:
      return args.map((v, i) => convert(spec.args?.[i], v));
  }
}

export function shapeResult(spec: JudgeSpec, result: unknown, callArgs: unknown[]): unknown {
  const r = spec.returns ?? "value";
  if (r === "list") return fromList(result as AnyNode);
  if (r === "tree") return fromTree(result as AnyNode);
  if (r === "nodeVal") return result == null ? null : (result as AnyNode).val;
  if (r === "nextPointers") return nextPointers(result as AnyNode);
  if (r === "graph") return fromGraph(result as GraphNode, callArgs[0] as GraphNode);
  if (typeof r === "object" && "inplace" in r) return callArgs[r.inplace];
  if (typeof r === "object" && "inplacePrefix" in r) {
    const k = result as number;
    return { k, prefix: (callArgs[r.inplacePrefix] as unknown[]).slice(0, k) };
  }
  return result === undefined ? null : result;
}


export function normaliseExpected(spec: JudgeSpec, t: Test): unknown {
  const r = spec.returns;
  if (typeof r === "object" && "inplacePrefix" in r && Array.isArray(t.expected)) {
    const [k, arr] = t.expected as [number, unknown[]];
    return { k, prefix: arr.slice(0, k) };
  }
  return t.expected;
}
