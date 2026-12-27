// Builds one day. For each track, in order: what the coming interview needs, what is due again, what
// you have not covered yet (weakest topics first, three topics mixed so you have to recognise the
// pattern), and then weak items that are not due yet, until the time runs out.

import type { RoundKind } from '../../tracker/model/roundTypes.ts';
import { addDays, today as todayIso } from '../../dsa/progress/dates.ts';
import { isWeak, rank } from '../../dsa/progress/levels.ts';
import type { Boost } from './focus.ts';
import { byNeed, mixed } from './order.ts';
import { TRACKS, trackMinutes } from './shares.ts';
import type { DayPlan, PlanGroup, PlanItem, PlannedItem, PlanSettings, PlanState, Progress, Reason, Track } from './types.ts';

export interface BuildInput {
  groups: PlanGroup[];
  progress: Progress;
  settings: PlanSettings;
  levels: PlanState['levels'];
  today?: string;
  round?: RoundKind;
  boosts?: Boost[];
  /** Topics missed in this week's tests. */
  missed?: string[];
  /** Today's test. Its time comes out of the DSA session. */
  test?: DayPlan['test'];
  /** Already done today: kept in the plan, and its time is taken off. */
  done?: PlannedItem[];
}

const MIXED = 3;
/** Uncovered items per day, as a multiple of the even pace: finishing early leaves room for repeats. */
const AHEAD = 2;
/** The most of a session that due items may take, so new ones always get the rest. */
export const REPEATS = 0.5;

export const endDay = (s: PlanSettings) => addDays(s.start, s.days - 1);
export const daysLeft = (s: PlanSettings, today: string) => Math.max(1, s.days - Math.max(0, Math.round((Date.parse(today) - Date.parse(s.start)) / 86_400_000)));

/** A weak item needs the full work-through; a known or new one only the answer said aloud. */
export const minutesFor = (item: PlanItem, progress: Progress) => (isWeak(progress[item.id]?.last) ? item.fullMinutes : item.minutes);

function fillTrack(track: Track, budget: number, input: BuildInput, used: Set<string>): PlannedItem[] {
  const { progress, settings, boosts = [], round, today = todayIso() } = input;
  const groups = byNeed(input.groups.filter((g) => g.track === track), progress, input.levels, input.missed);
  const all = groups.flatMap((g) => g.items);
  const out: PlannedItem[] = [];
  let left = budget;

  const take = (items: { item: PlanItem; reason: Reason }[], limit = Infinity, count = Infinity) => {
    let [room, n] = [Math.min(left, limit), 0];
    for (const { item, reason } of items) {
      if (n >= count) break;
      if (used.has(item.id) || progress[item.id]?.lastDay === today) continue;
      // A question reported for this very round deserves one full attempt before the day.
      const minutes = reason === 'reported' && !progress[item.id]?.reviews ? item.fullMinutes : minutesFor(item, progress);
      if (minutes > room) continue;
      used.add(item.id);
      out.push({ id: item.id, track, reason, minutes });
      [room, left, n] = [room - minutes, left - minutes, n + 1];
    }
  };
  const as = (reason: Reason) => (item: PlanItem) => ({ item, reason });
  const seen = (i: PlanItem) => !!progress[i.id]?.reviews;
  const dueDay = (i: PlanItem) => progress[i.id]?.dueDay ?? '9999';
  const soonest = (items: PlanItem[]) => [...items].sort((a, b) => rank(progress[a.id].last ?? 'good') - rank(progress[b.id].last ?? 'good') || dueDay(a).localeCompare(dueDay(b)));

  const settled = (i: PlanItem) => seen(i) && !isWeak(progress[i.id].last) && dueDay(i) > today;
  take(boosts.filter((b) => b.item.track === track && !settled(b.item)), budget * 0.7);
  // One full design a day: a new one first, else one that is due again.
  const systems = all.filter((i) => i.kind === 'system');
  const designs = [...systems.filter((i) => !seen(i)), ...soonest(systems.filter((i) => seen(i) && dueDay(i) <= today))];
  if (budget >= 90) take(designs.map(as('practice')), Infinity, 1);
  const rest = all.filter((i) => i.kind !== 'system');
  take(soonest(rest.filter((i) => seen(i) && dueDay(i) <= today)).map(as('due')), budget * (round ? 0.3 : REPEATS));

  const fresh = groups.map((g) => g.items.filter((i) => i.kind !== 'system' && !seen(i)));
  const quota = Math.ceil((fresh.flat().length / daysLeft(settings, today)) * AHEAD);
  // Before an interview, one from every topic rather than three topics in depth.
  take(mixed(fresh, round ? fresh.length : MIXED).map(as('new')), Infinity, round ? Infinity : quota);
  take(soonest(rest.filter((i) => seen(i) && isWeak(progress[i.id].last))).map(as('weak')));

  // Time to spare: work through the harder new items in full instead of only saying the answer.
  const byItem = new Map(all.map((i) => [i.id, i]));
  const extra = (p: PlannedItem) => (byItem.get(p.id)?.fullMinutes ?? p.minutes) - p.minutes;
  for (const p of out.filter((x) => x.reason === 'new').sort((a, b) => extra(b) - extra(a))) {
    if (extra(p) > left) continue;
    left -= extra(p);
    p.minutes += extra(p);
  }
  return out;
}

export function buildDay(input: BuildInput, basis: string, focus?: string): DayPlan {
  const { groups, settings, round, boosts = [], done = [], test, today = todayIso() } = input;
  const minutes = trackMinutes(settings.study, groups, round);
  const used = new Set(done.map((d) => d.id));
  const items = TRACKS.flatMap((t) => {
    const mine = done.filter((d) => d.track === t);
    const spent = mine.reduce((sum, d) => sum + d.minutes, t === 'dsa' ? (test?.block ?? 0) : 0);
    return [...mine, ...fillTrack(t, Math.max(0, minutes[t] - spent), input, used)];
  });
  const extras = boosts.filter((b) => b.item.kind === 'asked' && used.has(b.item.id)).map((b) => b.item);
  return { on: today, basis, ...(focus ? { focus } : {}), ...(test ? { test } : {}), items, extras };
}
