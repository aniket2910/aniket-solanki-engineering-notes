// Dates as "YYYY-MM-DD" text, so no time zone can move them by a day.

const two = (n: number) => String(n).padStart(2, '0');
export const isoOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const dateOf = (iso: string) => new Date(`${iso.length === 7 ? `${iso}-01` : iso}T00:00:00`);

export function shiftDays(iso: string, n: number): string {
  const d = dateOf(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
}

/** The same day in another month, or that month's last day when it is shorter. */
export function shiftMonths(iso: string, n: number): string {
  const d = dateOf(iso);
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return isoOf(new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), last)));
}

/** Six weeks from the Monday on or before the 1st, so the panel never changes height. */
export function monthDays(iso: string): string[] {
  const first = `${iso.slice(0, 7)}-01`;
  const back = (dateOf(first).getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => shiftDays(first, i - back));
}
