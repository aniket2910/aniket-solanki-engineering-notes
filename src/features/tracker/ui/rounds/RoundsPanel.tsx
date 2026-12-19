import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { removeRound } from '../../model/edits';
import { blankRound, isoToday } from '../../model/empty';
import { nextRound, toDebrief } from '../../model/roundPlan';
import type { Application, Round } from '../../model/types';
import { useAi } from '../../../ai/useAi';
import { apply, useTracker } from '../../store/useTracker';
import { RoundReview } from '../ai/RoundReview';
import { DebriefChat } from '../debrief/DebriefChat';
import { useDebrief } from '../debrief/useDebrief';
import { Panel } from '../detail/Panel';
import { RoundDrawer } from './RoundDrawer';
import { RoundItem } from './RoundItem';

/** Every interview round for one application, in date order. */
export function RoundsPanel({ app }: { app: Application }) {
  const [editing, setEditing] = useState<{ round: Round; isNew: boolean } | null>(null);
  const { data } = useTracker();
  const { on } = useAi();
  const debrief = useDebrief(app);
  const next = nextRound(app);
  const open = () => {
    const { round, how } = toDebrief(app);
    debrief.start(app.id, round, how);
  };
  const toldIn = (id: string) => data.stories.filter((s) => s.roundIds.includes(id)).map((s) => s.title);

  const remove = (r: Round) => {
    if (window.confirm('Delete this round and its questions?')) apply(removeRound(app.id, r.id));
  };

  return (
    <Panel
      title="Rounds"
      aside={
        <div className="flex flex-wrap justify-end gap-2">
          {on && !debrief.mine && (
            <Button small variant="primary" onClick={open}>
              <Icon name="spark" size={13} />
              Debrief a round
            </Button>
          )}
          {next && (
            <Button small onClick={() => setEditing({ round: next, isNew: true })} title="Add the next round from the expected process">
              <Icon name="plus" size={13} />
              Next: {next.title}
            </Button>
          )}
          <Button small variant={next ? 'ghost' : 'secondary'} onClick={() => setEditing({ round: blankRound(), isNew: true })}>
            {!next && <Icon name="plus" size={13} />}
            {next ? 'Other round' : 'Round'}
          </Button>
        </div>
      }
    >
      <DebriefChat app={app} />
      {app.rounds.length ? (
        <ul className="flex flex-col gap-2">
          {app.rounds.map((r) => (
            <RoundItem key={r.id} round={r} stories={toldIn(r.id)} extra={on || r.review ? <RoundReview app={app} round={r} /> : undefined} onEdit={() => setEditing({ round: r, isNew: false })} onDebrief={on && r.on <= isoToday() ? () => debrief.start(app.id, r, 'logged') : undefined} onRemove={() => remove(r)} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-3">No rounds yet. Add one as soon as it is scheduled; fill in the questions and how it went afterwards.</p>
      )}
      <RoundDrawer appId={app.id} round={editing?.round ?? null} isNew={editing?.isNew ?? false} onClose={() => setEditing(null)} />
    </Panel>
  );
}
