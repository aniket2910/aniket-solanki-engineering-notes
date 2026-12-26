// Merges a private profile pack (answers written as Markdown, experience as JSON) into the tracker
// document. Pure, so it can be tested; scripts/import-me.ts does the reading and writing.

import { isoToday, newId } from '../../tracker/model/empty.ts';
import type { Accomplishment, Answer, Profile, ResumeVersion, Role } from '../../tracker/model/journalTypes.ts';
import type { TrackerData } from '../../tracker/model/types.ts';
import { parseJournal } from '../../tracker/model/validateJournal.ts';

/** What a pack can hold. Accomplishments may name their role by title instead of by id, and `was` an old title. */
export interface MePack {
  profile?: Partial<Profile>;
  /** Updates to roles you already have, matched by title (add new roles in the app). */
  roles?: (Partial<Role> & { title: string })[];
  accomplishments?: (Partial<Accomplishment> & { title: string; roleTitle?: string; was?: string })[];
  answers?: Omit<Answer, 'id'>[];
  /** Finished resumes, matched by version name. */
  resumes?: (Partial<ResumeVersion> & { name: string })[];
}

const key = (s: string) => s.trim().toLowerCase();

export function mergeMe(d: TrackerData, pack: MePack): { data: TrackerData; added: Record<string, number> } {
  const added = { answers: 0, accomplishments: 0 };

  const answers = [...d.answers];
  for (const a of pack.answers ?? []) {
    // The same question can have a generic answer and one per company, so the company is part of the key.
    const i = answers.findIndex((x) => x.topic === a.topic && key(x.question) === key(a.question) && x.applicationId === a.applicationId);
    if (i >= 0) answers[i] = { ...answers[i], ...a };
    else (answers.push({ ...a, id: newId() }), added.answers++);
  }

  const roles = d.roles.map((r) => ({ ...r, ...pack.roles?.find((x) => key(x.title) === key(r.title)) }));
  const roleId = (title?: string) => roles.find((r) => title && key(r.title) === key(title))?.id;
  const raw = [...d.accomplishments];
  // `was` renames an entry: it matches the old title, so the entry is updated instead of duplicated.
  for (const { roleTitle, was, ...a } of pack.accomplishments ?? []) {
    const i = raw.findIndex((x) => key(x.title) === key(a.title) || (!!was && key(x.title) === key(was)));
    const item = { ...(i >= 0 ? raw[i] : { id: newId() }), ...a, roleId: a.roleId ?? roleId(roleTitle) ?? (i >= 0 ? raw[i].roleId : undefined) };
    if (i >= 0) raw[i] = item as Accomplishment;
    else (raw.push(item as Accomplishment), added.accomplishments++);
  }
  const resumes = [...d.resumes];
  for (const r of pack.resumes ?? []) {
    const i = resumes.findIndex((x) => key(x.name) === key(r.name));
    if (i >= 0) resumes[i] = { ...resumes[i], ...r };
    else resumes.unshift({ id: newId(), createdOn: isoToday(), link: '', notes: '', ...r });
  }
  // Run the merged journal through the same validation the app uses, so every field is filled in.
  const journal = parseJournal({ ...d, roles, accomplishments: raw, resumes, profile: { ...d.profile, ...pack.profile }, answers });
  return { data: { ...d, ...journal, onboarded: true }, added };
}
