import type { ItemProgress, Rating } from '../../src/features/dsa/progress/types.ts';
import type { PlanGroup, PlanItem, PlanSettings, Track } from '../../src/features/plan/model/types.ts';

export const item = (id: string, group: string, track: Track, over: Partial<PlanItem> = {}): PlanItem => ({
  id, title: id, subtitle: '', to: '/', track, subject: track, group, kind: track === 'dsa' ? 'problem' : 'question', minutes: 4, fullMinutes: 25, order: 0, answer: '', ...over,
});

export const group = (id: string, track: Track, n: number, order = 0): PlanGroup => ({
  id, title: id, subject: track, track, order, items: Array.from({ length: n }, (_, i) => item(`${id}-${i}`, id, track)),
});

export const settings: PlanSettings = { start: '2027-01-01', days: 20, wake: '07:00', sleep: '23:30', morning: 120, lunch: 30, dinner: 30, free: 60, jobs: 60, study: 540, subjects: [] };

export const rated = (last: Rating, lastDay: string, dueDay: string): ItemProgress => ({ reviews: 1, last, lastDay, dueDay, interval: 1, solved: false, peeked: false });

export const everything = () => [
  ...['arrays', 'trees', 'graphs', 'dp'].map((g, i) => group(g, 'dsa', 40, i)),
  group('closures', 'theory', 60), group('hooks', 'theory', 60, 1),
  group('storage', 'design', 30), group('stories', 'speaking', 20),
];
