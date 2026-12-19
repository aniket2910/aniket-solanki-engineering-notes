import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '../../../../design-system/Button';
import { TextArea, TextInput } from '../../../../design-system/form/Field';
import { IconButton } from '../../../../design-system/IconButton';
import { cx } from '../../../../shared/lib/cx';
import { addNote, removeEvent } from '../../model/edits';
import { isoToday } from '../../model/empty';
import type { Application, TimelineEvent } from '../../model/types';
import { apply } from '../../store/useTracker';
import { shortDate } from '../options';
import { Panel } from './Panel';

const DOT: Record<TimelineEvent['kind'], string> = { created: 'bg-ink-4', status: 'bg-accent', note: 'bg-viz-3', round: 'bg-viz-2' };

/** Everything that happened, newest first: status changes are logged on their own, notes you add by hand. */
export function Timeline({ app }: { app: Application }) {
  const [text, setText] = useState('');
  const [on, setOn] = useState(isoToday());
  const events = [...app.events].sort((a, b) => b.on.localeCompare(a.on) || app.events.indexOf(b) - app.events.indexOf(a));

  const add = () => {
    if (!text.trim()) return;
    apply(addNote(app.id, text, on || isoToday()));
    setText('');
  };

  return (
    <Panel title="Timeline">
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <TextArea aria-label="Add a note" value={text} onChange={(e) => setText(e.target.value)} placeholder="Recruiter call went well, next is a DSA round on Friday…" className="min-h-16" />
        <div className="flex items-center justify-end gap-2">
          <TextInput type="date" aria-label="Date of the note" value={on} onChange={(e) => setOn(e.target.value)} compact className="w-auto" />
          <Button variant="secondary" type="submit" disabled={!text.trim()}>
            Add note
          </Button>
        </div>
      </form>
      <ol className="flex flex-col">
        <AnimatePresence initial={false}>
          {events.map((e) => (
            <motion.li key={e.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="group grid grid-cols-[4.5rem_1rem_1fr_auto] items-start gap-2 py-2">
              <span className="pt-0.5 text-xs text-ink-4 tabular-nums">{shortDate(e.on)}</span>
              <span className={cx('mt-1.5 size-2 rounded-full', DOT[e.kind])} />
              <p className={cx('text-sm whitespace-pre-wrap', e.kind === 'note' ? 'text-ink' : 'text-ink-3')}>{e.text}</p>
              {e.kind === 'note' && (
                <IconButton icon="trash" label="Delete note" onClick={() => apply(removeEvent(app.id, e.id))} small className="opacity-0 group-hover:opacity-100 focus:opacity-100" />
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </Panel>
  );
}
