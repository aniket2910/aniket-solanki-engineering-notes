import { FormSection } from '../../../../design-system/Drawer';
import { Field, Select, TextArea, TextInput } from '../../../../design-system/form/Field';
import type { Application, Target } from '../../model/types';
import { appYear } from '../../model/years';
import { useTracker } from '../../store/useTracker';
import { SOURCE_OPTIONS, STATUS_OPTIONS } from '../options';

type Props = { value: Application; targets: Target[]; onChange: (patch: Partial<Application>) => void };

/** Company, role, where it came from, where it stands, and what happens next. */
export function OpeningFields({ value: a, targets, onChange }: Props) {
  const { data } = useTracker();
  const targetOptions = [{ value: '', label: 'No target' }, ...targets.filter((t) => t.year === appYear(a) || t.id === a.targetId).map((t) => ({ value: t.id, label: t.title }))];
  return (
    <>
      <FormSection title="The opening">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Company">
            <TextInput autoFocus required value={a.company} onChange={(e) => onChange({ company: e.target.value })} placeholder="Acme" />
          </Field>
          <Field label="Role">
            <TextInput value={a.role} onChange={(e) => onChange({ role: e.target.value })} placeholder="Software Engineer II, Frontend" />
          </Field>
          <Field label="Target">
            <Select value={a.targetId ?? ''} options={targetOptions} onChange={(v) => onChange({ targetId: v || undefined })} />
          </Field>
          <Field label="Source">
            <Select value={a.source} options={SOURCE_OPTIONS} onChange={(v) => onChange({ source: v as Application['source'] })} />
          </Field>
          <Field label="Resume version">
            <TextInput list="resume-versions" value={a.resume} onChange={(e) => onChange({ resume: e.target.value })} placeholder="frontend-v3" />
            <datalist id="resume-versions">
              {data.resumes.map((r) => (
                <option key={r.id} value={r.name} />
              ))}
            </datalist>
          </Field>
        </div>
        <Field label="Job description link">
          <TextInput type="url" value={a.jdUrl} onChange={(e) => onChange({ jdUrl: e.target.value })} placeholder="https://" />
        </Field>
      </FormSection>

      <FormSection title="Where it stands">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Status">
            <Select value={a.status} options={STATUS_OPTIONS} onChange={(v) => onChange({ status: v as Application['status'] })} />
          </Field>
          <Field label="Applied on" hint="Files it under that year">
            <TextInput type="date" value={a.appliedOn ?? ''} onChange={(e) => onChange({ appliedOn: e.target.value || undefined })} />
          </Field>
          {a.status === 'rejected-after-interview' && (
            <Field label="Ended at round" className="sm:col-span-2">
              <TextInput value={a.endedAtRound} onChange={(e) => onChange({ endedAtRound: e.target.value })} placeholder="System design" />
            </Field>
          )}
          <Field label="Next step">
            <TextInput value={a.nextAction} onChange={(e) => onChange({ nextAction: e.target.value })} placeholder="Follow up with the recruiter" />
          </Field>
          <Field label="By">
            <TextInput type="date" value={a.nextActionOn ?? ''} onChange={(e) => onChange({ nextActionOn: e.target.value || undefined })} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Job description">
        <TextArea aria-label="Job description text" value={a.jdText} onChange={(e) => onChange({ jdText: e.target.value })} placeholder="Paste the JD, so it is still here when the posting is gone" />
      </FormSection>
    </>
  );
}
