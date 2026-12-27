import { useDeferredValue, useMemo, useState } from 'react';
import { Button } from '../../../design-system/Button';
import { MultiChips } from '../../../design-system/form/Chips';
import { DateInput, Field, TimeInput } from '../../../design-system/form/Field';
import { Range } from '../../../design-system/form/Range';
import { Stepper } from '../../../design-system/form/Stepper';
import { Section } from '../../../design-system/Page';
import { SUBJECTS } from '../catalog';
import { hours } from '../model/clock';
import { pace } from '../model/pace';
import { mostStudy, trackMinutes } from '../model/shares';
import type { PlanGroup, PlanSettings, Progress } from '../model/types';
import { PaceNote } from './PaceNote';
import { Timetable } from './Timetable';

const TIMES: { key: 'morning' | 'lunch' | 'dinner' | 'free' | 'jobs'; label: string }[] = [
  { key: 'morning', label: 'Bath and breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'free', label: 'Free time' },
  { key: 'jobs', label: 'Job applications' },
];

type Props = { initial: PlanSettings; catalog: PlanGroup[]; progress: Progress; today: string; isNew: boolean; onSave: (s: PlanSettings) => void };

/** Your dates, day and subjects, with the timetable and finish date they give, updated as you change them. */
export function SetupForm({ initial, catalog, progress, today, isNew, onSave }: Props) {
  const [s, setS] = useState(initial);
  const set = (patch: Partial<PlanSettings>) => setS((cur) => ({ ...cur, ...patch }));
  const groups = catalog.filter((g) => s.subjects.includes(g.subject));
  const most = mostStudy(s, groups);
  const plan = { ...s, study: Math.min(s.study, most) };
  // The timetable and finish date are worked out a moment later, so dragging a slider stays smooth.
  const later = useDeferredValue(s);
  const result = useMemo(() => {
    const picked = catalog.filter((g) => later.subjects.includes(g.subject));
    const settings = { ...later, study: Math.min(later.study, mostStudy(later, picked)) };
    return { settings, minutes: trackMinutes(settings.study, picked), pace: picked.length ? pace(picked, progress, settings, today) : null };
  }, [later, catalog, progress, today]);
  const ok = s.start && s.wake && s.sleep && s.subjects.length > 0;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <form className="flex flex-col gap-10" onSubmit={(e) => (e.preventDefault(), ok && onSave(plan))}>
        <Section title="When">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start">
              <DateInput value={s.start} onChange={(start) => start && set({ start })} />
            </Field>
            <Range label="Length" value={s.days} min={7} max={60} step={1} show={`${s.days} days`} onChange={(days) => set({ days })} />
          </div>
        </Section>
        <Section title="Your day">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Wake up">
              <TimeInput value={s.wake} onChange={(wake) => set({ wake })} />
            </Field>
            <Field label="Sleep">
              <TimeInput value={s.sleep} onChange={(sleep) => set({ sleep })} />
            </Field>
          </div>
          <div className="rounded-m border border-line bg-surface px-4 py-1">
            {TIMES.map((t) => <Stepper key={t.key} label={t.label} unit="min" value={s[t.key]} max={300} step={5} onChange={(v) => set({ [t.key]: v })} />)}
          </div>
          <Range label="Study each day" value={plan.study} min={30} max={most} step={30} show={hours(plan.study)} hint={`Up to ${hours(most)} fits in your day.`} onChange={(study) => set({ study })} />
        </Section>
        <Section title="What to cover">
          <MultiChips label="Subjects" options={SUBJECTS.map((x) => ({ value: x.id, label: x.title }))} value={s.subjects} onChange={(subjects) => set({ subjects })} />
        </Section>
        <div className="flex flex-col items-start gap-4">
          {ok && result.pace && <PaceNote pace={result.pace} />}
          <Button type="submit" variant="primary" disabled={!ok}>
            {isNew ? 'Make my plan' : 'Save and plan again'}
          </Button>
        </div>
      </form>
      {s.wake && s.sleep && <Timetable settings={result.settings} minutes={result.minutes} />}
    </div>
  );
}
