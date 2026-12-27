// Tests the tracker's logic in plain Node: fit verdicts, status changes, ghost detection, rounds,
// insights, import validation, the file API (including the refused stale write), AI and voice.

import { tests } from './tracker/harness.ts';
import './tracker/model.test.ts';
import './tracker/rounds.test.ts';
import './tracker/journal.test.ts';
import './tracker/api.test.ts';
import './tracker/ai.test.ts';
import './tracker/aiApi.test.ts';
import './tracker/voice.test.ts';
import './tracker/assistant.test.ts';
import './tracker/debrief.test.ts';
import './tracker/prep.test.ts';
import './tracker/resume.test.ts';
import './tracker/resumePage.test.ts';
import './tracker/history.test.ts';
import './tracker/me.test.ts';
import './tracker/memory.test.ts';
import './tracker/offer.test.ts';
import './tracker/pg.test.ts';
import './tracker/scout.test.ts';
import './tracker/scoutBoards.test.ts';
import './tracker/scoutDaily.test.ts';
import './tracker/scoutDecide.test.ts';
import './tracker/scoutSites.test.ts';
import './plan/plan.test.ts';
import './plan/focus.test.ts';
import './plan/tests.test.ts';
import './journey/journey.test.ts';
import './activity/activity.test.ts';

let failed = 0;
for (const [name, fn] of tests) {
  try {
    await fn();
  } catch (err) {
    failed++;
    console.error(`✖ ${name}\n  ${err instanceof Error ? err.message : String(err)}`);
  }
}
if (failed) process.exit(1);
console.log(`✔ tracker: ${tests.length} checks passed`);
