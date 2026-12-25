// Job sites searched by skill, so a job counts even when its company is not on your list. All are
// public, need no key, and get a few requests a day. (Workday turns programs away, so it is not here.)

import type { Input } from '../../ai/tasks/task.ts';
import { homeOf } from './match.ts';
import { day, getJson, htmlText, modeOf, num, obj, objs, str, type Posting } from './posting.ts';

export interface SitePosting extends Posting {
  company: string;
}
export interface Site {
  name: string;
  search(skill: string, input: Input): Promise<SitePosting[]>;
}

const enc = encodeURIComponent;
const PAGES = 3;

/** A free, documented API for remote jobs. It asks to be named as the source, with a link to the job. */
const himalayas: Site = {
  name: 'Himalayas',
  async search(skill, input) {
    const out: SitePosting[] = [];
    for (let page = 1; page <= PAGES; page++) {
      const jobs = objs(obj(await getJson(`https://himalayas.app/jobs/api/search?q=${enc(skill)}&country=${homeOf(input)?.code ?? ''}&employment_type=${enc('Full Time')}&sort=recent&page=${page}`)).jobs);
      for (const j of jobs) {
        const places = Array.isArray(j.locationRestrictions) ? j.locationRestrictions.map(str).filter(Boolean) : [];
        out.push({
          company: str(j.companyName),
          title: str(j.title),
          url: str(j.guid) || str(j.applicationLink),
          location: places.join(' / ') || 'Worldwide',
          workMode: 'remote',
          postedOn: day(typeof j.pubDate === 'number' ? j.pubDate * 1000 : undefined),
          pay: j.salaryPeriod === 'annual' ? { min: num(j.minSalary), max: num(j.maxSalary), currency: str(j.currency) } : undefined,
          text: htmlText(str(j.description)),
        });
      }
      if (jobs.length < 20) break;
    }
    return out;
  },
};

/** Every company that hires through Workable, in one search. */
const workable: Site = {
  name: 'Workable',
  async search(skill, input) {
    const out: SitePosting[] = [];
    let token = '';
    for (let page = 0; page < PAGES; page++) {
      const data = obj(await getJson(`https://jobs.workable.com/api/v1/jobs?query=${enc(skill)}&location=${enc(homeOf(input)?.name.replace(/^the /, '') ?? '')}${token && `&pageToken=${enc(token)}`}`));
      for (const j of objs(data.jobs)) {
        const places = (Array.isArray(j.locations) ? j.locations.map(str) : []).filter((p) => p !== 'TELECOMMUTE');
        out.push({
          company: str(obj(j.company).title),
          title: str(j.title),
          url: str(j.url),
          location: places.join(' / '),
          workMode: modeOf(str(j.workplace).replace('_', '-')),
          postedOn: day(j.created),
          text: [j.description, j.requirementsSection].map((h) => htmlText(str(h))).join('\n'),
        });
      }
      token = str(data.nextPageToken);
      if (!token) break;
    }
    return out;
  },
};

/** Every company that hires through SmartRecruiters. The newest hundred for each skill. */
const smartrecruiters: Site = {
  name: 'SmartRecruiters',
  async search(skill, input) {
    const country = homeOf(input)?.code ?? '';
    const data = obj(await getJson(`https://jobs.smartrecruiters.com/sr-jobs/search?keyword=${enc(skill)}&limit=100&country=${country}`));
    return objs(data.content).filter((j) => !country || obj(j.location).country === country).map((j) => {
      const [where, company] = [obj(j.location), obj(j.company)];
      return {
        company: str(company.name),
        title: str(j.name),
        url: `https://jobs.smartrecruiters.com/${enc(str(company.identifier))}/${enc(str(j.id))}`,
        location: str(j.shortLocation) || str(where.city),
        workMode: where.remote === true ? 'remote' : where.hybrid === true ? 'hybrid' : undefined,
        postedOn: day(j.releasedDate),
        text: async () => {
          const details = str(obj(j.actions).details);
          if (!details.startsWith('https://api.smartrecruiters.com/')) return '';
          return Object.values(obj(obj(obj(await getJson(details)).jobAd).sections)).map((s) => htmlText(str(obj(s).text))).join('\n');
        },
      };
    });
  },
};

const ISO3: Record<string, string> = { in: 'IND', us: 'USA', gb: 'GBR', ca: 'CAN', au: 'AUS', sg: 'SGP' };

const amazon: Site = {
  name: 'Amazon Jobs',
  async search(skill, input) {
    const country = ISO3[homeOf(input)?.code ?? ''] ?? '';
    const data = obj(await getJson(`https://www.amazon.jobs/en/search.json?base_query=${enc(skill)}&normalized_country_code[]=${country}&result_limit=100&sort=recent`));
    return objs(data.jobs).map((j) => ({
      company: 'Amazon',
      title: str(j.title),
      url: `https://www.amazon.jobs${str(j.job_path)}`,
      location: str(j.normalized_location).replace(/\bIND$/, 'India'),
      postedOn: day(`${str(j.posted_date)} UTC`),
      text: [j.description, j.basic_qualifications, j.preferred_qualifications].map((h) => htmlText(str(h))).join('\n'),
    }));
  },
};

export const SITES: Site[] = [himalayas, workable, smartrecruiters, amazon];
