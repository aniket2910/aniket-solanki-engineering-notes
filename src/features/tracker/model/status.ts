import type { Application, Source, Status } from './types.ts';

/** Matches the design system's badge tones. */
export type StatusTone = 'neutral' | 'accent' | 'warn' | 'info' | 'danger' | 'faint';

export const STATUS: Record<Status, { label: string; tone: StatusTone; closed: boolean }> = {
  wishlist: { label: 'Wishlist', tone: 'faint', closed: false },
  applied: { label: 'Applied', tone: 'neutral', closed: false },
  screening: { label: 'Screening', tone: 'info', closed: false },
  interviewing: { label: 'Interviewing', tone: 'warn', closed: false },
  offer: { label: 'Offer', tone: 'accent', closed: false },
  'rejected-no-interview': { label: 'Rejected, no interview', tone: 'danger', closed: true },
  'rejected-after-interview': { label: 'Rejected after interview', tone: 'danger', closed: true },
  withdrawn: { label: 'Withdrawn', tone: 'faint', closed: true },
  ghosted: { label: 'Ghosted', tone: 'faint', closed: true },
};

export const ALL_STATUSES = Object.keys(STATUS) as Status[];

/** Board columns, left to right. Every ending shares the last column. */
export const COLUMNS: { id: string; label: string; statuses: Status[] }[] = [
  { id: 'wishlist', label: 'Wishlist', statuses: ['wishlist'] },
  { id: 'applied', label: 'Applied', statuses: ['applied'] },
  { id: 'screening', label: 'Screening', statuses: ['screening'] },
  { id: 'interviewing', label: 'Interviewing', statuses: ['interviewing'] },
  { id: 'offer', label: 'Offer', statuses: ['offer'] },
  { id: 'closed', label: 'Closed', statuses: ['rejected-no-interview', 'rejected-after-interview', 'withdrawn', 'ghosted'] },
];

/** The quick filters at the top of the board. */
export const STAGES: { id: string; label: string; match: (s: Status) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'applied', label: 'Applied', match: (s) => s !== 'wishlist' },
  { id: 'active', label: 'In progress', match: (s) => !STATUS[s].closed && s !== 'wishlist' },
  { id: 'interviewing', label: 'Interviewing', match: (s) => s === 'screening' || s === 'interviewing' },
  { id: 'offer', label: 'Offers', match: (s) => s === 'offer' },
  { id: 'rejected-no-interview', label: 'Rejected, no interview', match: (s) => s === 'rejected-no-interview' },
  { id: 'rejected-after-interview', label: 'Rejected after interview', match: (s) => s === 'rejected-after-interview' },
  { id: 'closed', label: 'Closed', match: (s) => STATUS[s].closed },
];

export const SOURCES: Record<Source, string> = {
  referral: 'Referral',
  linkedin: 'LinkedIn',
  'career-page': 'Career page',
  recruiter: 'Recruiter reached out',
  'job-board': 'Job board',
  other: 'Other',
};

const DAY = 86_400_000;

/** Applied, no word since, and older than the threshold: worth marking as ghosted. */
export function looksGhosted(app: Application, afterDays: number, today: string): boolean {
  if (app.status !== 'applied' || !app.appliedOn) return false;
  const lastWord = app.events.filter((e) => e.kind === 'status').map((e) => e.on).sort().at(-1) ?? app.appliedOn;
  const since = lastWord > app.appliedOn ? lastWord : app.appliedOn;
  return (Date.parse(today) - Date.parse(since)) / DAY >= afterDays;
}

export function statusText(app: Application): string {
  const { label } = STATUS[app.status];
  return app.status === 'rejected-after-interview' && app.endedAtRound ? `${label} (${app.endedAtRound})` : label;
}
