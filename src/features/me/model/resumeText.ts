// How saved experience is written as resume text.

/** A skills line "Frontend: React, Next.js" split into its label and items, so the label can be bold. */
export function skillParts(line: string): { label: string; items: string } {
  const i = line.indexOf(':');
  return i > 0 && i < 40 ? { label: line.slice(0, i).trim(), items: line.slice(i + 1).trim() } : { label: '', items: line };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2021-03" → "Mar 2021". Anything else is kept as written. */
export const monthYear = (ym: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(ym) ? `${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}` : ym);

/** A role's dates; no end means it is the current job. */
export const datesOf = (start: string, end?: string) => (start ? `${monthYear(start)} - ${end ? monthYear(end) : 'Present'}` : '');
