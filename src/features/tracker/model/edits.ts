// Every change to the tracker, as a pure function from one document to the next.
// The client store applies them; the check script tests them in Node.

import { currentYear, emptyTracker, isoToday, newId } from './empty.ts';
import { ROUND_KIND } from './rounds.ts';
import { STATUS } from './status.ts';
import type { Application, Fit, Round, Status, Target, TrackerData, TrackerFilter } from './types.ts';

type Edit = (d: TrackerData) => TrackerData;

const stamp = (a: Application): Application => ({ ...a, updatedAt: new Date().toISOString() });
const event = (kind: 'created' | 'status' | 'note' | 'round', text: string, on = isoToday()) => ({ id: newId(), on, kind, text });

/** First run: mark it done, and add the first target for this year when one was named. */
export const onboard = (title: string, year = currentYear()): Edit => (d) => {
  const next = { ...d, onboarded: true };
  if (!title.trim()) return next;
  const t: Target = { id: newId(), year, title: title.trim(), currency: 'INR', locations: [], workModes: [], sizes: [], stack: [], cultureWants: [], dealBreakers: [], mustHaves: [], notes: '' };
  return { ...next, targets: [...d.targets, t] };
};

export const saveTarget = (t: Target): Edit => (d) => {
  const exists = d.targets.some((x) => x.id === t.id);
  return { ...d, onboarded: true, targets: exists ? d.targets.map((x) => (x.id === t.id ? t : x)) : [...d.targets, t] };
};

/** Applications that pointed at the target stay, just without a target. */
export const removeTarget = (id: string): Edit => (d) => ({
  ...d,
  targets: d.targets.filter((t) => t.id !== id),
  applications: d.applications.map((a) => (a.targetId === id ? { ...a, targetId: undefined } : a)),
});

export const saveApplication = (a: Application): Edit => (d) => {
  const old = d.applications.find((x) => x.id === a.id);
  if (!old) {
    const created = { ...stamp(a), events: [event('created', `Added (${STATUS[a.status].label})`, a.appliedOn ?? isoToday())] };
    return { ...d, onboarded: true, applications: [...d.applications, created] };
  }
  const moved = old.status !== a.status ? [...a.events, event('status', `${STATUS[old.status].label} → ${STATUS[a.status].label}`)] : a.events;
  return { ...d, applications: d.applications.map((x) => (x.id === a.id ? stamp({ ...a, events: moved }) : x)) };
};

const patchApp = (id: string, change: (a: Application) => Application): Edit => (d) => ({
  ...d,
  applications: d.applications.map((a) => (a.id === id ? stamp(change(a)) : a)),
});

/** The latest round that has happened, by name, for "rejected after interview" when none is said. */
export const lastRoundName = (a: Application, today = isoToday()) => {
  const r = a.rounds.filter((x) => x.on <= today).sort((x, y) => x.on.localeCompare(y.on)).at(-1);
  return r ? r.title || ROUND_KIND[r.kind] : '';
};

/** Moving to a new status logs it on the timeline. "Rejected after interview" keeps the round it ended at, by default the latest one logged. */
export const setStatus = (id: string, status: Status, said = ''): Edit =>
  patchApp(id, (a) => {
    const round = said.trim() || (status === 'rejected-after-interview' ? lastRoundName(a) : '');
    if (a.status === status && a.endedAtRound === round) return a;
    const where = status === 'rejected-after-interview' && round ? ` at ${round}` : '';
    const text = `${STATUS[a.status].label} → ${STATUS[status].label}${where}`;
    const appliedOn = a.appliedOn ?? (status !== 'wishlist' ? isoToday() : undefined);
    return { ...a, status, appliedOn, endedAtRound: status === 'rejected-after-interview' ? round : '', events: [...a.events, event('status', text)] };
  });

/** Puts one application back exactly as it was (undo after a board move). */
export const restoreApp = (old: Application): Edit => (d) => ({ ...d, applications: d.applications.map((a) => (a.id === old.id ? old : a)) });

export const addNote = (id: string, text: string, on = isoToday()): Edit =>
  patchApp(id, (a) => ({ ...a, events: [...a.events, event('note', text.trim(), on)] }));

export const removeEvent = (id: string, eventId: string): Edit =>
  patchApp(id, (a) => ({ ...a, events: a.events.filter((e) => e.id !== eventId) }));

/** Adds or updates a round. A new round, and a round's result, are logged on the timeline. */
export const saveRound = (appId: string, r: Round): Edit =>
  patchApp(appId, (a) => {
    const old = a.rounds.find((x) => x.id === r.id);
    const name = `${ROUND_KIND[r.kind]} round${r.title ? ` (${r.title})` : ''}`;
    const logs = !old ? [event('round', name, r.on)] : old.outcome !== r.outcome && r.outcome !== 'pending' ? [event('round', `${name}: ${r.outcome}`)] : [];
    const rounds = old ? a.rounds.map((x) => (x.id === r.id ? r : x)) : [...a.rounds, r];
    return { ...a, rounds: rounds.sort((x, y) => x.on.localeCompare(y.on)), events: [...a.events, ...logs] };
  });

export const removeRound = (appId: string, roundId: string): Edit =>
  patchApp(appId, (a) => ({ ...a, rounds: a.rounds.filter((r) => r.id !== roundId) }));

export const setFitOverride = (id: string, fit: Fit | undefined): Edit => patchApp(id, (a) => ({ ...a, fitOverride: fit }));

/** Deletes an application and the answers you tailored for it. */
export const removeApplication = (id: string): Edit => (d) => ({
  ...d,
  applications: d.applications.filter((a) => a.id !== id),
  answers: d.answers.filter((a) => a.applicationId !== id),
});

export const savePreset = (name: string, filter: TrackerFilter): Edit => (d) => ({
  ...d,
  presets: [...d.presets.filter((p) => p.name !== name), { id: newId(), name, filter }],
});

export const removePreset = (id: string): Edit => (d) => ({ ...d, presets: d.presets.filter((p) => p.id !== id) });

/** Settings → Start over. */
export const resetAll = (): Edit => (d) => ({ ...emptyTracker(), rev: d.rev });

export const setGhostDays = (days: number): Edit => (d) => ({ ...d, ghostAfterDays: Math.max(1, Math.round(days)) });
