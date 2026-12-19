import { Badge } from '../../design-system/Badge';
import { Card } from '../../design-system/Card';
import type { Topic } from './topics';

function StatusBadge({ topic }: { topic: Topic }) {
  if (topic.status === 'live') return <Badge tone="accent">Live</Badge>;
  if (topic.status === 'next') return <Badge>Phase {topic.phase}</Badge>;
  return <Badge tone="faint">Planned</Badge>;
}

export function TopicCard({ topic }: { topic: Topic }) {
  const to = topic.status === 'live' ? `/read/${topic.id}` : undefined;
  return <Card icon={topic.icon} title={topic.title} blurb={topic.blurb} to={to} aside={<StatusBadge topic={topic} />} />;
}
