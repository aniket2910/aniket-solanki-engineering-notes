// Interview mode: which interview is next, and which items matter most for it. Questions candidates
// reported for that round come first, then what you struggled with before, then your own answers
// written for that company.

import { bestMatch, indexFor, wordsOf } from '../../search/match.ts';
import { kindOf } from '../../tracker/model/roundPlan.ts';
import { ROUND_KIND } from '../../tracker/model/rounds.ts';
import type { RoundKind } from '../../tracker/model/roundTypes.ts';
import { STATUS } from '../../tracker/model/status.ts';
import type { Application } from '../../tracker/model/types.ts';
import { addDays } from '../../dsa/progress/dates.ts';
import { slugify } from '../../../shared/lib/slugify.ts';
import type { Interview, PlanItem, Reason, Track } from './types.ts';

/** Interview mode starts this many days before. */
export const FOCUS_DAYS = 7;

export type Upcoming = Interview & { fromTrack: boolean };

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const appOf = (iv: Interview, apps: Application[]) =>
  apps.find((a) => a.id === iv.applicationId) ?? apps.find((a) => sameName(a.company, iv.company) && !STATUS[a.status].closed);

/** Every interview from today on: dated rounds in Track, and the ones added here. */
export function interviewsAhead(added: Interview[], apps: Application[], today: string): Upcoming[] {
  const tracked = apps.flatMap((a) =>
    a.rounds
      .filter((r) => r.outcome === 'pending' && r.on >= today)
      .map((r): Upcoming => ({ id: r.id, company: a.company, kind: r.kind, on: r.on, applicationId: a.id, fromTrack: true })),
  );
  const own = added.filter((i) => i.on >= today && !tracked.some((t) => t.on === i.on && sameName(t.company, i.company)));
  return [...tracked, ...own.map((i) => ({ ...i, fromTrack: false }))].sort((a, b) => a.on.localeCompare(b.on));
}

export const nextFocus = (ahead: Upcoming[], today: string) => ahead.find((i) => i.on <= addDays(today, FOCUS_DAYS));
export const focusLabel = (i: Interview) => `${i.company} · ${ROUND_KIND[i.kind]}`;

export interface Boost {
  item: PlanItem;
  reason: Reason;
}

const TRACK_OF: Record<RoundKind, Track> = { dsa: 'dsa', 'system-design': 'design', frontend: 'theory', 'take-home': 'theory', behavioural: 'speaking', 'hiring-manager': 'speaking', screen: 'speaking', other: 'theory' };

/** A reported question no note covers. Text after an arrow is what the prep says a good answer has. */
function asked(iv: Interview, app: Application, text: string): PlanItem {
  const [title, ...rest] = text.split(/\s*→\s*/);
  const track = TRACK_OF[iv.kind];
  const minutes = track === 'design' ? 30 : track === 'dsa' ? 20 : 8;
  return { id: `asked:${app.id}:${slugify(title).slice(0, 60)}`, title, subtitle: `${iv.company} question`, to: `/track/app/${app.id}`, track, subject: 'asked', group: `asked/${app.id}`, kind: 'asked', minutes, fullMinutes: minutes, order: 0, answer: rest.join('\n\n') };
}

/** The most focused page that covers every word of a topic: "sharding" finds the database scaling page. */
function pageAbout(catalog: PlanItem[]) {
  const pages = catalog.flatMap((item) => (item.about ? [{ item, title: wordsOf(item.title), words: wordsOf(item.about) }] : []));
  return (text: string): PlanItem | undefined => {
    const want = wordsOf(text);
    if (!want.some((w) => w.length > 5)) return undefined; // "lag" or "key" alone says too little
    const inTitle = (p: (typeof pages)[number]) => want.filter((w) => p.title.includes(w)).length;
    return pages.filter((p) => inTitle(p) > 0 && want.every((w) => p.words.includes(w))).sort((a, b) => inTitle(b) - inTitle(a) || a.words.length - b.words.length)[0]?.item;
  };
}

export function boosts(iv: Interview, apps: Application[], catalog: PlanItem[]): Boost[] {
  const app = appOf(iv, apps);
  const index = indexFor(catalog.flatMap((item) => [item.title, ...(item.also ?? [])].map((title) => ({ item, title, subtitle: '', to: '', group: '' }))));
  const find = (text: string) => bestMatch(index, text)?.item;
  const page = pageAbout(catalog);
  const out: Boost[] = [];

  for (const round of app?.prep?.rounds ?? []) {
    if (!app || kindOf(round) !== iv.kind) continue;
    for (const q of round.questions) {
      const reported = !!q.url || /\breported\b/i.test(q.text);
      out.push({ item: find(q.text) ?? asked(iv, app, q.text), reason: reported ? 'reported' : 'likely' });
    }
  }
  const rounds = apps.flatMap((a) => a.rounds).sort((a, b) => b.on.localeCompare(a.on));
  const missed = rounds.flatMap((r) => [...r.questions.filter((q) => q.went === 'weak').map((q) => q.text), ...(r.review?.revise ?? []).flatMap((x) => x.what.split(/[:,.;()]|\bversus\b/))]);
  for (const text of missed) {
    for (const item of [find(text), page(text)]) if (item) out.push({ item, reason: 'missed' });
  }
  if (app) for (const item of catalog) if (item.group === `answers/${app.id}`) out.push({ item, reason: 'yours' });

  const seen = new Set<string>();
  const first: Reason[] = ['reported', 'likely', 'missed', 'yours'];
  return out.sort((a, b) => first.indexOf(a.reason) - first.indexOf(b.reason)).filter((b) => !seen.has(b.item.id) && seen.add(b.item.id));
}
