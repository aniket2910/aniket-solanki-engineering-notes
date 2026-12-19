import { FormSection } from '../../../../design-system/Drawer';
import { MultiChips } from '../../../../design-system/form/Chips';
import { Field, NumberInput, Select, TextArea, TextInput } from '../../../../design-system/form/Field';
import { TagInput } from '../../../../design-system/form/TagInput';
import type { Target } from '../../model/types';
import { CURRENCIES, SIZES, WORK_MODES } from '../options';

type Props = { value: Target; onChange: (patch: Partial<Target>) => void };

/** Every criterion a target holds. The fit check compares applications against these. */
export function TargetFields({ value: t, onChange }: Props) {
  return (
    <>
      <FormSection title="The role">
        <Field label="What you are aiming for" hint="For example: SDE-2 Frontend, Senior Backend Engineer">
          <TextInput autoFocus required value={t.title} onChange={(e) => onChange({ title: e.target.value })} placeholder="SDE-2 Frontend" />
        </Field>
        <Field label="Year">
          <NumberInput value={t.year} onChange={(year) => onChange({ year: year ?? t.year })} min={2000} max={2100} />
        </Field>
      </FormSection>

      <FormSection title="Pay (yearly)">
        <div className="grid grid-cols-[6rem_1fr_1fr] gap-3">
          <Field label="Currency">
            <Select value={t.currency} options={CURRENCIES} onChange={(currency) => onChange({ currency })} />
          </Field>
          <Field label="Minimum" hint="Below this is a no">
            <NumberInput value={t.salaryMin} onChange={(salaryMin) => onChange({ salaryMin })} placeholder="3000000" />
          </Field>
          <Field label="Ideal">
            <NumberInput value={t.salaryIdeal} onChange={(salaryIdeal) => onChange({ salaryIdeal })} placeholder="4000000" />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Where and how">
        <Field label="Locations" hint="Press Enter after each city">
          <TagInput label="Locations" value={t.locations} onChange={(locations) => onChange({ locations })} placeholder="Bengaluru, Pune" />
        </Field>
        <Field label="Work mode">
          <MultiChips label="Work mode" options={WORK_MODES} value={t.workModes} onChange={(workModes) => onChange({ workModes })} />
        </Field>
        <Field label="Company size">
          <MultiChips label="Company size" options={SIZES} value={t.sizes} onChange={(sizes) => onChange({ sizes })} />
        </Field>
        <Field label="Tech stack you prefer">
          <TagInput label="Tech stack" value={t.stack} onChange={(stack) => onChange({ stack })} placeholder="React, TypeScript, Node.js" />
        </Field>
      </FormSection>

      <FormSection title="Culture and bar">
        <Field label="Bare minimum" hint="Each one is a yes or no per application. A no puts it below the bar.">
          <TagInput label="Bare minimum" value={t.mustHaves} onChange={(mustHaves) => onChange({ mustHaves })} placeholder="Product company, 2 rounds max of DSA" />
        </Field>
        <Field label="Culture you want">
          <TagInput label="Culture you want" value={t.cultureWants} onChange={(cultureWants) => onChange({ cultureWants })} placeholder="Ownership, code review, no on-call hell" />
        </Field>
        <Field label="Deal-breakers" hint="If any of these is true for a company, it is below the bar.">
          <TagInput label="Deal-breakers" value={t.dealBreakers} onChange={(dealBreakers) => onChange({ dealBreakers })} placeholder="Service-based, bond period" />
        </Field>
        <Field label="Notes">
          <TextArea value={t.notes} onChange={(e) => onChange({ notes: e.target.value })} placeholder="Why this target, what you are optimising for" />
        </Field>
      </FormSection>
    </>
  );
}
