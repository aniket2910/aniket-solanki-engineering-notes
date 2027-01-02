import { Card } from '@/design-system/Card';
import { Page, PageHeader, Section } from '@/design-system/Page';
import { Stagger, StaggerItem } from '@/design-system/Stagger';
import type { IconName } from '@/design-system/Icon';
import { playgroundPath } from '@/features/playground/problems';
import { content } from '@/features/system-design/content/repository';
import { drillSources } from '@/features/system-design/drill/sources';
import { playbook } from '@/features/system-design/playbook/playbook';

const SD = '/read/system-design';
const ready = content.systems.filter((s) => s.meta.status !== 'planned').length;
const questions = drillSources.reduce((n, s) => n + s.cards.length, 0);
const checks = playbook.sections.reduce((n, s) => n + s.items.length, 0);

const AREAS: { to: string; icon: IconName; title: string; blurb: string }[] = [
  { to: `${SD}/fundamentals`, icon: 'layers', title: 'Fundamentals', blurb: `${content.fundamentals.length} topics through trade-offs, from scaling and caching to consensus and security.` },
  { to: `${SD}/systems`, icon: 'nodes', title: 'Systems', blurb: `${ready} full case studies with clickable reference designs, and ${content.systems.length - ready} more on the way.` },
  { to: playgroundPath.home, icon: 'pulse', title: 'Playground', blurb: 'Send traffic to a system, watch it break, and compare the fixes and their trade-offs.' },
  { to: `${SD}/playbook`, icon: 'check', title: 'Interview playbook', blurb: `${checks} things to ask, check and say, each with why it matters.` },
  { to: `${SD}/drill`, icon: 'spark', title: 'Drill', blurb: `${questions} interview questions as flashcards. Answer out loud; the ones you miss come back.` },
  { to: `${SD}/canvas`, icon: 'grid', title: 'Practice canvas', blurb: 'A blank whiteboard with the component library, a phase timer and undo.' },
];

const PATH = [
  'Read the interview framework and back-of-envelope estimation first.',
  'Go through the fundamentals in order; each ends with interview questions.',
  'For a system: practise on the canvas first, then read the notes and explore the reference design.',
];

export function SystemDesignHome() {
  return (
    <Page>
      <PageHeader
        eyebrow="Read · System Design"
        title="Design it, defend it."
        lead="Fundamentals explained through trade-offs, real systems as reference designs, and a board to practise on."
      />
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {AREAS.map((a) => (
          <StaggerItem key={a.to}>
            <Card to={a.to} icon={a.icon} title={a.title} blurb={a.blurb} />
          </StaggerItem>
        ))}
      </Stagger>
      <Section title="How to study with it">
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-ink-2 marker:text-accent">
          {PATH.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </Section>
    </Page>
  );
}
