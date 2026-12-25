// The four public job-board APIs. No key, no login: they are what the companies' own careers pages use.

import type { BoardKind } from '../../../src/features/scout/model/boards.ts';
import { day, getJson, htmlText, modeOf, num, obj, objs, str, type Posting, type Reader } from './posting.ts';

const enc = encodeURIComponent;

const greenhouse: Reader = async (slug) => {
  const base = `https://boards-api.greenhouse.io/v1/boards/${enc(slug)}/jobs`;
  const data = await getJson(base);
  if (!data) return undefined;
  return objs(obj(data).jobs).map((j) => {
    const location = str(obj(j.location).name);
    return {
      title: str(j.title),
      url: str(j.absolute_url),
      location,
      workMode: modeOf(location),
      postedOn: day(j.first_published ?? j.updated_at),
      text: async () => htmlText(str(obj(await getJson(`${base}/${enc(String(j.id))}`)).content)),
    };
  });
};

const lever: Reader = async (slug) => {
  const data = await getJson(`https://api.lever.co/v0/postings/${enc(slug)}?mode=json`);
  if (!Array.isArray(data)) return undefined;
  return objs(data).map((j) => {
    const where = obj(j.categories);
    const places = Array.isArray(where.allLocations) ? where.allLocations.map(str) : [str(where.location)];
    const range = obj(j.salaryRange);
    const lists = objs(j.lists).map((l) => `${str(l.text)}\n${htmlText(str(l.content))}`);
    return {
      title: str(j.text),
      url: str(j.hostedUrl),
      location: places.filter(Boolean).join(' / '),
      workMode: modeOf(str(j.workplaceType), ...places),
      postedOn: day(j.createdAt),
      pay: str(range.interval) === 'per-year-salary' ? { min: num(range.min), max: num(range.max), currency: str(range.currency) } : undefined,
      text: [str(j.descriptionPlain), ...lists, str(j.additionalPlain)].join('\n'),
    };
  });
};

function ashbyPay(j: Record<string, unknown>): Posting['pay'] {
  const yearly = objs(obj(j.compensation).summaryComponents).find((c) => c.compensationType === 'Salary' && c.interval === '1 YEAR');
  return yearly && { min: num(yearly.minValue), max: num(yearly.maxValue), currency: str(yearly.currencyCode) };
}

const ashby: Reader = async (slug) => {
  const data = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${enc(slug)}?includeCompensation=true`);
  if (!data) return undefined;
  return objs(obj(data).jobs)
    .filter((j) => j.isListed !== false)
    .map((j) => {
      const location = [str(j.location), ...objs(j.secondaryLocations).map((l) => str(l.location))].filter(Boolean).join(' / ');
      return {
        title: str(j.title),
        url: str(j.jobUrl),
        location,
        workMode: modeOf(str(j.workplaceType)) ?? (j.isRemote === true ? 'remote' : modeOf(location)),
        postedOn: day(j.publishedAt),
        pay: ashbyPay(j),
        text: () => Promise.resolve(str(j.descriptionPlain) || htmlText(str(j.descriptionHtml))),
      };
    });
};

const PAGE = 100;
const MAX_PAGES = 4;

const smartrecruiters: Reader = async (slug, country) => {
  const base = `https://api.smartrecruiters.com/v1/companies/${enc(slug)}/postings`;
  const jobs: Record<string, unknown>[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await getJson(`${base}?limit=${PAGE}&offset=${page * PAGE}${country ? `&country=${country}` : ''}`);
    if (!data) return undefined;
    const got = objs(obj(data).content);
    jobs.push(...got);
    if (got.length < PAGE) break;
  }
  return jobs.map((j) => {
    const where = obj(j.location);
    return {
      title: str(j.name),
      url: `https://jobs.smartrecruiters.com/${enc(slug)}/${enc(str(j.id))}`,
      location: str(where.fullLocation).replace(/(, )+/g, ', ') || str(where.city),
      workMode: where.remote === true ? 'remote' : where.hybrid === true ? 'hybrid' : undefined,
      postedOn: day(j.releasedDate),
      text: async () => {
        const sections = obj(obj(obj(await getJson(`${base}/${enc(str(j.id))}`)).jobAd).sections);
        return Object.values(sections).map((s) => htmlText(str(obj(s).text))).join('\n');
      },
    };
  });
};

export const READERS: Record<BoardKind, Reader> = { greenhouse, lever, ashby, smartrecruiters };
