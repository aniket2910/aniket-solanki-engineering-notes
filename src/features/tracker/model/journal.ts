// Career journal: blank records and every change, as pure functions on the document.

import { isoToday, newId } from './empty.ts';
import type { ResumePage } from '../../resume/model/types.ts';
import type { Accomplishment, Profile, Quality, ResumeVersion, Role, Story } from './journalTypes.ts';
import type { TrackerData } from './types.ts';

type Edit = (d: TrackerData) => TrackerData;
type WithId = { id: string };

const upsert = <T extends WithId>(list: T[], item: T) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);

export const blankRole = (): Role => ({ id: newId(), company: '', title: '', start: isoToday().slice(0, 7), location: '', summary: '' });

export const blankAccomplishment = (year: number, roleId?: string): Accomplishment => ({
  id: newId(),
  kind: 'work',
  year,
  roleId,
  title: '',
  situation: '',
  action: '',
  result: '',
  metric: '',
  skills: [],
  lanes: [],
  bullet: '',
  strongest: false,
});

export const blankResume = (targetId?: string): ResumeVersion => ({ id: newId(), name: '', createdOn: isoToday(), targetId, link: '', notes: '' });

/** A story starts as the accomplishment's situation, action and result; the task is yours to add. */
export const storyFrom = (a?: Accomplishment): Story => ({
  id: newId(),
  accomplishmentId: a?.id,
  title: a?.title ?? '',
  prompts: [],
  situation: a?.situation ?? '',
  task: '',
  action: a?.action ?? '',
  result: [a?.result, a?.metric].filter(Boolean).join(' '),
  roundIds: [],
});

export const saveRole = (r: Role): Edit => (d) => ({ ...d, onboarded: true, roles: upsert(d.roles, r).sort((a, b) => b.start.localeCompare(a.start)) });

/** Accomplishments under the role stay, without a role. */
export const removeRole = (id: string): Edit => (d) => ({
  ...d,
  roles: d.roles.filter((r) => r.id !== id),
  accomplishments: d.accomplishments.map((a) => (a.roleId === id ? { ...a, roleId: undefined } : a)),
});

export const saveAccomplishment = (a: Accomplishment): Edit => (d) => ({ ...d, onboarded: true, accomplishments: upsert(d.accomplishments, a) });

/** Stories built on it stay, unlinked. */
export const removeAccomplishment = (id: string): Edit => (d) => ({
  ...d,
  accomplishments: d.accomplishments.filter((a) => a.id !== id),
  stories: d.stories.map((s) => (s.accomplishmentId === id ? { ...s, accomplishmentId: undefined } : s)),
});

export const toggleStrongest = (id: string): Edit => (d) => ({
  ...d,
  accomplishments: d.accomplishments.map((a) => (a.id === id ? { ...a, strongest: !a.strongest } : a)),
});

/** What entries show about you, for several entries at once. */
export const saveQualities = (by: Record<string, Quality[]>): Edit => (d) => ({
  ...d,
  accomplishments: d.accomplishments.map((a) => (by[a.id] ? { ...a, qualities: by[a.id] } : a)),
});

export const saveStory = (s: Story): Edit => (d) => ({ ...d, stories: upsert(d.stories, s) });
export const removeStory = (id: string): Edit => (d) => ({ ...d, stories: d.stories.filter((s) => s.id !== id) });

/** Marks a story as told (or not) in a round. */
export const toggleStoryRound = (storyId: string, roundId: string): Edit => (d) => ({
  ...d,
  stories: d.stories.map((s) =>
    s.id !== storyId ? s : { ...s, roundIds: s.roundIds.includes(roundId) ? s.roundIds.filter((r) => r !== roundId) : [...s.roundIds, roundId] },
  ),
});

export const saveResume = (r: ResumeVersion): Edit => (d) => ({ ...d, resumes: upsert(d.resumes, r).sort((a, b) => b.createdOn.localeCompare(a.createdOn)) });
/** Saves an edit to the page alone, so a rename made elsewhere is kept. */
export const saveResumePage = (id: string, page: ResumePage): Edit => (d) => ({ ...d, resumes: d.resumes.map((r) => (r.id === id ? { ...r, page } : r)) });
export const removeResume = (id: string): Edit => (d) => ({ ...d, resumes: d.resumes.filter((r) => r.id !== id) });

/** Blank link rows left in the form are dropped; a link with no text shows its address. */
export const saveProfile = (profile: Profile): Edit => (d) => ({
  ...d,
  profile: { ...profile, links: profile.links.filter((l) => l.url.trim()).map((l) => ({ url: l.url.trim(), label: l.label.trim() || l.url.trim() })) },
});
