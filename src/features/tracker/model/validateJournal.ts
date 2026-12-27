// Validation for the career journal part of the document. Old files without it get empty lists.

import { parseAnswers } from '../../me/model/answers.ts';
import { parseCard } from '../../me/model/card.ts';
import { parseLinks } from '../../me/model/links.ts';
import { QUALITIES } from '../../journey/model/qualities.ts';
import { LANES, WIN_KIND } from './lanes.ts';
import { parsePage } from '../../resume/model/parse.ts';
import type { Accomplishment, Lane, Profile, Quality, ResumeVersion, Role, Story, WinKind } from './journalTypes.ts';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const opt = (v: unknown) => (typeof v === 'string' && v ? v : undefined);

/** Keeps the entries that have an id and the required field, with every other field filled in. */
function list<T>(v: unknown, required: string, shape: (o: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(v)) return [];
  return v.filter((o): o is Record<string, unknown> => isObj(o) && typeof o.id === 'string' && required in o).map(shape);
}

export function parseJournal(input: Record<string, unknown>) {
  const roles: Role[] = list(input.roles, 'company', (o) => ({
    id: str(o.id),
    company: str(o.company),
    title: str(o.title),
    start: str(o.start),
    end: opt(o.end),
    location: str(o.location),
    summary: str(o.summary),
  }));
  const accomplishments: Accomplishment[] = list(input.accomplishments, 'title', (o) => ({
    id: str(o.id),
    kind: typeof o.kind === 'string' && o.kind in WIN_KIND ? (o.kind as WinKind) : 'work',
    year: typeof o.year === 'number' ? o.year : new Date().getFullYear(),
    ...(Number.isInteger(o.month) && Number(o.month) >= 1 && Number(o.month) <= 12 ? { month: Number(o.month) } : {}),
    roleId: opt(o.roleId),
    title: str(o.title),
    situation: str(o.situation),
    action: str(o.action),
    result: str(o.result),
    metric: str(o.metric),
    skills: strings(o.skills),
    lanes: strings(o.lanes).filter((l): l is Lane => l in LANES),
    bullet: str(o.bullet),
    strongest: o.strongest === true,
    ...(Array.isArray(o.qualities) ? { qualities: strings(o.qualities).filter((q): q is Quality => (QUALITIES as string[]).includes(q)) } : {}),
  }));
  const stories: Story[] = list(input.stories, 'title', (o) => ({
    id: str(o.id),
    accomplishmentId: opt(o.accomplishmentId),
    title: str(o.title),
    prompts: strings(o.prompts),
    situation: str(o.situation),
    task: str(o.task),
    action: str(o.action),
    result: str(o.result),
    roundIds: strings(o.roundIds),
  }));
  const resumes: ResumeVersion[] = list(input.resumes, 'name', (o) => {
    const page = parsePage(o.page);
    return {
      id: str(o.id),
      name: str(o.name),
      createdOn: str(o.createdOn),
      targetId: opt(o.targetId),
      link: str(o.link),
      notes: str(o.notes),
      ...(page ? { page } : {}),
    };
  });
  const p = isObj(input.profile) ? input.profile : {};
  const sums = isObj(p.summaries) ? p.summaries : {};
  const profile: Profile = {
    name: str(p.name),
    email: str(p.email),
    phone: str(p.phone),
    location: str(p.location),
    links: parseLinks(p.links),
    summaries: Object.fromEntries(Object.entries(sums).filter(([k, v]) => k in LANES && typeof v === 'string' && v)) as Profile['summaries'],
    skills: strings(p.skills),
    education: strings(p.education),
    ...(parseCard(p.card) ? { card: parseCard(p.card) } : {}),
  };
  return { roles, accomplishments, stories, resumes, profile, answers: parseAnswers(input.answers) };
}
