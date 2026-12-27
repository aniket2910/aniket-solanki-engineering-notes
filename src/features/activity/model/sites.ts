// The sites you can connect, and how a username looks on each. The server checks names with the same rule.

import type { Site } from './types.ts';

export const SITE: Record<Site, { label: string; count: string; valid: RegExp; link: RegExp; shares: string }> = {
  github: { label: 'GitHub', count: 'contribution', valid: /^[a-z\d](?:[a-z\d-]{0,38})$/i, link: /github\.com\/([\w-]+)/i, shares: 'Your contribution calendar and public commits. Private work is counted only if your profile shows it.' },
  leetcode: { label: 'LeetCode', count: 'submission', valid: /^[\w-]{1,40}$/, link: /leetcode\.com\/(?:u\/)?([\w-]+)/i, shares: 'Every day you submitted, and your topics. LeetCode names only your last 20 solved problems, so the list grows with each sync.' },
  gitlab: { label: 'GitLab', count: 'contribution', valid: /^[\w][\w.-]{0,254}$/, link: /gitlab\.com\/([\w.-]+)/i, shares: 'The last year of public activity.' },
  codeforces: { label: 'Codeforces', count: 'submission', valid: /^[\w.-]{3,24}$/, link: /codeforces\.com\/profile\/([\w.-]+)/i, shares: 'Every submission, solved problem and rating.' },
};
export const SITES = Object.keys(SITE) as Site[];

/** The username typed on its own, with an @, or as a profile link. */
export function readUser(site: Site, text: string): string {
  const t = text.trim();
  return (SITE[site].link.exec(t)?.[1] ?? t.replace(/^@/, '')).trim();
}
export const isSite = (v: unknown): v is Site => typeof v === 'string' && v in SITE;
