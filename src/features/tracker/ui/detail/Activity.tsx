import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { TextArea, TextInput } from '../../../../design-system/form/Field';
import { Icon } from '../../../../design-system/Icon';
import { Segmented } from '../../../../design-system/Segmented';
import { addNote, removeEvent } from '../../model/edits';
import { isoToday } from '../../model/empty';
import type { Application, TimelineEvent } from '../../model/types';
import { apply } from '../../store/useTracker';
import { ActivityItem } from './ActivityItem';

type Show = 'all' | 'notes' | 'updates';
const SHOW = [
  { value: 'all' as const, label: 'All' },
  { value: 'notes' as const, label: 'Notes' },
  { value: 'updates' as const, label: 'Updates' },
];

const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

type Props = { app: Application; onOpenRound: (id: string) => void; onLogRound: () => void };

/** What happened, oldest first and grouped by day, with the box to add to it at the bottom (like an issue's activity). */
export function Activity({ app, onOpenRound, onLogRound }: Props) {
  const [text, setText] = useState('');
  const [on, setOn] = useState(isoToday());
  const [show, setShow] = useState<Show>('all');
  const today = isoToday();

  const keep = (e: TimelineEvent) => show === 'all' || (show === 'notes') === (e.kind === 'note');
  const events = app.events.map((e, i) => ({ e, i })).filter(({ e }) => keep(e)).sort((a, b) => a.e.on.localeCompare(b.e.on) || a.i - b.i);
  const days = [...new Set(events.map(({ e }) => e.on))];
  const roundOn = (e: TimelineEvent) => (e.kind === 'round' ? app.rounds.find((r) => r.on === e.on) : undefined);

  const add = () => {
    if (!text.trim()) return;
    apply(addNote(app.id, text, on || today));
    setText('');
  };

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Activity</h2>
        <Segmented id={`activity-${app.id}`} label="Show" value={show} options={SHOW} onChange={setShow} />
      </header>
      {days.length === 0 && <p className="text-sm text-ink-3">Nothing here yet.</p>}
      {days.map((day) => (
        <div key={day} className="flex flex-col gap-3">
          <p className="text-xs font-semibold tracking-wide text-ink-4 uppercase">{dayLabel(day)}</p>
          <ol className="relative flex flex-col before:absolute before:top-2 before:bottom-2 before:left-3.5 before:w-px before:bg-line">
            {events
              .filter(({ e }) => e.on === day)
              .map(({ e }) => (
                <ActivityItem key={e.id} event={e} round={roundOn(e)} past={e.on <= today} onOpenRound={onOpenRound} onRemove={e.kind === 'note' ? () => apply(removeEvent(app.id, e.id)) : undefined} />
              ))}
          </ol>
        </div>
      ))}
      <form
        className="flex flex-col gap-2 rounded-m border border-line bg-surface p-3 shadow-s focus-within:border-line-strong"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <TextArea
          aria-label="Add a note"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && add()}
          placeholder="Add a note: how the call went, what they asked, what is next…  (⌘↵ to add)"
          className="min-h-20 border-0 bg-transparent p-1 shadow-none focus:ring-0"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button small variant="ghost" onClick={onLogRound}>
            <Icon name="calendar" size={13} />
            Log an interview
          </Button>
          <div className="flex items-center gap-2">
            <TextInput type="date" aria-label="Date of the note" value={on} onChange={(e) => setOn(e.target.value)} compact className="w-auto" />
            <Button variant="primary" small type="submit" disabled={!text.trim()}>
              Add note
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
