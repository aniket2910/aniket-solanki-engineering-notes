// Cleans leads into shape: on the server for what the model returned, in the app for what was stored.

import { httpUrl, isObj, num, oneOf, str, strs, type Obj } from '../../tracker/model/aiParse.ts';
import { SLUG, type Board, type BoardKind } from './boards.ts';
import { asAvoid, emptyAvoid, REASONS } from './learn.ts';
import { TIME } from './daily.ts';
import type { CompanyType, Daily, Focus, HideReason, Lead, LeadStatus, LinkState, RunNote, ScoutDoc, Stability } from './types.ts';

const TYPES: CompanyType[] = ['product', 'gcc', 'service'];
const MODES = ['remote', 'hybrid', 'onsite'] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const day = (v: unknown) => (DAY.test(str(v, 10)) ? str(v, 10) : undefined);
const plain = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
export const companyKey = (name: string) => plain(name).replace(/ (inc|ltd|limited|pvt ltd|private limited|technologies|labs|india)$/, '');
export const leadId = (company: string, role: string) => `${companyKey(company)}|${plain(role)}`;

const years = (v: unknown) => (typeof v === 'number' && v >= 0 && v <= 40 ? v : undefined);
const rating = (v: unknown) => (typeof v === 'number' && v >= 1 && v <= 5 ? Math.round(v * 10) / 10 : undefined);

/** Yearly pay. Indian postings speak in lakhs, so a small INR number such as 28 means 28,00,000. */
function pay(v: unknown, currency: string) {
  const n = typeof v === 'number' && v > 0 ? v : undefined;
  return n === undefined ? undefined : num(currency === 'INR' && n < 1000 ? n * 100_000 : n);
}

/** Either { "text": true } as stored, or [{ item, answer }] as the model gives it. */
function answers(v: unknown): Record<string, boolean> {
  const rows = Array.isArray(v) ? v.filter(isObj).map((x) => [str(x.item, 200), x.answer === 'yes' ? true : x.answer === 'no' ? false : undefined] as const) : isObj(v) ? Object.entries(v) : [];
  return Object.fromEntries(rows.filter((r): r is [string, boolean] => !!r[0] && typeof r[1] === 'boolean'));
}

export function asLead(v: unknown, today: string, currency = 'INR'): Lead | undefined {
  if (!isObj(v)) return undefined;
  const [company, role, url] = [str(v.company, 120), str(v.role, 160), httpUrl(v.url)];
  if (!company || !role || !url) return undefined;
  const cur = str(v.currency, 8) || currency;
  const [a, b] = [pay(v.salaryMin, cur), pay(v.salaryMax, cur)];
  return {
    id: leadId(company, role),
    company,
    role,
    url,
    link: oneOf<LinkState>(v.link, ['live']) ?? 'unknown',
    location: str(v.location, 160).replace(/\bbangalore\b/gi, 'Bengaluru'), // so it matches a target that says Bengaluru
    workMode: oneOf(v.workMode, MODES),
    companyType: oneOf(v.companyType, TYPES),
    currency: cur,
    salaryMin: a !== undefined && b !== undefined ? Math.min(a, b) : a,
    salaryMax: a !== undefined && b !== undefined ? Math.max(a, b) : b,
    payStated: v.payStated === true,
    paySource: str(v.paySource, 80),
    rating: rating(v.rating),
    ratingSource: str(v.ratingSource, 60),
    stack: strs(v.stack, 16),
    minYears: years(v.minYears),
    stability: oneOf<Stability>(v.stability, ['steady', 'watch']),
    stabilityNote: str(v.stabilityNote, 300),
    culture: str(v.culture, 400),
    cultureMet: strs(v.cultureMet, 8),
    mustHaves: answers(v.mustHaves),
    dealBreakers: answers(v.dealBreakers),
    why: str(v.why, 400),
    concern: str(v.concern, 400),
    postedOn: day(v.postedOn),
    foundOn: day(v.foundOn) ?? today,
    foundRun: str(v.foundRun, 80) || undefined,
    seenOn: day(v.seenOn) ?? today,
    closedOn: day(v.closedOn),
    payWas: isObj(v.payWas) && day(v.payWas.on) ? { min: num(v.payWas.min), max: num(v.payWas.max), on: day(v.payWas.on)! } : undefined,
    board: str(v.board, 100) || undefined,
    source: str(v.source, 40) || undefined,
    status: oneOf<LeadStatus>(v.status, ['saved', 'hidden']) ?? 'new',
    hiddenFor: v.status === 'hidden' ? oneOf(v.hiddenFor, Object.keys(REASONS) as HideReason[]) : undefined,
    appId: str(v.appId, 80) || undefined,
  };
}

export const asLeads = (v: unknown, today: string, currency?: string) =>
  (Array.isArray(v) ? v : []).flatMap((x) => asLead(x, today, currency) ?? []);

function asFocus(v: unknown): Focus | null {
  if (!isObj(v)) return null;
  const modes = (Array.isArray(v.workModes) ? v.workModes : []).flatMap((m) => oneOf(m, MODES) ?? []);
  return { skills: strs(v.skills, 30), locations: strs(v.locations, 12), workModes: modes, salaryMin: num(v.salaryMin), cultureWants: strs(v.cultureWants), maxYears: years(v.maxYears) };
}

const asRun = (v: Obj): RunNote => ({ id: str(v.id, 80), at: str(v.at, 40), by: str(v.by, 80), found: num(v.found) ?? 0, fresh: num(v.fresh) ?? 0, closed: num(v.closed) ?? 0, paid: num(v.paid) ?? 0, rev: num(v.rev) ?? 0 });

const KINDS: BoardKind[] = ['greenhouse', 'lever', 'ashby', 'smartrecruiters'];
function asBoard(v: Obj): Board[] {
  const [kind, slug] = [oneOf(v.kind, KINDS), str(v.slug, 80)];
  return kind && SLUG.test(slug) ? [{ kind, slug, name: str(v.name, 80) || slug, type: oneOf(v.type, TYPES) }] : [];
}

const asDaily = (v: unknown): Daily | null => (isObj(v) && TIME.test(str(v.at)) ? { at: str(v.at), lastOn: day(v.lastOn) ?? '' } : null);

export const emptyScout = (): ScoutDoc => ({ focus: null, leads: [], runs: [], boards: [], removed: [], daily: null, avoid: emptyAvoid(), ignored: [] });

export function parseScout(v: unknown): ScoutDoc | null {
  if (!isObj(v)) return null;
  const today = new Date().toISOString().slice(0, 10);
  const rows = (x: unknown) => (Array.isArray(x) ? x.filter(isObj) : []);
  return { focus: asFocus(v.focus), leads: asLeads(v.leads, today), runs: rows(v.runs).map(asRun).slice(0, 60), boards: rows(v.boards).flatMap(asBoard).slice(0, 300), removed: strs(v.removed, 300), daily: asDaily(v.daily), avoid: asAvoid(v.avoid), ignored: strs(v.ignored, 200) };
}
