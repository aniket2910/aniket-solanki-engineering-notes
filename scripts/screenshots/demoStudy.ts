// Made-up study data for the screenshots: a plan in its second week, revision progress, two finished
// tests and two coding accounts of a fictional person. It is written only to the throwaway database
// capture.mjs creates, and the accounts count as just synced, so no real profile is ever read.

import { sheet } from '../../content/dsa/sheet.ts';
import { stateStore } from '../../server/state.ts';
import type { ActivityState, Item } from '../../src/features/activity/model/types.ts';
import { addDays, today as todayIso } from '../../src/features/dsa/progress/dates.ts';
import type { DayLog, ItemProgress, Rating } from '../../src/features/dsa/progress/types.ts';
import { defaultSettings, emptyPlan } from '../../src/features/plan/model/state.ts';
import type { DsaTest, TestProblem } from '../../src/features/plan/model/testTypes.ts';

const today = todayIso();
const at = (back: number) => addDays(today, -back);

/** The same numbers on every run, so the pictures only change when the app does. */
let seed = 11;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

/** Busy weeks and quiet weeks: a wave, some luck, and always active in the last six days. */
function activeDays(most: number, share: number) {
  const days: Record<string, number> = {};
  for (let back = 330; back >= 0; back--) {
    const mood = 0.5 + 0.5 * Math.sin(back / 17);
    if (back < 6 || random() < share * mood) days[at(back)] = 1 + Math.floor(random() * most * (0.4 + mood));
  }
  return days;
}

const PROBLEMS: [string, string, string[]][] = [
  ['Two Sum', 'Easy', ['Array', 'Hash Table']],
  ['Merge Intervals', 'Medium', ['Array', 'Sorting']],
  ['Number of Islands', 'Medium', ['Graph']],
  ['Trapping Rain Water', 'Hard', ['Two Pointers']],
  ['LRU Cache', 'Medium', ['Design']],
];
const CHANGES: [string, string][] = [
  ['Add a retry with backoff to the sync job', 'asha-rao/pocket-ledger'],
  ['Fix the focus order in the date picker', 'asha-rao/pocket-ledger'],
  ['Cache the route list', 'asha-rao/bus-times'],
];

const items: Item[] = [
  ...PROBLEMS.map(([title, level, tags], i): Item => ({ id: `lc-${i}`, site: 'leetcode', on: at(Math.floor(i / 2)), kind: 'problem', title, level, tags, url: 'https://example.com' })),
  ...CHANGES.map(([title, where], i): Item => ({ id: `gh-${i}`, site: 'github', on: at(i), kind: 'change', title, where, url: 'https://example.com' })),
];

const now = new Date().toISOString();
const activity: ActivityState = {
  version: 1,
  accounts: [{ site: 'github', user: 'asha-rao', syncedAt: now }, { site: 'leetcode', user: 'asha_rao', syncedAt: now }],
  days: { github: activeDays(6, 0.55), leetcode: activeDays(4, 0.7) },
  items,
  stats: {
    leetcode: {
      solved: { total: 214, easy: 82, medium: 113, hard: 19 },
      topics: [{ name: 'Array', count: 96 }, { name: 'Hash Table', count: 48 }, { name: 'String', count: 41 }, { name: 'Two Pointers', count: 33 }, { name: 'Dynamic Programming', count: 27 }, { name: 'Graph', count: 18 }],
    },
  },
};

const RATINGS: Rating[] = ['good', 'shaky', 'good', 'easy', 'again', 'good'];
const revised = sheet.filter((s) => s.num <= 4).flatMap((s) => s.items.map((i) => ({ slug: i.slug, group: `dsa/${s.num}` })));
const progressItems: Record<string, ItemProgress> = {};
const days: Record<string, DayLog> = {};
revised.slice(0, 34).forEach(({ slug }, i) => {
  const lastDay = at(1 + (i % 11));
  progressItems[`dsa:${slug}`] = { reviews: 1 + (i % 3), last: RATINGS[i % 6], lastDay, dueDay: addDays(lastDay, 2 + (i % 9)), interval: 2 + (i % 9), solved: i % 4 !== 0, peeked: false };
  days[lastDay] = { review: (days[lastDay]?.review ?? 0) + 2, solve: 1 };
});

function test(id: string, kind: DsaTest['kind'], back: number, minutes: number, solved: boolean[]): DsaTest {
  const startedAt = new Date(`${at(back)}T10:00:00`).getTime();
  const problems = solved.map((ok, i): TestProblem => ({
    id: `dsa:${revised[back + i * 5].slug}`,
    group: revised[back + i * 5].group,
    role: i === solved.length - 1 ? 'next' : 'covered',
    ...(ok ? { result: 'solved', where: 'app', seconds: 840 + i * 900 } : { stuck: 'better' }),
    rated: ok ? 'good' : 'shaky',
  }));
  return { id, kind, minutes, startedAt, finishedAt: startedAt + (minutes - 6) * 60_000, finishedOn: at(back), problems, questions: [] };
}

const levels: Record<string, Rating> = Object.fromEntries(sheet.map((s, i) => [`dsa/${s.num}`, (['good', 'shaky', 'shaky', 'again'] as const)[Math.min(3, Math.floor(i / 3))]]));
const subjects = ['dsa', 'javascript', 'react', 'node', 'system-design', 'low-level-design', 'interview-communication'];
const plan = {
  ...emptyPlan(),
  settings: { ...defaultSettings(at(9), subjects), study: 300 },
  levels,
  interviews: [{ id: 'demo', company: 'Quill & Co', kind: 'dsa' as const, on: today }],
  tests: { [at(4)]: test(at(4), 'contest', 4, 60, [true, true, true]), [at(6)]: test(at(6), 'weekly', 6, 90, [true, false, true, false]) },
};

const save = async (key: string, data: unknown) => stateStore().then(async (s) => s.write(key, data, (await s.read(key)).rev));
await save('activity', activity);
await save('dsa-progress', { version: 1, items: progressItems, days, drafts: {} });
await save('study-plan', plan);
console.log('✔ Made-up study data written for the screenshots.');
process.exit(0);
