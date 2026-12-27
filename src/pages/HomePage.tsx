import { Page, Section } from '../design-system/Page';
import { ConnectButton } from '../features/journey/ui/ConnectButton';
import { JourneyBoard } from '../features/journey/ui/JourneyBoard';
import { LogWin } from '../features/journey/ui/LogWin';
import { Places, Welcome } from '../features/journey/ui/Welcome';
import { useJourney } from '../features/journey/useJourney';

/** The app opens on your journey. Before there is one, it says what the app is for. */
export default function HomePage() {
  const j = useJourney();
  if (!j.ready) return <Page><div className="min-h-[60vh]" /></Page>;
  return (
    <Page>
      <div className="flex flex-col gap-8">
        {j.values.length ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold tracking-widest text-accent uppercase">Your journey</span>
                <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">Every day counts here.</h1>
              </div>
              <div className="flex flex-wrap gap-2"><ConnectButton /><LogWin roles={j.data.roles} /></div>
            </div>
            <JourneyBoard j={j} />
          </>
        ) : (
          <Welcome />
        )}
        <Section title="Go to"><Places /></Section>
      </div>
    </Page>
  );
}
