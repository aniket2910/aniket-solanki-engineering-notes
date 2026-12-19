import { FormSection } from '../../../../design-system/Drawer';
import { Field, Select, TextArea, TextInput } from '../../../../design-system/form/Field';
import type { ResumeVersion, Target } from '../../model/types';

type Props = { value: ResumeVersion; targets: Target[]; taken: boolean; onChange: (patch: Partial<ResumeVersion>) => void };

/** A resume version. Its name is what you type in an application's "Resume" field. */
export function ResumeFields({ value: r, targets, taken, onChange }: Props) {
  const targetOptions = [{ value: '', label: 'Any target' }, ...targets.map((t) => ({ value: t.id, label: `${t.year} · ${t.title}` }))];
  return (
    <FormSection title="Resume version">
      <Field label="Name" hint={taken ? 'Another version already has this name.' : 'Applications that list this name in their Resume field count towards it.'}>
        <TextInput autoFocus value={r.name} onChange={(e) => onChange({ name: e.target.value })} placeholder="frontend-v3" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Made on">
          <TextInput type="date" value={r.createdOn} onChange={(e) => onChange({ createdOn: e.target.value })} />
        </Field>
        <Field label="Written for">
          <Select value={r.targetId ?? ''} options={targetOptions} onChange={(v) => onChange({ targetId: v || undefined })} />
        </Field>
      </div>
      <Field label="Where the file is" hint="A path on this machine or a link. The file itself is not stored here.">
        <TextInput value={r.link} onChange={(e) => onChange({ link: e.target.value })} placeholder="~/Documents/resume/frontend-v3.pdf" />
      </Field>
      <Field label="Notes" hint="What changed from the last version, or the bullets you used.">
        <TextArea value={r.notes} onChange={(e) => onChange({ notes: e.target.value })} />
      </Field>
    </FormSection>
  );
}
