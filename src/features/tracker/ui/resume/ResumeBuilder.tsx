import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Field, Select } from '../../../../design-system/form/Field';
import { Segmented } from '../../../../design-system/Segmented';
import { LANES } from '../../model/lanes';
import { rankFor } from '../../model/resume';
import type { Lane, TrackerData } from '../../model/types';
import { BuilderRow } from './BuilderRow';
import { JobPanel } from './JobPanel';
import { PickedList } from './PickedList';
import { TailorPanel } from './TailorPanel';
import { useResumeDraft } from './useResumeDraft';

type Props = { data: TrackerData; year: number; onSaveVersion: (targetId: string | undefined, bullets: string) => void };

const LANE_OPTIONS = (Object.keys(LANES) as Lane[]).map((value) => ({ value, label: LANES[value] }));

/** Say what kind of role it is for (or tailor to a job): its summary is used and the bullets tagged for it rise to the top. */
export function ResumeBuilder({ data, year, onSaveVersion }: Props) {
  const targets = data.targets.filter((t) => t.year === year);
  const [targetId, setTargetId] = useState(targets[0]?.id ?? '');
  const r = useResumeDraft();
  const target = data.targets.find((t) => t.id === targetId);
  // A job from Job Scout ranks the bullets by its own skills.
  const ranked = rankFor(data.accomplishments, r.job ? { stack: r.job.stack } : target, r.lane);
  const pickTop = () => r.setPicked(ranked.slice(0, 6).map((x) => x.acc.id));

  if (!ranked.length)
    return (
      <EmptyState icon="star" title="No work accomplishments to build from">
        Tell the journal about a few wins first. Each one becomes a bullet, tagged with the kinds of role it suits.
      </EmptyState>
    );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex flex-col gap-4">
        {r.job && <JobPanel job={r.job} skills={[...new Set(ranked.flatMap((x) => x.matched))]} onPick={pickTop} onClear={() => r.setJob(undefined)} />}
        <TailorPanel key={r.job?.id} accs={data.accomplishments} profile={data.profile} />
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-3">This resume is for a</span>
            <Segmented id="resume-lane" label="Kind of role this resume is for" value={r.lane} options={LANE_OPTIONS} onChange={r.setLane} />
          </div>
          {targets.length > 0 && !r.job && (
            <Field label="Rank against a target job" hint="Bullets with its skills rise first." className="w-64">
              <Select value={targetId} options={[{ value: '', label: 'No target, rank by kind of role' }, ...targets.map((t) => ({ value: t.id, label: t.title }))]} onChange={setTargetId} />
            </Field>
          )}
          <Button small variant="ghost" onClick={pickTop}>
            Pick the top six
          </Button>
        </div>
        <ul className="flex flex-col gap-2">
          {ranked.map((x) => (
            <BuilderRow key={x.acc.id} ranked={x} picked={r.picked.includes(x.acc.id)} onToggle={() => r.toggle(x.acc.id)} />
          ))}
        </ul>
      </div>
      <PickedList data={data} onSaveVersion={(text) => onSaveVersion(target?.id, text)} />
    </div>
  );
}
