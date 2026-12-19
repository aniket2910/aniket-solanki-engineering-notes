import { FormSection } from '../../../../design-system/Drawer';
import { Field, TextArea, TextInput } from '../../../../design-system/form/Field';
import type { Role } from '../../model/types';

type Props = { value: Role; onChange: (patch: Partial<Role>) => void };

/** One job. Months are enough; leave the end empty while you are still there. */
export function RoleFields({ value: r, onChange }: Props) {
  return (
    <FormSection title="Role">
      <Field label="Company">
        <TextInput autoFocus value={r.company} onChange={(e) => onChange({ company: e.target.value })} />
      </Field>
      <Field label="Title">
        <TextInput value={r.title} onChange={(e) => onChange({ title: e.target.value })} placeholder="Software Engineer II" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Started">
          <TextInput type="month" value={r.start} onChange={(e) => onChange({ start: e.target.value })} />
        </Field>
        <Field label="Ended" hint="Empty means current.">
          <TextInput type="month" value={r.end ?? ''} onChange={(e) => onChange({ end: e.target.value || undefined })} />
        </Field>
      </div>
      <Field label="Location">
        <TextInput value={r.location} onChange={(e) => onChange({ location: e.target.value })} placeholder="Pune, hybrid" />
      </Field>
      <Field label="What the job was" hint="Two lines on the team, the product and your scope.">
        <TextArea className="min-h-20" value={r.summary} onChange={(e) => onChange({ summary: e.target.value })} />
      </Field>
    </FormSection>
  );
}
