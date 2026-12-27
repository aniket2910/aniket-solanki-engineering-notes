import { Card } from '../../../design-system/Card';
import { PageHeader } from '../../../design-system/Page';
import { Stagger, StaggerItem } from '../../../design-system/Stagger';
import { ConnectButton } from './ConnectButton';

/** The first screen before there is anything to draw: what the app does, and the quickest way to begin. */
export function Welcome() {
  return (
    <div className="flex flex-col items-start gap-6">
      <PageHeader eyebrow="Engineering Notes" title="Prepare for the next role. Track the road to it." lead="Interview notes to read, a plan for each day, and a private record of everything you do on the way." />
      <ConnectButton />
    </div>
  );
}

const PLACES = [
  { icon: 'calendar', to: '/plan', title: 'Plan', blurb: 'What to revise today, built around your hours and your next interview.' },
  { icon: 'book', to: '/read', title: 'Read', blurb: 'DSA, system design and question banks, written for the interview room.' },
  { icon: 'briefcase', to: '/track', title: 'Track', blurb: 'Applications, interview rounds and targets in one place.' },
  { icon: 'star', to: '/me/journey', title: 'Medals', blurb: 'Ownership, leadership and more, earned with proof from your own work.' },
] as const;

export const Places = () => (
  <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {PLACES.map((p) => <StaggerItem key={p.to}><Card {...p} /></StaggerItem>)}
  </Stagger>
);
