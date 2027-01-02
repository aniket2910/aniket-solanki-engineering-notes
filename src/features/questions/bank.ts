// The interview question banks under content/questions/<subject>/, bundled at build time.

import { type Level, parseSection, type Section } from './parse';

export interface Subject {
  id: string;
  title: string;
  lead: string;
  sections: Section[];
  count: number;
  /** What the three levels mean in this subject (the communication bank uses opening / follow-up / deep probe). */
  levels: Record<Level, string>;
}

const DEFAULT_LEVELS: Record<Level, string> = { basic: 'Basic', intermediate: 'Intermediate', advanced: 'Advanced' };
const TALK_LEVELS: Record<Level, string> = { basic: 'Opening', intermediate: 'Follow-up', advanced: 'Deep probe' };

const META: Record<string, { title: string; lead: string; order: number; levels?: Record<Level, string> }> = {
  javascript: { title: 'JavaScript', lead: 'The language itself, the browser around it, and the habits that keep it fast and safe.', order: 1 },
  react: { title: 'React', lead: 'How React renders, how hooks work, and how to keep a large app fast.', order: 2 },
  node: { title: 'Node.js', lead: 'The event loop, streams, processes and running Node in production.', order: 3 },
  dbms: { title: 'DBMS and SQL', lead: 'Databases from the first definition to locks, indexes and complex joins. One food delivery example runs through all twelve topics, with a diagram to play with in each.', order: 4 },
  'design-patterns': { title: 'Design patterns', lead: 'OOP, the principles behind good design, and the patterns interviewers ask about.', order: 5 },
  'low-level-design': { title: 'Low-level design', lead: 'From a loose request to clear classes, working code and tables: how to run the round, and the problems that come up most.', order: 6 },
  cloud: { title: 'Cloud and DevOps', lead: 'AWS, Docker and Kubernetes for application developers: what each piece does, what breaks, and how to talk about it when a platform team ran it.', order: 7 },
  messaging: { title: 'Messaging and Kafka', lead: 'Kafka, RabbitMQ and SQS, starting from the JavaScript you know, up to why you would choose one over another.', order: 8 },
  'interview-communication': {
    title: 'Interview communication',
    lead: 'How to say it out loud: the introduction, gaps, defending resume bullets, behavioral stories, the HR call, salary and the questions to ask. Your own answers live in Me → Answers.',
    order: 9,
    levels: TALK_LEVELS,
  },
};

const files = import.meta.glob('@content/questions/*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

function build(): Subject[] {
  const by = new Map<string, Section[]>();
  for (const [path, raw] of Object.entries(files)) {
    const id = path.split('/').slice(-2, -1)[0];
    by.set(id, [...(by.get(id) ?? []), parseSection(path, raw)]);
  }
  return [...by]
    .filter(([id]) => META[id])
    .map(([id, sections]) => {
      const sorted = sections.sort((a, b) => a.order - b.order);
      return { id, ...META[id], levels: META[id].levels ?? DEFAULT_LEVELS, sections: sorted, count: sorted.reduce((n, s) => n + s.questions.length, 0) };
    })
    .sort((a, b) => META[a.id].order - META[b.id].order);
}

export const subjects = build();
export const subjectOf = (id: string) => subjects.find((s) => s.id === id);
export const questionPath = (subject: string, section?: string, q?: string) => `/read/${subject}${section ? `/${section}` : ''}${q ? `?q=${q}` : ''}`;
