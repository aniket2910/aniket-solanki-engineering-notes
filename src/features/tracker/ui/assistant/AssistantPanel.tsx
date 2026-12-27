import { useEffect, useRef } from 'react';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { TextInput } from '../../../../design-system/form/Field';
import { useAi } from '../../../ai/useAi';
import { Heard, MicButton } from '../../../voice/MicButton';
import { AiStatus } from '../ai/AiStatus';
import { Conversation } from './Conversation';
import { StepList } from './StepList';
import { useAssistant } from './useAssistant';
import { useTalk } from './useTalk';

const EXAMPLES = ['I applied to Acme for SDE-2 frontend today through a referral', 'Move Orbit Health to interviewing', 'My target this year: SDE-2 frontend, 40 lakh, Bengaluru, remote or hybrid'];

/**
 * I8: talk to the tracker instead of filling forms. Hold the mic (or type, or ⌘J), say what
 * happened, check the steps, apply. Letting go of the mic sends what you said.
 */
export function AssistantPanel({ year }: { year: number }) {
  const { on } = useAi();
  const a = useAssistant(year);
  const input = useRef<HTMLInputElement>(null);
  const { text, setText, speech, send } = useTalk((said) => void a.send(said));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!on) return null;

  return (
    <section aria-label="Assistant" className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-s sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <Icon name="spark" size={15} className="text-accent" />
          Tell the tracker what happened
        </h2>
        {a.turns.length > 0 ? (
          <Button variant="ghost" small onClick={a.reset}>
            New conversation
          </Button>
        ) : (
          <kbd className="rounded-full bg-fill px-2 font-mono text-[11px] text-ink-4">⌘J</kbd>
        )}
      </div>
      <Conversation turns={a.turns} />
      {a.steps.length > 0 && <StepList steps={a.steps} onPick={a.pick} onDrop={a.drop} onConfirm={() => (a.confirm(), input.current?.focus())} onDiscard={() => (a.discard(), input.current?.focus())} />}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <TextInput ref={input} aria-label="Tell the assistant" value={text} onChange={(e) => setText(e.target.value)} disabled={a.busy} placeholder={a.turns.length ? 'Reply, or say what else happened' : 'Hold the mic and talk, or type here'} />
        <MicButton speech={speech} label="Hold to talk" disabled={a.busy} />
        <Button type="submit" variant="primary" className="shrink-0" disabled={a.busy || !text.trim()}>
          Send
        </Button>
      </form>
      <Heard speech={speech} />
      <AiStatus busy={a.busy} error={a.error} working="Thinking…" />
      {!a.turns.length && !a.busy && (
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" onClick={() => setText(ex)} className="cursor-pointer rounded-full bg-fill px-3 py-1 text-xs text-ink-3 transition-colors hover:text-ink">
              {ex}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
