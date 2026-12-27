import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { TextInput } from '../../../../design-system/form/Field';
import { useAi } from '../../../ai/useAi';
import { Heard, MicButton } from '../../../voice/MicButton';
import { AiStatus } from '../ai/AiStatus';
import { Conversation } from '../assistant/Conversation';
import { useTalk } from '../assistant/useTalk';
import { useJournalChat } from './useJournalChat';
import { WinDraftView } from './WinDraftView';

/**
 * I18: tell the journal what happened. It asks for the outcome, the number and how you did it,
 * drafts the bullet, and saves the entry under its year.
 */
export function JournalChat({ year }: { year: number }) {
  const { on } = useAi();
  const j = useJournalChat(year);
  const { text, setText, speech, send } = useTalk(j.send);
  if (!on) return null;

  if (!j.open)
    return (
      <button type="button" onClick={j.start} className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-line-strong px-5 py-4 text-left text-sm text-ink-3 transition-colors hover:border-accent hover:text-ink">
        <Icon name="spark" size={16} className="text-accent" />
        Tell the journal what happened: a win, a promotion, a bonus, an award or a certification.
      </button>
    );

  const said = !!(j.draft.title || j.draft.result);
  return (
    <section aria-label="Journal conversation" className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-s sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <Icon name="spark" size={15} className="text-accent" />
          New journal entry
        </h3>
        <Button variant="ghost" small onClick={j.close}>
          Close
        </Button>
      </div>
      <Conversation turns={j.turns} />
      {said && <WinDraftView draft={j.draft} />}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <TextInput aria-label="Tell the journal" value={text} onChange={(e) => setText(e.target.value)} disabled={j.busy} placeholder="Hold the mic and talk, or type here" autoFocus />
        <MicButton speech={speech} label="Hold to talk" disabled={j.busy} />
        <Button type="submit" className="shrink-0" disabled={j.busy || !text.trim()}>
          Send
        </Button>
      </form>
      <Heard speech={speech} />
      <AiStatus busy={j.busy} error={j.error} working="Listening…" />
      {said && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={j.done ? 'primary' : 'secondary'} disabled={j.busy} onClick={j.save}>
            Save entry
          </Button>
          {!j.done && <span className="text-xs text-ink-4">Save any time; you can add the number later.</span>}
        </div>
      )}
    </section>
  );
}
