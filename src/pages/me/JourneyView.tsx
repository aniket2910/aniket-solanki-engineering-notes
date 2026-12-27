import { Link } from 'react-router-dom';
import { EmptyState } from '../../design-system/EmptyState';
import { Section } from '../../design-system/Page';
import { ConnectButton } from '../../features/journey/ui/ConnectButton';
import { JourneyBoard } from '../../features/journey/ui/JourneyBoard';
import { LogWin } from '../../features/journey/ui/LogWin';
import { Medals } from '../../features/journey/ui/Medals';
import { ProofReview } from '../../features/journey/ui/ProofReview';
import { StepList } from '../../features/journey/ui/StepList';
import { useJourney } from '../../features/journey/useJourney';
import { mePath } from '../../features/me/paths';

/** The whole journey: the daily line, medals with their proof, and everything that earned points. */
export default function JourneyView() {
  const j = useJourney();
  const entries = j.data.accomplishments;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-ink-3">Built from your education, roles, wins, days in this app and coding accounts.</p>
        <div className="flex flex-wrap gap-2"><ConnectButton /><LogWin roles={j.data.roles} /></div>
      </div>
      {!j.ready ? null : j.values.length ? (
        <JourneyBoard j={j}>
          {(edit) => (
            <>
              <ProofReview entries={entries} />
              <Section title="Medals"><Medals entries={entries} onEdit={edit} /></Section>
              <Section title="Everything you earned points for"><StepList points={j.points} onEdit={edit} /></Section>
            </>
          )}
        </JourneyBoard>
      ) : (
        <EmptyState icon="chart" title="Your line starts with one entry">
          Connect a coding account, add your <Link to={mePath.home}>education</Link> or <Link to={mePath.experience}>roles</Link>, or log a win.
        </EmptyState>
      )}
    </div>
  );
}
