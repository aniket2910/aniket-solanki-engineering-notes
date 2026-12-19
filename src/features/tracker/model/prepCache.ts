// I16: prep is cached per company. A second application to the same company reuses the newest
// prep already built for it instead of paying for the same research twice.

import type { Prep } from './aiTypes.ts';
import type { Application, TrackerData } from './types.ts';

/** "Northwind Labs Pvt. Ltd." and "northwind labs" are the same company. */
export const companyKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/\b(private|pvt|limited|ltd|inc|llc|corp|corporation|technologies|india)\b\.?/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** The newest prep built for another application to the same company, if any. */
export function cachedPrep(d: TrackerData, app: Application): { from: Application; prep: Prep } | undefined {
  const key = companyKey(app.company);
  if (!key) return undefined;
  return d.applications
    .filter((a) => a.id !== app.id && a.prep && companyKey(a.company) === key)
    .map((a) => ({ from: a, prep: a.prep! }))
    .sort((x, y) => y.prep.on.localeCompare(x.prep.on))[0];
}
