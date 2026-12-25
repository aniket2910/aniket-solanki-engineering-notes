// One job as a company's public board gives it, and the helpers the four board readers share.

import { pageText } from '../../ai/fetchPage.ts';

export interface Posting {
  title: string;
  url: string;
  location: string;
  workMode?: 'remote' | 'hybrid' | 'onsite';
  postedOn: string;
  /** Yearly pay, only when the board states it. */
  pay?: { min?: number; max?: number; currency: string };
  /** The description as text. A function when it needs one more request, made only for likely jobs. */
  text: string | (() => Promise<string>);
}

/** Reads one board. Undefined when there is no such board. */
export type Reader = (slug: string, country: string) => Promise<Posting[] | undefined>;

type Json = Record<string, unknown>;
export const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
export const objs = (v: unknown): Json[] => (Array.isArray(v) ? v.filter(isObj) : []);
export const obj = (v: unknown): Json => (isObj(v) ? v : {});
export const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
export const num = (v: unknown) => (typeof v === 'number' && v > 0 ? v : undefined);

export async function getJson(url: string, timeoutMs = 20_000): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: 'application/json', 'User-Agent': 'job-tracker' } });
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`The job board answered ${res.status}`);
  return res.json();
}

/** Board HTML to text. Greenhouse escapes its HTML once more, so tags are unescaped first. */
export const htmlText = (html: string) => pageText(/&lt;\w/.test(html) ? html.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&') : html);

export const day = (v: unknown) => {
  const d = new Date(typeof v === 'number' || typeof v === 'string' ? v : NaN);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

export function modeOf(...said: string[]): Posting['workMode'] {
  const text = said.join(' ').toLowerCase();
  if (/hybrid/.test(text)) return 'hybrid';
  if (/remote|work from home|anywhere/.test(text)) return 'remote';
  return /on-?site|in-?office/.test(text) ? 'onsite' : undefined;
}
