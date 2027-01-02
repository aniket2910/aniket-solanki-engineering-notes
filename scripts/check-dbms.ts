// Checks the rules behind the DBMS explainers, and that every widget a note uses exists.
// npm run check:dbms

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { crashSteps } from '../src/features/system-design/widgets/dbms/crash.ts';
import { customers, orders } from '../src/features/system-design/widgets/dbms/data.ts';
import { happens } from '../src/features/system-design/widgets/dbms/isolation.ts';
import { closure, join, keyKind, rankRows, type Dependency } from '../src/features/system-design/widgets/dbms/logic.ts';
import { indexPages, KEYS, LEAVES, leafOf, scanPages } from '../src/features/system-design/widgets/dbms/pages.ts';
import { conflicts, parseSchedule, safety, serialOrder } from '../src/features/system-design/widgets/dbms/schedule.ts';
import { algebra, sqlOrder } from '../src/features/system-design/widgets/dbms/steps.ts';

const size = (type: Parameters<typeof join>[0]) => join(type, customers, orders, 0, 1).length;
assert.deepEqual([size('inner'), size('left'), size('right'), size('full'), size('cross')], [5, 6, 6, 7, 24]);

const ranks = rankRows(orders, 3);
assert.deepEqual(ranks.map((r) => r.rowNumber), [1, 2, 3, 4, 5, 6]);
assert.deepEqual(ranks.map((r) => r.rank), [1, 2, 2, 4, 5, 6]);
assert.deepEqual(ranks.map((r) => r.denseRank), [1, 2, 2, 3, 4, 5]);
assert.deepEqual(rankRows(orders, 3, 2).map((r) => r.rowNumber), [1, 1, 2, 3, 4, 5]);

const rules: Dependency[] = [['a,b', 'c'], ['a', 'd'], ['d', 'e']];
const all = ['a', 'b', 'c', 'd', 'e'];
assert.deepEqual([...closure(['a'], rules).known].sort(), ['a', 'd', 'e']);
assert.equal(keyKind(['a'], all, rules), 'none');
assert.equal(keyKind(['a', 'b'], all, rules), 'candidate');
assert.equal(keyKind(['a', 'b', 'd'], all, rules), 'super');

const read = (text: string) => parseSchedule(text)!;
assert.equal(serialOrder(read('R1(A) R2(A) W1(A) W2(A)')), null);
assert.deepEqual(serialOrder(read('W2(A) R1(A)')), [2, 1]);
assert.deepEqual(conflicts(read('R1(A) R2(A) W1(B)')), []);
assert.equal(safety(read('W1(A) R2(A) C2 C1')), 'not recoverable');
assert.equal(safety(read('W1(A) R2(A) C1 C2')), 'recoverable');
assert.equal(safety(read('W1(A) W2(A) C1 C2')), 'cascadeless');
assert.equal(safety(read('W1(A) C1 R2(A) W2(A) C2')), 'strict');
assert.equal(parseSchedule('C1 R1(A)'), null);
assert.equal(parseSchedule('hello'), null);

assert.ok(happens('lost', 'rc') && !happens('lost', 'rr') && happens('skew', 'rr') && !happens('skew', 's'));
assert.ok(KEYS.every((k) => LEAVES[leafOf(k)].includes(k)));
assert.deepEqual([scanPages(10_000_000), indexPages(10_000_000)], [100_000, 4]);
assert.deepEqual(sqlOrder.at(-1)!.tables[0].rows, [['Asha', 650]]);
assert.deepEqual(algebra.at(-1)!.tables[0].rows, [['Asha'], ['Meera']]);

const total = (steps: (typeof crashSteps)['none']) => steps.at(-1)!.tables.at(-1)!.rows.reduce((sum, r) => sum + Number(r[1]), 0);
assert.deepEqual([total(crashSteps.before), total(crashSteps.after), total(crashSteps.none), total(crashSteps.without)], [700, 700, 700, 600]);

const notes = new URL('../content/questions/dbms/', import.meta.url);
const registry = readFileSync(new URL('../src/features/system-design/widgets/dbms/registry.ts', import.meta.url), 'utf8');
const known = new Set([...registry.matchAll(/'(db-[a-z-]+)':/g)].map((m) => m[1]));
const used = new Set(readdirSync(notes).flatMap((f) => [...readFileSync(new URL(f, notes), 'utf8').matchAll(/^```widget\n(.+)\n```/gm)].map((m) => m[1])));
assert.deepEqual([...used].sort(), [...known].sort(), 'widgets in the notes and in the registry differ');
console.log(`✔ DBMS explainers: rules are right, and all ${used.size} are used in the notes`);
