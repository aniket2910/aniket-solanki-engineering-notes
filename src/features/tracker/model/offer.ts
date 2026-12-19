// I7: an offer with its figures. Pay is yearly, in the target's currency: base, a yearly bonus and
// stock a year make the total; a joining bonus is paid once and kept apart.

import { isoToday, newId } from './empty.ts';
import { STATUS } from './status.ts';
import type { Application, Target, TrackerData } from './types.ts';

export type Decision = 'pending' | 'negotiating' | 'accepted' | 'declined';
export const DECISION: Record<Decision, string> = { pending: 'Deciding', negotiating: 'Negotiating', accepted: 'Accepted', declined: 'Declined' };

export interface Offer {
  currency: string;
  base?: number;
  bonus?: number;
  /** Stock or ESOPs, valued per year. */
  stock?: number;
  /** Paid once, on joining. */
  joining?: number;
  receivedOn?: string;
  /** Reply by. */
  deadline?: string;
  joinOn?: string;
  decision: Decision;
  notes: string;
}

export const blankOffer = (currency = 'INR'): Offer => ({ currency, decision: 'pending', notes: '', receivedOn: isoToday() });

/** Base plus yearly bonus plus stock a year; nothing without a base. */
export const offerTotal = (o: Offer): number | undefined => (o.base ? o.base + (o.bonus ?? 0) + (o.stock ?? 0) : undefined);

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : undefined);
const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

export function asOffer(v: unknown): Offer | undefined {
  if (!isObj(v)) return undefined;
  return {
    currency: typeof v.currency === 'string' && /^[A-Z]{3}$/.test(v.currency) ? v.currency : 'INR',
    base: num(v.base),
    bonus: num(v.bonus),
    stock: num(v.stock),
    joining: num(v.joining),
    receivedOn: day(v.receivedOn),
    deadline: day(v.deadline),
    joinOn: day(v.joinOn),
    decision: typeof v.decision === 'string' && v.decision in DECISION ? (v.decision as Decision) : 'pending',
    notes: typeof v.notes === 'string' ? v.notes.slice(0, 2000) : '',
  };
}

/** Short money for timeline lines; the UI has its own formatter with the same rules. */
const short = (n: number, c: string) => (c === 'INR' ? `₹${+(n / 100_000).toFixed(1)}L` : `${Math.round(n / 1000)}k ${c}`);

/** The figures in a line: "₹36L base, ₹40L a year in all". */
export function offerLine(o: Offer): string {
  const total = offerTotal(o);
  return o.base ? `${short(o.base, o.currency)} base${total && total !== o.base ? `, ${short(total, o.currency)} a year in all` : ''}` : '';
}

/** What was said, over the offer already saved: figures not mentioned are kept. */
export function offerFrom(old: Offer | undefined, said: Partial<Pick<Offer, 'base' | 'bonus' | 'stock' | 'joining' | 'deadline' | 'decision'>>, currency = 'INR'): Offer {
  const o = old ?? blankOffer(currency);
  return { ...o, base: said.base ?? o.base, bonus: said.bonus ?? o.bonus, stock: said.stock ?? o.stock, joining: said.joining ?? o.joining, deadline: said.deadline ?? o.deadline, decision: said.decision ?? o.decision };
}

/** What changed, for the timeline: new figures, or a new decision. */
function change(old: Offer | undefined, o: Offer): string {
  const total = offerTotal(o);
  const figures = offerLine(o);
  if (!old) return `Offer${figures ? `: ${figures}` : ' received'}`;
  if (old.decision !== o.decision) return `Offer ${DECISION[o.decision].toLowerCase()}${figures ? ` (${figures})` : ''}`;
  if (offerTotal(old) !== total || old.joining !== o.joining) return `Offer revised${figures ? `: ${figures}` : ''}`;
  return '';
}

/** Saves the offer. An application that was not at Offer yet moves there; the timeline says what changed. */
export const setOffer = (id: string, o: Offer, on = isoToday()) => (d: TrackerData): TrackerData => ({
  ...d,
  applications: d.applications.map((a) => {
    if (a.id !== id) return a;
    const events = [...a.events];
    if (a.status !== 'offer') events.push({ id: newId(), on, kind: 'status', text: `${STATUS[a.status].label} → ${STATUS.offer.label}` });
    const text = change(a.offer, o);
    if (text) events.push({ id: newId(), on, kind: 'status', text });
    return { ...a, status: 'offer', endedAtRound: '', offer: o, events, updatedAt: new Date().toISOString() };
  }),
});

export type PayVerdict = { tone: 'good' | 'warn' | 'bad'; text: string };

/** The offer against what the target asked for: above the ideal, at the floor, or below it. */
export function payVerdict(o: Offer, t?: Target): PayVerdict | undefined {
  const total = offerTotal(o);
  if (!total || !t || t.currency !== o.currency || (!t.salaryMin && !t.salaryIdeal)) return undefined;
  if (t.salaryIdeal && total >= t.salaryIdeal) return { tone: 'good', text: `At or above your ideal of ${short(t.salaryIdeal, t.currency)}` };
  if (t.salaryMin && total < t.salaryMin) return { tone: 'bad', text: `${short(t.salaryMin - total, t.currency)} under your floor of ${short(t.salaryMin, t.currency)}` };
  return { tone: 'warn', text: t.salaryIdeal ? `Meets your floor, ${short(t.salaryIdeal - total, t.currency)} short of your ideal` : 'Meets your floor' };
}

/** Every offer in a set of applications, best total first. */
export function offersOf(apps: Application[]) {
  return apps
    .filter((a): a is Application & { offer: Offer } => !!a.offer)
    .map((a) => ({ app: a, offer: a.offer, total: offerTotal(a.offer) }))
    .sort((x, y) => (y.total ?? 0) - (x.total ?? 0));
}
