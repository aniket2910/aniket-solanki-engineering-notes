import { Button } from '../../../../design-system/Button';
import { Page, PageHeader } from '../../../../design-system/Page';
import { TEST_NAME } from '../../model/testSchedule';
import type { TestSlot } from '../../model/testTypes';

/** The rules, then one button. The problems stay hidden until the clock starts. */
export function TestIntro({ slot, onStart }: { slot: TestSlot; onStart: () => void }) {
  const rules = [
    slot.covered ? 'Most problems come from topics you have revised. One comes from a topic that is still ahead, and the app does not say which.' : 'One problem, to keep the habit on a short day.',
    'Try each one yourself. There are no hints and no answers until you finish.',
    'Solve it here or on the original site. If you solve it there, press "I solved it there".',
    'The clock keeps going past the end. Solving late still counts, and your extra time is shown.',
    ...(slot.questions ? [`Then answer ${slot.questions} short questions from your other subjects aloud.`] : []),
  ];
  return (
    <Page>
      <PageHeader eyebrow={TEST_NAME[slot.kind]} title={`${slot.minutes} minutes, ${slot.covered + 1} problem${slot.covered ? 's' : ''}.`} lead="Attempt first, then find out where you got stuck." />
      <ol className="-mt-4 flex max-w-2xl list-decimal flex-col gap-3 pl-5 text-ink-2">
        {rules.map((r) => <li key={r}>{r}</li>)}
      </ol>
      <Button variant="primary" className="self-start" onClick={onStart}>Start the clock</Button>
    </Page>
  );
}
