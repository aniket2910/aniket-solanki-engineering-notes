import { FormSection } from '../../../../design-system/Drawer';
import { Field, TextArea, TextInput } from '../../../../design-system/form/Field';
import { TagInput } from '../../../../design-system/form/TagInput';
import { LANES } from '../../model/lanes';
import type { Lane, Profile } from '../../model/types';

type Props = { value: Profile; onChange: (patch: Partial<Profile>) => void };

const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);

/** The parts of a resume that are not bullets. They stay in your data file, never in the repo. */
export function ProfileFields({ value: p, onChange }: Props) {
  return (
    <>
      <FormSection title="Contact">
        <Field label="Full name" hint="Also names the PDF: First_Last_Company_Resume.pdf">
          <TextInput autoFocus value={p.name} onChange={(e) => onChange({ name: e.target.value })} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Email">
            <TextInput type="email" value={p.email} onChange={(e) => onChange({ email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <TextInput value={p.phone} onChange={(e) => onChange({ phone: e.target.value })} />
          </Field>
        </div>
        <Field label="Location">
          <TextInput value={p.location} onChange={(e) => onChange({ location: e.target.value })} placeholder="Bengaluru, India" />
        </Field>
        <Field label="Links" hint="GitHub, LinkedIn, portfolio, written without https://">
          <TagInput label="Links" value={p.links} onChange={(links) => onChange({ links })} placeholder="github.com/you" />
        </Field>
      </FormSection>
      <FormSection title="Summaries, one per lane">
        {(Object.keys(LANES) as Lane[]).map((l) => (
          <Field key={l} label={LANES[l]}>
            <TextArea className="min-h-16" value={p.summaries[l] ?? ''} onChange={(e) => onChange({ summaries: { ...p.summaries, [l]: e.target.value } })} />
          </Field>
        ))}
      </FormSection>
      <FormSection title="Skills and education">
        <Field label="Skills" hint="One line each, like “Frontend: React, Next.js, TypeScript”.">
          <TextArea className="min-h-24" defaultValue={p.skills.join('\n')} onChange={(e) => onChange({ skills: lines(e.target.value) })} />
        </Field>
        <Field label="Education" hint="One line each.">
          <TextArea className="min-h-16" defaultValue={p.education.join('\n')} onChange={(e) => onChange({ education: lines(e.target.value) })} />
        </Field>
      </FormSection>
    </>
  );
}
