import type { IconName } from '../../design-system/Icon';

export type TopicStatus = 'live' | 'next' | 'planned';

export type Topic = {
  id: string;
  title: string;
  blurb: string;
  icon: IconName;
  status: TopicStatus;
  /** The phase in APP_PLAN.md that brings it in. */
  phase?: number;
};

/**
 * Every subject the Read side covers. A topic becomes `live` once its content/ folder
 * is wired up; until then it shows as coming, so the roadmap is visible from day one.
 */
export const topics: Topic[] = [
  { id: 'dsa', title: 'DSA', blurb: 'Complexity first, then 165 problems with hints, solutions and a code runner.', icon: 'code', status: 'live' },
  { id: 'system-design', title: 'System Design', blurb: '67 fundamentals through trade-offs, reference designs and a practice canvas.', icon: 'nodes', status: 'live' },
  { id: 'ai-engineer', title: 'AI Engineer', blurb: 'A course in simple English, from the history of AI to building products with it. Chapters are added one by one.', icon: 'spark', status: 'live' },
  { id: 'javascript', title: 'JavaScript', blurb: 'Types, scope and closures, this, async and the event loop, the browser, performance and security.', icon: 'braces', status: 'live' },
  { id: 'react', title: 'React', blurb: 'Rendering and reconciliation, every hook, state and context, performance, SSR and server components.', icon: 'atom', status: 'live' },
  { id: 'node', title: 'Node.js', blurb: 'The event loop and libuv, streams and buffers, processes and threads, security and production.', icon: 'server', status: 'live' },
  { id: 'dbms', title: 'DBMS and SQL', blurb: 'ER model, keys, normalization, transactions, locking, indexing and SQL up to window functions, with interactive diagrams.', icon: 'database', status: 'live' },
  { id: 'design-patterns', title: 'Design patterns', blurb: 'OOP, design principles, and the creational, structural and behavioural patterns.', icon: 'layers', status: 'live' },
  { id: 'low-level-design', title: 'Low-level design', blurb: 'How to run the round, then rate limiters, login, booking, parking lots and more, each with working code.', icon: 'grid', status: 'live' },
  { id: 'cloud', title: 'Cloud and DevOps', blurb: 'AWS (EC2, ECS, EKS, S3, RDS, Secrets Manager), Docker, Kubernetes, CI/CD and observability.', icon: 'cube', status: 'live' },
  { id: 'messaging', title: 'Messaging and Kafka', blurb: 'Kafka, RabbitMQ and SQS: how each works, what goes wrong, and how to choose.', icon: 'queue', status: 'live' },
  { id: 'interview-communication', title: 'Interview communication', blurb: 'How to answer out loud: intro, gaps, resume bullets, behavioral, the HR call, salary and questions to ask.', icon: 'chat', status: 'live' },
];
