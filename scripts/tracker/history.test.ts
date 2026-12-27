import assert from 'node:assert/strict';
import { emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { emptyHistory, MAX_STEPS, record, travel } from '../../src/features/tracker/model/history.ts';
import { blankResume, removeResume, saveResume } from '../../src/features/tracker/model/journal.ts';
import { test } from './harness.ts';

const orbit = { ...blankResume(), name: 'Orbit' };
const full = { ...saveResume(orbit)(emptyTracker()), rev: 4 };

test('a deleted resume comes back with undo and goes again with redo', () => {
  const gone = { ...removeResume(orbit.id)(full), rev: 5 };
  const back = travel(record(emptyHistory(), full, 'Deleted Orbit'), gone, 'undo')!;
  assert.deepEqual(back.data.resumes, [orbit]);
  assert.equal(back.data.rev, 5, 'the current revision is kept, so the save is accepted');
  assert.equal(back.label, 'Deleted Orbit');
  const again = travel(back.history, { ...back.data, rev: 6 }, 'redo')!;
  assert.deepEqual([again.data.resumes.length, again.data.rev, again.label], [0, 6, 'Deleted Orbit']);
  assert.equal(travel(again.history, again.data, 'undo')!.data.resumes.length, 1);
});

test('undo stops at the start, a new change ends redo, and the history has a limit', () => {
  assert.equal(travel(emptyHistory(), full, 'undo'), undefined);
  const back = travel(record(emptyHistory(), emptyTracker()), full, 'undo')!;
  assert.equal(travel(record(back.history, back.data), full, 'redo'), undefined);
  let h = emptyHistory();
  for (let i = 0; i < MAX_STEPS + 20; i++) h = record(h, full);
  assert.equal(h.past.length, MAX_STEPS);
});
