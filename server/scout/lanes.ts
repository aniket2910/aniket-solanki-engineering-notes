// Splits one scout run into a few focused searches. One wide search keeps finding the same famous
// names; one per place, plus one outside your preferences, covers more of the market.

import type { Input } from '../ai/tasks/task.ts';

const MAX_PLACES = 4;
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()) : []);

export function lanesFor(input: Input): { name: string; ask: string }[] {
  const places = strings(input.locations);
  const modes = strings(input.workModes);
  const cities = places.filter((p) => !/^remote/i.test(p)).slice(0, MAX_PLACES);
  const remote = places.some((p) => /^remote/i.test(p)) || modes.includes('remote');
  const lanes = cities.map((city) => ({ name: city, ask: `Openings based in ${city}. Mix large product companies, funded startups and in-house tech centres.` }));
  if (remote) lanes.push({ name: 'Remote', ask: `Remote openings that accept someone living in ${cities[0] ?? 'the candidate’s country'}, from companies anywhere.` });
  if (!lanes.length) lanes.push({ name: 'Anywhere', ask: 'Openings anywhere that suit the candidate.' });
  const where = cities.length ? ` For example other cities than ${cities.join(', ')}, a service company, or pay a little under the floor.` : '';
  lanes.push({ name: 'Outside my preferences', ask: `Openings that match the skills and experience well but miss one of the other preferences.${where} Say in "concern" which preference it misses. Still respect the deal-breakers.` });
  return lanes;
}
