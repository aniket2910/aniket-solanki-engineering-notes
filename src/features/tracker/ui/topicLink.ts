import { topics as contentTopics } from '../../content/topics';

/** A tracker topic links to its Read section once that section is live. */
export const readPath = (topic: string) => (contentTopics.some((t) => t.id === topic && t.status === 'live') ? `/read/${topic}` : undefined);
