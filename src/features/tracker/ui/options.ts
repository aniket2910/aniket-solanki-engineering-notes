import { ROUND_KIND, TOPIC, WENT } from '../model/rounds.ts';
import { ALL_STATUSES, SOURCES, STATUS } from '../model/status.ts';
import type { CompanySize, RoundKind, Source, Status, Topic, Went, WorkMode } from '../model/types.ts';

export const WORK_MODES: { value: WorkMode; label: string }[] = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'onsite', label: 'Onsite' },
];

export const SIZES: { value: CompanySize; label: string }[] = [
  { value: 'startup', label: 'Startup' },
  { value: 'scaleup', label: 'Scale-up' },
  { value: 'enterprise', label: 'Enterprise' },
];

export const SOURCE_OPTIONS = (Object.keys(SOURCES) as Source[]).map((s) => ({ value: s, label: SOURCES[s] }));
export const STATUS_OPTIONS = ALL_STATUSES.map((s: Status) => ({ value: s, label: STATUS[s].label }));
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'SGD', 'AED', 'CAD', 'AUD'].map((c) => ({ value: c, label: c }));

/** Salary in short form: 3,200,000 INR → "32L", 180,000 USD → "180k". */
export function money(n: number | undefined, currency: string): string {
  if (n === undefined) return '';
  if (currency === 'INR') return n >= 100_000 ? `₹${+(n / 100_000).toFixed(1)}L` : `₹${n.toLocaleString('en-IN')}`;
  return n >= 1000 ? `${+(n / 1000).toFixed(0)}k ${currency}` : `${n} ${currency}`;
}

export const range = (min: number | undefined, max: number | undefined, currency: string) =>
  min !== undefined && max !== undefined ? `${money(min, currency)} – ${money(max, currency)}` : money(min ?? max, currency);

export const shortDate = (iso?: string) =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';

export const KIND_OPTIONS = (Object.keys(ROUND_KIND) as RoundKind[]).map((k) => ({ value: k, label: ROUND_KIND[k] }));
export const TOPIC_OPTIONS = (Object.keys(TOPIC) as Topic[]).map((t) => ({ value: t, label: TOPIC[t] }));
export const WENT_OPTIONS = (Object.keys(WENT) as Went[]).map((w) => ({ value: w, label: WENT[w] }));
export const OUTCOME_OPTIONS = [
  { value: 'passed' as const, label: 'Passed' },
  { value: 'failed' as const, label: 'Not passed' },
];
