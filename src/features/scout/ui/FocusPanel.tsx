import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../design-system/Button';
import { MultiChips } from '../../../design-system/form/Chips';
import { Field, NumberInput } from '../../../design-system/form/Field';
import { TagInput } from '../../../design-system/form/TagInput';
import { trackPath } from '../../tracker/paths';
import { money, WORK_MODES } from '../../tracker/ui/options';
import { unique } from '../model/skills';
import type { Focus } from '../model/types';

type Props = { focus: Focus; usual: Focus; changed: boolean; skills: string[]; currency: string; onChange: (f: Focus | null) => void };

const asOptions = (items: string[]) => items.map((value) => ({ value, label: value }));

/** Your preferences, ready to click. They steer the next search and re-sort the results you already have. */
export function FocusPanel({ focus, usual, changed, skills, currency, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<Focus>) => onChange({ ...focus, ...patch });
  const summary = [focus.skills.join(', '), focus.locations.join(', '), focus.salaryMin && `${money(focus.salaryMin, currency)}+`, focus.maxYears !== undefined && `asks for up to ${focus.maxYears} years`];

  return (
    <section aria-label="My preferences" className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6 shadow-s">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-semibold text-ink">My preferences</h2>
          <p className="text-sm text-ink-3">{summary.filter(Boolean).join(' · ') || 'Nothing set yet, so every job counts as a match.'}</p>
        </div>
        <div className="flex gap-1">
          {changed && (
            <Button variant="ghost" small onClick={() => onChange(null)}>
              Back to my target
            </Button>
          )}
          <Button small aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Done' : 'Change'}
          </Button>
        </div>
      </div>
      {open && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-ink-3">Skills the job must use (any one of them)</span>
            <MultiChips label="Skills" options={asOptions(unique([...usual.skills, ...focus.skills, ...skills]))} value={focus.skills} onChange={(v) => set({ skills: v })} />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Locations">
              <TagInput label="Locations" value={focus.locations} onChange={(locations) => set({ locations })} placeholder="Bengaluru, Remote…" />
            </Field>
            <Field label="Culture I want">
              <TagInput label="Culture I want" value={focus.cultureWants} onChange={(cultureWants) => set({ cultureWants })} placeholder="Ownership, work-life balance…" />
            </Field>
            <Field label={`Minimum pay a year (${currency})`} hint={focus.salaryMin ? money(focus.salaryMin, currency) : undefined}>
              <NumberInput step={currency === 'INR' ? 100_000 : 5000} value={focus.salaryMin} onChange={(salaryMin) => set({ salaryMin })} />
            </Field>
            <Field label="Skip jobs that ask for more years than">
              <NumberInput value={focus.maxYears} onChange={(maxYears) => set({ maxYears })} />
            </Field>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-ink-3">Work mode</span>
            <MultiChips label="Work mode" options={WORK_MODES} value={focus.workModes} onChange={(workModes) => set({ workModes })} />
          </div>
          <p className="text-xs text-ink-4">
            Changes here are only for Job Scout. Must-haves and deal-breakers come from your <Link to={trackPath.targets}>target</Link>.
          </p>
        </div>
      )}
    </section>
  );
}
