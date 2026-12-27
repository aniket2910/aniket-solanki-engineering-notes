// The five qualities a medal is for, what counts as proof, and the words that hint at each one.

import type { Accomplishment, Quality } from '../../tracker/model/journalTypes.ts';

export const QUALITY: Record<Quality, { label: string; means: string }> = {
  ownership: { label: 'Ownership', means: 'You took a problem from the idea to production.' },
  leadership: { label: 'Leadership', means: 'You set the direction and others followed it.' },
  mentorship: { label: 'Mentorship', means: 'Someone got better because of your time.' },
  communication: { label: 'Communication', means: 'You explained, presented or wrote something that moved people.' },
  accountability: { label: 'Accountability', means: 'Something was at risk and you made it right.' },
};
export const QUALITIES = Object.keys(QUALITY) as Quality[];

const HINTS: Record<Quality, RegExp> = {
  ownership: /\b(own(ed|ership)?|end.to.end|from scratch|designed|initiat\w+|proposed|self.service)\b/i,
  leadership: /\b(led|lead|leading|tech lead|leadership|sprint (goals|planning)|unblock\w*|drove|across (teams|\d+))\b/i,
  mentorship: /\b(mentor\w*|intern|coach\w*|taught|teach\w*|onboarding guide|training|paired)\b/i,
  communication: /\b(present\w*|pitch\w*|demo(ed)?|workshops?|sessions?|document(ed|ation)|stakeholders?|convinc\w+|talk)\b/i,
  accountability: /\b(fix(ed)?|incident|p1|on.call|root cause|resolved|postmortem|rolled back|recover\w*|monitoring|on schedule|integrity)\b/i,
};

/** A guess from the words of an entry. It only fills in the form: nothing counts until you confirm it. */
export function suggest(a: Accomplishment): Quality[] {
  const text = [a.title, a.situation, a.action, a.result, a.metric, a.bullet, a.skills.join(' '), a.lanes.includes('leadership') ? 'leadership' : ''].join(' ');
  return QUALITIES.filter((q) => HINTS[q].test(text));
}

/** Saving the form confirms the guesses it showed. */
export const confirmed = (a: Accomplishment): Accomplishment => ({ ...a, qualities: a.qualities ?? suggest(a) });

export const isReviewed = (a: Accomplishment) => a.qualities !== undefined;
