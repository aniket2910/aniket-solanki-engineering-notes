// Reads a schedule such as "R1(A) W2(A) C2 C1" and works out what kind of schedule it is.

export interface Op {
  kind: 'R' | 'W' | 'C';
  tx: number;
  item?: string;
}

export interface Edge {
  from: number;
  to: number;
  why: string;
}

export const show = (o: Op) => (o.kind === 'C' ? `C${o.tx}` : `${o.kind}${o.tx}(${o.item})`);

/** Returns null when the text is not a valid schedule. Missing commits are added at the end. */
export function parseSchedule(text: string): Op[] | null {
  const words = text.toUpperCase().split(/[\s,;]+/).filter(Boolean);
  const ops: Op[] = [];
  for (const w of words) {
    const m = /^(?:([RW])([1-4])\(([A-Z])\)|C([1-4]))$/.exec(w);
    if (!m) return null;
    const tx = Number(m[2] ?? m[4]);
    if (ops.some((o) => o.kind === 'C' && o.tx === tx)) return null; // nothing may follow a commit
    ops.push(m[1] ? { kind: m[1] as 'R' | 'W', tx, item: m[3] } : { kind: 'C', tx });
  }
  if (!ops.length) return null;
  const open = [...new Set(ops.map((o) => o.tx))].filter((tx) => !ops.some((o) => o.kind === 'C' && o.tx === tx));
  return [...ops, ...open.map((tx): Op => ({ kind: 'C', tx }))];
}

/** One edge per pair of transactions with a conflict: same item, different transactions, at least one write. */
export function conflicts(ops: Op[]): Edge[] {
  const edges = new Map<string, Edge>();
  ops.forEach((a, i) => {
    for (const b of ops.slice(i + 1)) {
      if (!a.item || a.item !== b.item || a.tx === b.tx || (a.kind === 'R' && b.kind === 'R')) continue;
      const id = `${a.tx}-${b.tx}`;
      if (!edges.has(id)) edges.set(id, { from: a.tx, to: b.tx, why: `${show(a)} is before ${show(b)}` });
    }
  });
  return [...edges.values()];
}

/** An equal serial order, or null when the graph has a cycle. */
export function serialOrder(ops: Op[]): number[] | null {
  const edges = conflicts(ops);
  let left = [...new Set(ops.map((o) => o.tx))].sort();
  const order: number[] = [];
  while (left.length) {
    const next = left.find((t) => !edges.some((e) => e.to === t && left.includes(e.from)));
    if (next === undefined) return null;
    order.push(next);
    left = left.filter((t) => t !== next);
  }
  return order;
}

export type Safety = 'not recoverable' | 'recoverable' | 'cascadeless' | 'strict';

/** How safe the schedule is if a transaction fails, from the weakest type to the strongest. */
export function safety(ops: Op[]): Safety {
  const commitAt = (tx: number) => ops.findIndex((o) => o.kind === 'C' && o.tx === tx);
  let result: Safety = 'strict';
  const lower = (to: Safety) => {
    const rank: Safety[] = ['not recoverable', 'recoverable', 'cascadeless', 'strict'];
    if (rank.indexOf(to) < rank.indexOf(result)) result = to;
  };
  ops.forEach((o, i) => {
    if (!o.item) return;
    const earlier = ops.slice(0, i).filter((w) => w.kind === 'W' && w.item === o.item);
    if (earlier.some((w) => w.tx !== o.tx && commitAt(w.tx) > i)) lower('cascadeless');
    const source = earlier.at(-1);
    if (o.kind !== 'R' || !source || source.tx === o.tx || commitAt(source.tx) < i) return;
    lower(commitAt(source.tx) < commitAt(o.tx) ? 'recoverable' : 'not recoverable');
  });
  return result;
}
