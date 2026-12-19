// The DSA judge: runs the user's entry against each test and reports what happened.
// Pure functions only, so it runs the same in the Web Worker and in a Node script.

import type { JudgeSpec, Test } from '../../../../content/dsa/judge-spec.ts';
import { matches } from './compare.ts';
import { harnessGlobals } from './nodes.ts';
import { normaliseExpected, prepareArgs, shapeResult } from './prepare.ts';

export type TestResult = {
  label: string;
  input: string;
  expected: string;
  got: string;
  pass: boolean;
  error?: string;
  logs: string[];
  ms: number;
};

function runDesign(Cls: new (...a: unknown[]) => Record<string, (...a: unknown[]) => unknown>, ops: string[], params: unknown[][]) {
  const out: unknown[] = [];
  let obj: Record<string, (...a: unknown[]) => unknown> | null = null;
  ops.forEach((op, i) => {
    if (i === 0) {
      obj = new Cls(...(params[0] ?? []));
      out.push(null);
      return;
    }
    if (typeof obj![op] !== "function") throw new Error(`Your class has no method "${op}".`);
    const v = obj![op](...(params[i] ?? []));
    out.push(v === undefined ? null : v);
  });
  return out;
}

export function runTests(entry: unknown, spec: JudgeSpec, tests: Test[], capture: (logs: string[]) => () => void): TestResult[] {
  return tests.map((t, i) => {
    const logs: string[] = [];
    const release = capture(logs);
    const started = Date.now();
    const base = { label: t.label ?? `Case ${i + 1}`, input: describeInput(spec, t), expected: show(t.expected), logs };
    try {
      let got: unknown;
      if (spec.kind === "class") {
        got = runDesign(entry as never, t.args[0] as string[], t.args[1] as unknown[][]);
      } else {
        const callArgs = prepareArgs(spec, t.args);
        const result = (entry as (...a: unknown[]) => unknown)(...callArgs);
        got = shapeResult(spec, result, callArgs);
      }
      const expected = normaliseExpected(spec, t);
      return { ...base, got: show(got), pass: matches(spec, got, expected, t.args), ms: Date.now() - started };
    } catch (error) {
      return { ...base, got: "", pass: false, error: messageOf(error), ms: Date.now() - started };
    } finally {
      release();
    }
  });
}

export function show(v: unknown): string {
  if (v === undefined) return "undefined";
  try {
    return JSON.stringify(v, (_k, x) => (x === Infinity ? "Infinity" : x === -Infinity ? "-Infinity" : x)) ?? String(v);
  } catch {
    return String(v);
  }
}

function describeInput(spec: JudgeSpec, t: Test): string {
  if (spec.kind === "class") {
    const [ops, params] = t.args as [string[], unknown[][]];
    return ops.map((op, i) => `${op}(${(params[i] ?? []).map(show).join(", ")})`).join(" → ");
  }
  return t.args.map(show).join(", ");
}

function messageOf(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}


/**
 * Evaluates transpiled JS and returns the entry function/class. The code sits inside
 * a block so a note's own `class ListNode` can shadow the harness one without a clash.
 */
export function loadEntry(js: string, entry: string): unknown {
  const names = Object.keys(harnessGlobals);
  const body = `"use strict";\n{\n${js}\n;return typeof ${entry} !== "undefined" ? ${entry} : undefined;\n}`;
  const factory = new Function(...names, body);
  const value = factory(...names.map((n) => harnessGlobals[n as keyof typeof harnessGlobals]));
  if (value === undefined) throw new Error(`Couldn't find \`${entry}\` in your code. Keep the function/class name as given.`);
  return value;
}
