import type { Step } from '../model/steps';

const format = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', o);

/** "March 2024", or "2024, month not set" when the place inside the year is only a guess. */
export const whenOf = (s: Step) => (s.exact ? format(s.on, { month: 'long', year: 'numeric' }) : `${s.on.slice(0, 4)}, month not set`);
export const longDay = (iso: string) => format(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const shortDay = (iso: string) => format(iso, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
