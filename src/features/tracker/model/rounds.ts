import type { RoundKind, Topic, Went } from './roundTypes.ts';

export const ROUND_KIND: Record<RoundKind, string> = {
  screen: 'Recruiter screen',
  dsa: 'DSA',
  'system-design': 'System design',
  frontend: 'Frontend / machine coding',
  behavioural: 'Behavioural',
  'hiring-manager': 'Hiring manager',
  'take-home': 'Take-home',
  other: 'Other',
};

export const TOPIC: Record<Topic, string> = {
  dsa: 'DSA',
  'system-design': 'System design',
  javascript: 'JavaScript',
  react: 'React',
  node: 'Node.js',
  frontend: 'Frontend',
  behavioural: 'Behavioural',
  other: 'Other',
};

export const WENT: Record<Went, string> = { strong: 'Went well', ok: 'Okay', weak: 'Struggled' };

/** The topic a round's questions most likely belong to, so adding a question needs one click less. */
export const topicFor = (kind: RoundKind): Topic =>
  kind === 'dsa' || kind === 'system-design' || kind === 'frontend' || kind === 'behavioural' ? kind : kind === 'hiring-manager' ? 'behavioural' : 'other';
