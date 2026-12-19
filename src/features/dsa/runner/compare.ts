// Grades an answer: exact, order-free, any-of, or a validity check for problems with many right answers.

import type { JudgeSpec } from '../../../../content/dsa/judge-spec.ts';

export function matches(spec: JudgeSpec, got: unknown, expected: unknown, args: unknown[]): boolean {
  const mode = spec.compare ?? "exact";
  if (mode === "anyOf") return (expected as unknown[]).some((e) => deepEqual(got, e));
  if (mode === "unordered") return deepEqual(sortOuter(got), sortOuter(expected));
  if (mode === "unorderedDeep") return deepEqual(sortOuter(sortInner(got)), sortOuter(sortInner(expected)));
  if (mode === "topoOrder") return isTopoOrder(got, args[0] as number, args[1] as number[][]);
  if (mode === "reorganized") return isReorganized(got, args[0] as string, expected as string);
  return deepEqual(got, expected);
}

function sortInner(v: unknown): unknown {
  if (!Array.isArray(v)) return v;
  return v.map((x) => (Array.isArray(x) ? [...x].sort(cmp) : x));
}

function sortOuter(v: unknown): unknown {
  return Array.isArray(v) ? [...v].sort(cmp) : v;
}

function cmp(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

function isTopoOrder(got: unknown, n: number, adj: number[][]): boolean {
  if (!Array.isArray(got) || got.length !== n || new Set(got).size !== n) return false;
  const pos = new Map(got.map((v, i) => [v, i]));
  return adj.every((ns, u) => ns.every((v) => (pos.get(u) ?? -1) < (pos.get(v) ?? -1)));
}

function isReorganized(got: unknown, input: string, expected: string): boolean {
  if (expected === "") return got === "";
  if (typeof got !== "string" || got.length !== input.length) return false;
  if ([...got].sort().join("") !== [...input].sort().join("")) return false;
  for (let i = 1; i < got.length; i++) if (got[i] === got[i - 1]) return false;
  return true;
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 1e-5;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => deepEqual((a as never)[k], (b as never)[k]));
}
