import { FormSection } from '../../../design-system/Drawer';
import { Field, Select, TextArea, TextInput } from '../../../design-system/form/Field';
import { TagInput } from '../../../design-system/form/TagInput';
import type { Answer, AnswerTopic, Story } from '../../tracker/model/journalTypes';
import { isTopic, TOPICS } from '../model/answers';

type Props = { value: Answer; stories: Story[]; onChange: (patch: Partial<Answer>) => void };

/** Your answer to one question: where it belongs, how else it gets asked, and what you say. */
export function AnswerFields({ value: a, stories, onChange }: Props) {
  const storyOptions = [{ value: '', label: 'No story' }, ...stories.map((s) => ({ value: s.id, label: s.title }))];
  return (
    <>
      <FormSection title="Question">
        <Field label="Topic">
          <Select value={a.topic} options={TOPICS.map((t) => ({ value: t.id, label: t.label }))} onChange={(v) => isTopic(v) && onChange({ topic: v as AnswerTopic })} />
        </Field>
        <Field label="Question">
          <TextInput autoFocus value={a.question} onChange={(e) => onChange({ question: e.target.value })} placeholder="Tell me about yourself" />
        </Field>
        <Field label="Also asked as" hint="Other wordings, so you recognise it in the room.">
          <TagInput label="Also asked as" value={a.also} onChange={(also) => onChange({ also })} placeholder="Walk me through your background" />
        </Field>
        <Field label="Draws on">
          <Select value={a.storyId ?? ''} options={storyOptions} onChange={(v) => onChange({ storyId: v || undefined })} />
        </Field>
      </FormSection>
      <FormSection title="Your answer">
        <Field label="What you say" hint="Markdown: **bold** labels, lists, and the follow-ups with their answers.">
          <TextArea className="min-h-72 font-mono text-[13px]" value={a.answer} onChange={(e) => onChange({ answer: e.target.value })} />
        </Field>
      </FormSection>
    </>
  );
}
