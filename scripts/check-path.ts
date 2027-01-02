// Checks how the path bar finds a page's place in the app.
// npm run check:path

import assert from 'node:assert/strict';
import { crumbsOf, filterNodes, hasPathBar, nextLevel, type PathNode } from '../src/features/path-bar/path.ts';

const tree: PathNode[] = [
  {
    label: 'Read', to: '/read', children: [
      { label: 'DBMS', to: '/read/dbms', children: [{ label: 'Keys', to: '/read/dbms/keys' }, { label: 'Joins', to: '/read/dbms/joins' }] },
      { label: 'Design', to: '/read/design', children: [{ label: 'Systems', to: '/read/design/systems', children: [{ label: 'Chat', to: '/read/design/systems/chat', group: 'Live' }] }] },
    ],
  },
  { label: 'Plan', to: '/plan', children: [{ label: 'Tests', to: '/plan/tests', match: '/plan/test' }, { label: 'Session', match: '/plan/session' }] },
];
const labels = (path: string) => crumbsOf(path, tree).map((c) => c.node.label);

assert.deepEqual(labels('/read/dbms/keys'), ['Read', 'DBMS', 'Keys']);
assert.deepEqual(labels('/read/design/systems/chat/practice'), ['Read', 'Design', 'Systems', 'Chat'], 'a tab stays under its page');
assert.deepEqual(labels('/read/dbms-extra'), ['Read'], 'a longer name is not the same page');
assert.deepEqual(labels('/plan/test/42'), ['Plan', 'Tests']);
assert.deepEqual(labels('/plan/session/dsa'), ['Plan', 'Session']);
assert.deepEqual(labels('/me'), []);

const keys = crumbsOf('/read/dbms/keys', tree);
assert.deepEqual(keys.map((c) => c.current), [false, false, true]);
assert.deepEqual(keys.map((c) => c.siblings.length), [0, 2, 2]);
assert.equal(crumbsOf('/plan/tests', tree)[1].siblings.length, 1, 'a node without a page is not in the list');
assert.deepEqual(nextLevel(crumbsOf('/read/dbms', tree)).map((n) => n.label), ['Keys', 'Joins']);
assert.deepEqual(nextLevel(keys), []);
assert.deepEqual(filterNodes(tree[0].children![1].children![0].children!, 'live CH').map((n) => n.label), ['Chat']);

assert.deepEqual(['/', '/read', '/read/dbms', '/plan', '/plan/setup', '/track/targets', '/track/app/1', '/me/answers'].map(hasPathBar), [false, false, true, false, true, false, false, false]);
console.log('✔ path bar: every page finds its place');
