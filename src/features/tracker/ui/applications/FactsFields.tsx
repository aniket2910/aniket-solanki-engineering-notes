import { FormSection } from '../../../../design-system/Drawer';
import { SingleChips, YesNo } from '../../../../design-system/form/Chips';
import { Field, NumberInput, TextInput } from '../../../../design-system/form/Field';
import { TagInput } from '../../../../design-system/form/TagInput';
import type { Facts, Target } from '../../model/types';
import { SIZES, WORK_MODES } from '../options';

type Props = { value: Facts; target?: Target; onChange: (patch: Partial<Facts>) => void };

/** What you know about the opening. The fit verdict compares these with the target. */
export function FactsFields({ value: f, target, onChange }: Props) {
  const currency = target?.currency ?? 'INR';
  return (
    <>
      <FormSection title="What you know">
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Pay from (${currency}, yearly)`}>
            <NumberInput value={f.salaryMin} onChange={(salaryMin) => onChange({ salaryMin })} />
          </Field>
          <Field label="Pay up to">
            <NumberInput value={f.salaryMax} onChange={(salaryMax) => onChange({ salaryMax })} />
          </Field>
        </div>
        <Field label="Location">
          <TextInput value={f.location} onChange={(e) => onChange({ location: e.target.value })} placeholder="Bengaluru" />
        </Field>
        <Field label="Work mode">
          <SingleChips label="Work mode" options={WORK_MODES} value={f.workMode} onChange={(workMode) => onChange({ workMode })} />
        </Field>
        <Field label="Company size">
          <SingleChips label="Company size" options={SIZES} value={f.size} onChange={(size) => onChange({ size })} />
        </Field>
        <Field label="Their stack">
          <TagInput label="Their stack" value={f.stack} onChange={(stack) => onChange({ stack })} placeholder="React, Go, Kafka" />
        </Field>
      </FormSection>

      {target && (target.mustHaves.length > 0 || target.dealBreakers.length > 0) && (
        <FormSection title={`Against “${target.title}”`}>
          <p className="-mt-2 text-xs text-ink-4">Leave a line unanswered until you know.</p>
          <div className="flex flex-col divide-y divide-line">
            {target.mustHaves.map((m) => (
              <YesNo key={m} label={m} yes="Met" no="Not met" value={f.mustHaves[m]} onChange={(v) => onChange({ mustHaves: patch(f.mustHaves, m, v) })} />
            ))}
            {target.dealBreakers.map((d) => (
              <YesNo key={d} label={d} yes="Not here" no="Present" value={invert(f.dealBreakers[d])} onChange={(v) => onChange({ dealBreakers: patch(f.dealBreakers, d, invert(v)) })} />
            ))}
          </div>
        </FormSection>
      )}
    </>
  );
}

// A deal-breaker is stored as "present: true"; on screen "Not here" is the good (green) answer.
const invert = (v: boolean | undefined) => (v === undefined ? undefined : !v);

function patch(rec: Record<string, boolean>, key: string, v: boolean | undefined) {
  const next = { ...rec };
  if (v === undefined) delete next[key];
  else next[key] = v;
  return next;
}
