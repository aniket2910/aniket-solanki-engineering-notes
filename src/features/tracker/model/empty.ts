import type { Application, Facts, Profile, Round, Target, TrackerData, TrackerFilter } from './types.ts';

export const isoToday = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export const currentYear = () => new Date().getFullYear();

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return isoToday(d);
}

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** What a fresh clone starts with: nothing. */
export const blankProfile = (): Profile => ({ name: '', email: '', phone: '', location: '', links: [], summaries: {}, skills: [], education: [] });

export const emptyTracker = (): TrackerData => ({
  version: 1,
  rev: 0,
  onboarded: false,
  targets: [],
  applications: [],
  presets: [],
  roles: [],
  accomplishments: [],
  stories: [],
  resumes: [],
  profile: blankProfile(),
  answers: [],
  reads: [],
  ghostAfterDays: 21,
});

export const emptyFilter = (): TrackerFilter => ({ stage: 'all', targetId: 'all', fit: 'all', month: 'all', source: 'all', query: '' });

export const emptyFacts = (): Facts => ({ location: '', stack: [], mustHaves: {}, dealBreakers: {} });

export const blankTarget = (year = currentYear()): Target => ({
  id: newId(),
  year,
  title: '',
  currency: 'INR',
  locations: [],
  workModes: [],
  sizes: [],
  stack: [],
  cultureWants: [],
  dealBreakers: [],
  mustHaves: [],
  notes: '',
});

export const blankApplication = (targetId?: string): Application => {
  const now = new Date().toISOString();
  return {
    id: newId(),
    targetId,
    company: '',
    role: '',
    source: 'linkedin',
    jdUrl: '',
    jdText: '',
    resume: '',
    appliedOn: isoToday(),
    status: 'applied',
    endedAtRound: '',
    nextAction: '',
    facts: emptyFacts(),
    notes: '',
    rounds: [],
    events: [],
    createdAt: now,
    updatedAt: now,
  };
};

export const blankRound = (): Round => ({
  id: newId(),
  kind: 'screen',
  title: '',
  on: isoToday(),
  time: '',
  interviewer: '',
  questions: [],
  outcome: 'pending',
  feedback: '',
  reflection: '',
});
