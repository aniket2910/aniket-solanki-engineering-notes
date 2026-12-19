import { TopicCard } from '../features/content/TopicCard';
import { topics } from '../features/content/topics';
import { Page, PageHeader } from '../design-system/Page';
import { Stagger, StaggerItem } from '../design-system/Stagger';

export default function ReadPage() {
  return (
    <Page>
      <PageHeader
        eyebrow="Read"
        title="What to know, and how to say it."
        lead="Each topic covers the concept, an approach for answering it, and the questions that come up."
      />
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((topic) => (
          <StaggerItem key={topic.id}>
            <TopicCard topic={topic} />
          </StaggerItem>
        ))}
      </Stagger>
    </Page>
  );
}
