import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Field, Select } from '../../../../design-system/form/Field';
import { Segmented } from '../../../../design-system/Segmented';
import { LANES } from '../../model/lanes';
import { rankFor } from '../../model/resume';
import type { Lane, TrackerData } from '../../model/types';
import { BuilderRow } from './BuilderRow';
import { PickedList } from './PickedList';
import { TailorPanel } from './TailorPanel';
import { useResumeDraft } from './useResumeDraft';

type Props = { data: TrackerData; year: number; onSaveVersion: (targetId: string | undefined, bullets: string) => void };

const LANE_OPTIONS = (Object.keys(LANES) as Lane[]).map((value) => ({ value, label: LANES[value] }));

/** Pick a lane (or tailor to a job), and the bullets that suit it rise to the top. Tick and order the ones you want. */
export function ResumeBuilder({ data, year, onSaveVersion }: Props) {
  const targets = data.targets.filter((t) => t.year === year);
  const [targetId, setTargetId] = useState(targets[0]?.id ?? '');
  const r = useResumeDraft();
  const target = data.targets.find((t) => t.id === targetId);
  const ranked = rankFor(data.accomplishments, target, r.lane);

  if (!ranked.length)
    return (
      <EmptyState icon="star" title="No work accomplishments to build from">
        Tell the journal about a few wins first. Each one becomes a bullet, tagged by lane.
      </EmptyState>
    );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <div className="flex flex-col gap-4">
        <TailorPanel accs={data.accomplishments} profile={data.profile} />
        <div className="flex flex-wrap items-end gap-3">
          <Segmented id="resume-lane" label="Lane" value={r.lane} options={LANE_OPTIONS} onChange={r.setLane} />
          {targets.length > 0 && (
            <Field label="Stack from" className="w-56">
              <Select value={targetId} options={[{ value: '', label: 'No target' }, ...targets.map((t) => ({ value: t.id, label: t.title }))]} onChange={setTargetId} />
            </Field>
          )}
          <Button small variant="ghost" onClick={() => r.setPicked(ranked.slice(0, 6).map((x) => x.acc.id))}>
            Pick the top six
          </Button>
        </div>
        <ul className="flex flex-col gap-2">
          {ranked.map((x) => (
            <BuilderRow key={x.acc.id} ranked={x} picked={r.picked.includes(x.acc.id)} onToggle={() => r.toggle(x.acc.id)} />
          ))}
        </ul>
      </div>
      <PickedList accs={data.accomplishments} onSaveVersion={(text) => onSaveVersion(target?.id, text)} />
    </div>
  );
}
