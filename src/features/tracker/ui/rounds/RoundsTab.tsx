import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { useAi } from '../../../ai/useAi';
import { removeRound } from '../../model/edits';
import { blankRound, isoToday } from '../../model/empty';
import { kindOf, toDebrief } from '../../model/roundPlan';
import { focusStep, roundSteps } from '../../model/roundSteps';
import type { Application, Round } from '../../model/types';
import { apply, useTracker } from '../../store/useTracker';
import { PrepSummary } from '../ai/PrepSummary';
import { RoundReview } from '../ai/RoundReview';
import { DebriefChat } from '../debrief/DebriefChat';
import { useDebrief } from '../debrief/useDebrief';
import { LoggedRound } from './LoggedRound';
import { RoundDrawer } from './RoundDrawer';
import { StepDetail } from './StepDetail';
import { StepList } from './StepList';

type Props = { app: Application; selected?: string; onSelect: (key: string) => void };

/** The interview loop, one round at a time: a stepper on the left, that round's prep and your notes on the right. */
export function RoundsTab({ app, selected, onSelect }: Props) {
  const [editing, setEditing] = useState<{ round: Round; isNew: boolean } | null>(null);
  const { data } = useTracker();
  const { on } = useAi();
  const debrief = useDebrief(app);
  const today = isoToday();
  const steps = roundSteps(app, today);
  const key = steps.some((s) => s.key === selected) ? selected : focusStep(steps);
  const index = steps.findIndex((s) => s.key === key);
  const step = steps[index];
  const toldIn = (id: string) => data.stories.filter((s) => s.roundIds.includes(id)).map((s) => s.title);
  const remove = (r: Round) => window.confirm('Delete this round and its questions?') && apply(removeRound(app.id, r.id), 'Deleted the round');
  const startDebrief = () => {
    const { round, how } = toDebrief(app);
    debrief.start(app.id, round, how);
  };

  return (
    <div className="flex flex-col gap-6">
      <PrepSummary app={app} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink">Rounds</h2>
        <div className="flex gap-2">
          {on && !debrief.mine && (
            <Button small variant="primary" onClick={startDebrief}>
              <Icon name="spark" size={13} />
              Debrief a round
            </Button>
          )}
          <Button small onClick={() => setEditing({ round: blankRound(), isNew: true })}>
            <Icon name="plus" size={13} />
            Add round
          </Button>
        </div>
      </div>
      <DebriefChat app={app} />
      {step ? (
        <div className="grid items-start gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
          <div className="md:sticky md:top-20">
            <StepList steps={steps} selected={key} onSelect={onSelect} />
          </div>
          <StepDetail
            key={step.key}
            step={step}
            index={index}
            onLog={() => setEditing({ round: { ...blankRound(), kind: step.prep ? kindOf(step.prep) : 'other', title: step.name.replace(/\s*\([^)]*\)\s*/g, ' ').trim(), on: today }, isNew: true })}
            logged={
              step.round && (
                <LoggedRound
                  round={step.round}
                  stories={toldIn(step.round.id)}
                  review={on || step.round.review ? <RoundReview app={app} round={step.round} /> : undefined}
                  onEdit={() => step.round && setEditing({ round: step.round, isNew: false })}
                  onRemove={() => step.round && remove(step.round)}
                  onDebrief={on && step.round.on <= today ? () => step.round && debrief.start(app.id, step.round, 'logged') : undefined}
                />
              )
            }
          />
        </div>
      ) : (
        <p className="text-sm text-ink-3">No rounds yet. Add one as soon as it is scheduled; fill in the questions and how it went afterwards.</p>
      )}
      <RoundDrawer appId={app.id} round={editing?.round ?? null} isNew={editing?.isNew ?? false} onClose={() => setEditing(null)} />
    </div>
  );
}
