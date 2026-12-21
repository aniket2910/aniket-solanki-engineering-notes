// The professional card: a premium, shareable summary of you (name, role, stack, links). Its
// settings are saved with your profile, so the web and desktop apps show the same card.

import type { Profile, Role } from '../../tracker/model/journalTypes.ts';
import { toGroups } from './skills.ts';

export type Finish = 'graphite' | 'aurora' | 'ivory';

export interface CardPrefs {
  finish: Finish;
  /** The line under your name; empty uses your latest role. */
  headline: string;
  /** The skills on the front, in order; empty picks the first of each skill group. */
  stack: string[];
}

export const FINISHES: { id: Finish; name: string; blurb: string }[] = [
  { id: 'graphite', name: 'Graphite', blurb: 'Brushed dark metal with a cool sheen.' },
  { id: 'aurora', name: 'Aurora', blurb: 'Deep green light, like the app icon.' },
  { id: 'ivory', name: 'Ivory', blurb: 'Warm paper with a fine gold line.' },
];

export const defaultCard = (): CardPrefs => ({ finish: 'graphite', headline: '', stack: [] });

export function parseCard(v: unknown): CardPrefs | undefined {
  if (typeof v !== 'object' || v === null) return undefined;
  const c = v as Partial<CardPrefs>;
  return {
    finish: FINISHES.some((f) => f.id === c.finish) ? (c.finish as Finish) : 'graphite',
    headline: typeof c.headline === 'string' ? c.headline : '',
    stack: Array.isArray(c.stack) ? c.stack.filter((s): s is string => typeof s === 'string').slice(0, 8) : [],
  };
}

/** Every skill you have, for choosing the card's stack. */
export const allSkills = (p: Profile) => [...new Set(toGroups(p.skills).flatMap((g) => g.items))];

/** "3.5+ years" from your first role's start to your last role's end (or today). */
export function experience(roles: Role[], today = new Date()): string {
  const months = (ym: string) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;
  const starts = roles.map((r) => r.start).filter((s) => /^\d{4}-\d{2}/.test(s));
  if (!starts.length) return '';
  const ends = roles.map((r) => r.end || `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`);
  const span = Math.max(...ends.map(months)) - Math.min(...starts.map(months));
  const years = Math.floor((span / 12) * 2) / 2;
  return years >= 1 ? `${years}+ years` : `${span} months`;
}

export interface CardData {
  name: string;
  initials: string;
  headline: string;
  company: string;
  location: string;
  years: string;
  stack: string[];
  email: string;
  links: { label: string; url: string }[];
  /** The first sentence of your summary, for the back. */
  line: string;
}

export function cardData(p: Profile, roles: Role[], c: CardPrefs): CardData {
  const latest = [...roles].sort((a, b) => b.start.localeCompare(a.start))[0];
  const groups = toGroups(p.skills);
  const summary = p.summaries.fullstack || Object.values(p.summaries)[0] || '';
  return {
    name: p.name || 'Your name',
    initials: (p.name || 'You').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join(''),
    headline: c.headline.trim() || latest?.title || 'Software Engineer',
    company: latest?.company ?? '',
    location: p.location,
    years: experience(roles),
    stack: c.stack.length ? c.stack : groups.map((g) => g.items[0]).filter((s): s is string => !!s).slice(0, 6),
    email: p.email,
    links: p.links,
    line: summary.split(/(?<=\.)\s/)[0] ?? '',
  };
}
