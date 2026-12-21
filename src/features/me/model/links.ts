// Profile links: what they show as on a resume, and where they point.

import type { ProfileLink } from '../../tracker/model/journalTypes.ts';

const KNOWN: [RegExp, string][] = [
  [/github\.com/i, 'GitHub'],
  [/linkedin\.com/i, 'LinkedIn'],
  [/leetcode\.com/i, 'LeetCode'],
  [/x\.com|twitter\.com/i, 'X'],
  [/medium\.com/i, 'Medium'],
];

/** "github.com/you" → "GitHub"; an unknown site shows its address without the scheme. */
export function labelFor(url: string): string {
  const hit = KNOWN.find(([re]) => re.test(url));
  return hit ? hit[1] : url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

/** A clickable address: adds https:// when the link was typed without a scheme. */
export const hrefOf = (url: string) => (/^[a-z]+:/i.test(url) ? url : `https://${url.trim()}`);

/** Reads links from a stored profile: older files kept plain strings, newer ones label + url. */
export function parseLinks(v: unknown): ProfileLink[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((l): ProfileLink[] => {
    if (typeof l === 'string') return l.trim() ? [{ label: labelFor(l), url: l.trim() }] : [];
    if (typeof l === 'object' && l !== null && typeof (l as ProfileLink).url === 'string') {
      const { url, label } = l as ProfileLink;
      return url.trim() ? [{ url: url.trim(), label: typeof label === 'string' && label.trim() ? label.trim() : labelFor(url) }] : [];
    }
    return [];
  });
}

/** Links people usually put in a resume header, offered as one-tap starts. */
export const LINK_PRESETS: { label: string; placeholder: string }[] = [
  { label: 'Portfolio', placeholder: 'yourname.dev' },
  { label: 'GitHub', placeholder: 'github.com/you' },
  { label: 'LinkedIn', placeholder: 'linkedin.com/in/you' },
  { label: 'LeetCode', placeholder: 'leetcode.com/u/you' },
  { label: 'X', placeholder: 'x.com/you' },
  { label: 'Other', placeholder: 'any address' },
];

/** An icon that fits the link. */
export const linkIcon = (url: string) => (/github\.com/i.test(url) ? 'github' : /linkedin\.com/i.test(url) ? 'linkedin' : 'link') as 'github' | 'linkedin' | 'link';
