// F4: what the company is like for this role, and how it lines up with your target.

import { asResearch } from '../../../src/features/tracker/model/aiParse.ts';
import { list, NEVER_INVENT, num, obj, oneOf, sources, str, text, words, type Task } from './task.ts';

export const research: Task = {
  web: true,
  private: [],
  system: `You research employers for a software engineer deciding where to apply. Be concrete and brief. Prefer recent, first-hand sources (the company's own pages, levels.fyi, Glassdoor, AmbitionBox, news). ${NEVER_INVENT}`,
  schema: obj({
    summary: { type: 'string', description: 'What the company does and where the team sits, two sentences' },
    culture: { type: 'string', description: 'Work culture as employees describe it, with any red flags' },
    salary: { type: 'string', description: 'Pay range for this role and location, with the source it comes from' },
    locations: list(str),
    size: { type: 'string', description: 'Headcount and stage' },
    news: list(str),
    facts: obj({ salaryMin: num, salaryMax: num, location: str, workMode: oneOf(['remote', 'hybrid', 'onsite', 'unknown']), size: oneOf(['startup', 'scaleup', 'enterprise', 'unknown']), stack: list(str) }),
    fitNote: { type: 'string', description: 'How this matches the candidate target, one or two sentences' },
    sources,
  }),
  prompt: (i) =>
    [
      `Company: ${text(i, 'company', 120)}`,
      `Role: ${text(i, 'role', 160) || 'not given'}`,
      `Location given: ${text(i, 'location', 160) || 'not given'}`,
      `The candidate's target: ${text(i, 'targetTitle', 120) || 'none'}; pay floor ${text(i, 'salaryMin', 20) || 'not set'} ${text(i, 'currency', 8)}; places ${words(i, 'locations') || 'any'}; work modes ${words(i, 'workModes') || 'any'}; stack ${words(i, 'stack') || 'any'}; must-haves ${words(i, 'mustHaves') || 'none'}; deal-breakers ${words(i, 'dealBreakers') || 'none'}.`,
      `Salary numbers in facts are yearly amounts in ${text(i, 'currency', 8) || 'INR'}, or null when unknown.`,
      text(i, 'jd', 6000) && `The job description:\n${text(i, 'jd', 6000)}`,
    ]
      .filter(Boolean)
      .join('\n'),
  finish: (data, m) => {
    const r = asResearch({ ...(data as object), on: m.today, by: m.by });
    return r && { ...r, sources: [...r.sources, ...m.sources].filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i).slice(0, 15) };
  },
};
