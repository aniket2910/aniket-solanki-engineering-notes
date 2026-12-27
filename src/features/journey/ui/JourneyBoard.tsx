import { useMemo, useState, type ReactNode } from 'react';
import { Section } from '../../../design-system/Page';
import { Practice } from '../../activity/ui/Practice';
import { saveAccomplishment } from '../../tracker/model/journal';
import type { Accomplishment } from '../../tracker/model/types';
import { apply } from '../../tracker/store/useTracker';
import { AccomplishmentFields } from '../../tracker/ui/journal/AccomplishmentFields';
import { EditDrawer, type Editing } from '../../tracker/ui/journal/EditDrawer';
import { dayOf, fullSpan } from '../model/line';
import { confirmed } from '../model/qualities';
import type { Journey } from '../useJourney';
import { DayPanel } from './DayPanel';
import { GrowthCard } from './GrowthCard';
import { Streak } from './Streak';
import { useSpan } from './useSpan';

type Props = { j: Journey; children?: (edit: (entryId: string) => void) => ReactNode };

/** The line, the day you point at, your streak and what you work on. All of them follow the same picked day. */
export function JourneyBoard({ j, children }: Props) {
  const full = useMemo(() => fullSpan(j.values[0].day, dayOf(j.today)), [j.values, j.today]);
  const { span, set, glide } = useSpan(full);
  const [picked, setPicked] = useState<string>();
  const [editing, setEditing] = useState<Editing<Accomplishment>>(null);
  const { roles, accomplishments } = j.data;
  const edit = (id: string) => {
    const item = accomplishments.find((a) => a.id === id);
    if (item) setEditing({ item, isNew: false });
  };
  // Until you pick a day, the panel opens on your last active one.
  const latest = useMemo(() => Object.keys(j.days).sort().at(-1) ?? j.today, [j.days, j.today]);

  return (
    <>
      <GrowthCard j={j} full={full} span={span} set={set} glide={glide} picked={picked} onPick={setPicked} />
      <DayPanel j={j} day={picked ?? latest} onDay={setPicked} onEdit={edit} />
      <Streak days={j.days} today={j.today} picked={picked} onPick={setPicked} />
      {j.activity.accounts.length > 0 && <Section title="What you work on"><Practice activity={j.activity} /></Section>}
      {children?.(edit)}
      <EditDrawer editing={editing} noun="entry" valid={(d) => !!d.title.trim()} onSave={(d) => apply(saveAccomplishment({ ...confirmed(d), title: d.title.trim() }))} onClose={() => setEditing(null)}>
        {(d, change) => <AccomplishmentFields value={d} roles={roles} onChange={change} />}
      </EditDrawer>
    </>
  );
}
