import { Card } from '../design-system/Card';
import { Icon, type IconName } from '../design-system/Icon';
import { Page, PageHeader, Section } from '../design-system/Page';
import { Stagger, StaggerItem } from '../design-system/Stagger';

const LOOP: { icon: IconName; title: string; blurb: string }[] = [
  { icon: 'book', title: 'Read', blurb: 'Learn the topic the way an interviewer asks it.' },
  { icon: 'chat', title: 'Interview', blurb: 'Log each round: what was asked and how it went.' },
  { icon: 'target', title: 'Reflect', blurb: 'See your weak spots and revise exactly those.' },
];

export default function HomePage() {
  return (
    <Page>
      <PageHeader
        eyebrow="Engineering Notes"
        title="Prepare for the next role. Track the road to it."
        lead="Interview notes to read, and a private tracker for every application, round and win, year by year."
      />
      <Stagger className="grid gap-4 sm:grid-cols-2">
        <StaggerItem>
          <Card icon="book" to="/read" title="Read" blurb="DSA, System Design, and question banks for JavaScript, React, Node.js, design patterns, cloud and messaging, written for the interview room." />
        </StaggerItem>
        <StaggerItem>
          <Card icon="briefcase" to="/track" title="Track" blurb="Say what happened and the tracker files it: applications, interview rounds, targets, and a career journal for your next resume." />
        </StaggerItem>
      </Stagger>
      <Section title="How the two halves fit">
        <Stagger className="grid gap-6 sm:grid-cols-3">
          {LOOP.map((step) => (
            <StaggerItem key={step.title} className="flex gap-3">
              <Icon name={step.icon} size={18} className="mt-0.5 shrink-0 text-accent" />
              <div>
                <p className="font-medium text-ink">{step.title}</p>
                <p className="text-sm text-ink-3">{step.blurb}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
    </Page>
  );
}
