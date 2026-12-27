import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { TextInput } from '../../../../design-system/form/Field';
import { Heard, MicButton } from '../../../voice/MicButton';
import type { Application } from '../../model/types';
import { AiStatus } from '../ai/AiStatus';
import { Conversation } from '../assistant/Conversation';
import { useTalk } from '../assistant/useTalk';
import { DraftView } from './DraftView';
import { useDebrief } from './useDebrief';

/**
 * I13: the round debrief as a conversation. It asks, you talk (or type), the draft fills in,
 * and saving it asks for a review of your answers straight away.
 */
export function DebriefChat({ app }: { app: Application }) {
  const d = useDebrief(app);
  const { text, setText, speech, send } = useTalk(d.send);
  if (!d.mine || !d.draft) return null;
  const said = d.draft.questions.length > 0 || !!d.draft.feedback || !!d.draft.reflection || !!d.draft.minutes;

  return (
    <section aria-label="Round debrief" className="flex flex-col gap-3 rounded-lg border border-accent/30 bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <Icon name="spark" size={15} className="text-accent" />
          Debrief
        </h3>
        <Button variant="ghost" small onClick={d.close}>
          {d.saved ? 'Close' : 'Cancel'}
        </Button>
      </div>
      <Conversation turns={d.turns} />
      <DraftView draft={d.draft} />
      {!d.saved && (
        <>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <TextInput aria-label="Answer the debrief" value={text} onChange={(e) => setText(e.target.value)} disabled={d.busy} placeholder="Hold the mic and talk, or type here" autoFocus />
            <MicButton speech={speech} label="Hold to talk" disabled={d.busy} />
            <Button type="submit" className="shrink-0" disabled={d.busy || !text.trim()}>
              Send
            </Button>
          </form>
          <Heard speech={speech} />
        </>
      )}
      <AiStatus busy={d.busy || d.reviewing} error={d.error} working={d.reviewing ? 'Reviewing your answers…' : 'Listening…'} />
      {!d.saved && said && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={d.done ? 'primary' : 'secondary'} disabled={d.busy} onClick={() => d.save(true)}>
            {d.isNew ? 'Save round and review it' : 'Save and review'}
          </Button>
          <Button variant="ghost" disabled={d.busy} onClick={() => d.save(false)}>
            Save without a review
          </Button>
          {!d.done && <span className="text-xs text-ink-4">Save any time; anything not said stays empty.</span>}
        </div>
      )}
    </section>
  );
}
