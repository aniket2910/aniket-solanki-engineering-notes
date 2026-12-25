// One posting, from any board or job site, checked against what you want and turned into a lead. No AI.

import { asLead } from '../../../src/features/scout/model/parse.ts';
import { compareSkills } from '../../../src/features/scout/model/skills.ts';
import type { CompanyType, Lead } from '../../../src/features/scout/model/types.ts';
import type { Input } from '../../ai/tasks/task.ts';
import { homeOf, placeOf, rightRole } from './match.ts';
import type { Posting } from './posting.ts';
import { skillsIn, yearsIn } from './readJob.ts';

export const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export interface From {
  company: string;
  type?: CompanyType;
  /** The company board, as "kind:slug". */
  board?: string;
  /** The job site it was found on. */
  source?: string;
}

const SERVICES = /^(accenture|avenga|capgemini|ciklum|coforge|cognizant|deloitte|endava|epam|globallogic|globant|gsstech|happiest minds|hcl|hitachi|infosys|kpmg|lti|ltimindtree|mindera|miratech|mphasis|nagarro|ntt data|persistent|publicis|sigmoid|sopra steria|tata consultancy|tcs|tech mahindra|thoughtworks|turing|virtusa|wipro|xebia|zensar)\b/i;
const CONTRACT = /\bcontract(or)?\b|\btemporary\b|\bfreelance\b/i;
/** "Our client is a bank": the job is at someone else's company. "Our clients love us" is not that. */
const FOR_A_CLIENT = /\b(our|a|the) (esteemed |key |leading )?client\b(?!-| (side|satisfaction|success|facing|experience|app|library|code))[^.]{0,40}\b(is|in|based|seeks|needs|requires|looking)\b|\bon behalf of (our|a) client\b|\b(staff augmentation|staffing (agency|firm|company)|client('s)? (site|location))\b/i;

export async function toLead(p: Posting, from: From, input: Input, today: string): Promise<Lead | undefined> {
  const place = rightRole(p.title, String(input.title ?? '')) ? placeOf(p, input) : undefined;
  if (!place) return undefined;
  const text = typeof p.text === 'string' ? p.text : await p.text();
  const core = strings(input.skills);
  const stack = skillsIn(`${p.title}\n${text}`, core);
  const { have } = compareSkills(core, stack);
  if (core.length && !have.length) return undefined;
  const minYears = yearsIn(text);
  if (minYears !== undefined && Number(input.maxYears) && minYears > Number(input.maxYears)) return undefined;

  const currency = String(input.currency ?? 'INR');
  const pay = p.pay && (p.pay.min || p.pay.max) ? p.pay : undefined;
  const mine = pay?.currency === currency ? pay : undefined;
  const forClient = !from.type && FOR_A_CLIENT.test(text);
  const companyType = from.type ?? (forClient || SERVICES.test(from.company) ? 'service' : undefined);
  const said = (list: unknown, about: RegExp, answer: boolean) => Object.fromEntries(strings(list).filter((x) => about.test(x)).map((x) => [x, answer]));
  return asLead(
    {
      company: from.company, role: p.title, url: p.url, link: 'live', board: from.board, source: from.source, location: p.location, workMode: p.workMode, companyType, currency,
      salaryMin: mine?.min, salaryMax: mine?.max, payStated: !!mine, paySource: mine ? 'posting' : '',
      stack, minYears, postedOn: p.postedOn, foundOn: today, seenOn: today,
      mustHaves: companyType ? said(input.mustHaves, /product([ -]based)? company/i, companyType === 'product') : {},
      dealBreakers: forClient ? said(input.dealBreakers, /staffing|body[ -]?shop/i, true) : {},
      why: `${from.source ? `Found on ${from.source}` : 'On the company’s own job board'}${have.length ? `. Uses ${have.join(', ')}` : ''}.${pay && !mine ? ` States pay in ${pay.currency}: ${pay.min ?? ''} to ${pay.max ?? ''} a year.` : ''}`,
      concern: [CONTRACT.test(p.title) && 'A contract role, not a permanent one.', forClient && 'The posting speaks of a client, so the work may be for another company.', place === 'unsure' && `Remote, but the board does not say from where. Check that ${homeOf(input)?.name ?? 'your country'} is accepted.`].filter(Boolean).join(' '),
    },
    today,
  );
}
