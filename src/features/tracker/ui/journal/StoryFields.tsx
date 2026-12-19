import { FormSection } from '../../../../design-system/Drawer';
import { Field, Select, TextArea, TextInput } from '../../../../design-system/form/Field';
import { TagInput } from '../../../../design-system/form/TagInput';
import type { Accomplishment, Application, Story } from '../../model/types';
import { RoundPicker } from './RoundPicker';

type Props = { value: Story; accomplishments: Accomplishment[]; apps: Application[]; onChange: (patch: Partial<Story>) => void };

const STAR = [
  { key: 'situation', label: 'Situation' },
  { key: 'task', label: 'Task', hint: 'What was yours to do.' },
  { key: 'action', label: 'Action', hint: 'Say "I", not "we".' },
  { key: 'result', label: 'Result' },
] as const;

/** A behavioural answer in STAR shape, the questions it answers, and the rounds where you told it. */
export function StoryFields({ value: s, accomplishments, apps, onChange }: Props) {
  const accOptions = [{ value: '', label: 'Not linked' }, ...accomplishments.map((a) => ({ value: a.id, label: `${a.year} · ${a.title}` }))];
  return (
    <>
      <FormSection title="Story">
        <Field label="Title">
          <TextInput autoFocus value={s.title} onChange={(e) => onChange({ title: e.target.value })} placeholder="The migration nobody wanted" />
        </Field>
        <Field label="Built on">
          <Select value={s.accomplishmentId ?? ''} options={accOptions} onChange={(v) => onChange({ accomplishmentId: v || undefined })} />
        </Field>
        <Field label="Answers" hint="The questions it fits, so you can find it in a hurry.">
          <TagInput label="Answers" value={s.prompts} onChange={(prompts) => onChange({ prompts })} placeholder="a conflict, a failure…" />
        </Field>
      </FormSection>
      <FormSection title="STAR">
        {STAR.map((f) => (
          <Field key={f.key} label={f.label} hint={'hint' in f ? f.hint : undefined}>
            <TextArea className="min-h-20" value={s[f.key]} onChange={(e) => onChange({ [f.key]: e.target.value })} />
          </Field>
        ))}
      </FormSection>
      <FormSection title="Told in">
        <RoundPicker apps={apps} value={s.roundIds} onChange={(roundIds) => onChange({ roundIds })} />
      </FormSection>
    </>
  );
}
