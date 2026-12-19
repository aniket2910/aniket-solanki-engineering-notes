import { useEffect, useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Drawer, FormSection } from '../../../../design-system/Drawer';
import { SingleChips } from '../../../../design-system/form/Chips';
import { Field, Select, TextArea, TextInput } from '../../../../design-system/form/Field';
import { saveRound } from '../../model/edits';
import { isoToday } from '../../model/empty';
import { topicFor } from '../../model/rounds';
import type { Round, RoundKind } from '../../model/types';
import { apply } from '../../store/useTracker';
import { KIND_OPTIONS, OUTCOME_OPTIONS, WENT_OPTIONS } from '../options';
import { DebriefSection } from './DebriefSection';
import { QuestionsEditor } from './QuestionsEditor';

type Props = { appId: string; round: Round | null; isNew: boolean; onClose: () => void };

/** Log a round before it happens (date, type) and fill in the rest after: questions, how it went, their feedback. */
export function RoundDrawer({ appId, round, isNew, onClose }: Props) {
  const [r, setR] = useState<Round | null>(round);
  useEffect(() => {
    if (round) setR(round);
  }, [round]);
  const set = (p: Partial<Round>) => r && setR({ ...r, ...p });

  const save = () => {
    if (!r) return;
    apply(saveRound(appId, { ...r, title: r.title.trim(), questions: r.questions.filter((q) => q.text.trim()) }));
    onClose();
  };

  return (
    <Drawer
      open={round !== null}
      title={isNew ? 'New round' : 'Edit round'}
      onClose={onClose}
      onSubmit={save}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            {isNew ? 'Add round' : 'Save'}
          </Button>
        </>
      }
    >
      {r && (
        <>
          <FormSection title="The round">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Type">
                <Select value={r.kind} options={KIND_OPTIONS} onChange={(k) => set({ kind: k as RoundKind })} />
              </Field>
              <Field label="Name (optional)">
                <TextInput value={r.title} onChange={(e) => set({ title: e.target.value })} placeholder="Round 2, Bar raiser" />
              </Field>
              <Field label="Date">
                <TextInput type="date" required value={r.on} onChange={(e) => set({ on: e.target.value })} />
              </Field>
              <Field label="Time">
                <TextInput type="time" value={r.time} onChange={(e) => set({ time: e.target.value })} />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Ran for (minutes)">
                <TextInput type="number" min={1} value={r.minutes ?? ''} onChange={(e) => set({ minutes: Number(e.target.value) || undefined })} />
              </Field>
              <Field label="Planned (minutes)">
                <TextInput type="number" min={1} value={r.plannedMinutes ?? ''} onChange={(e) => set({ plannedMinutes: Number(e.target.value) || undefined })} />
              </Field>
            </div>
            <Field label="Interviewer">
              <TextInput value={r.interviewer} onChange={(e) => set({ interviewer: e.target.value })} placeholder="Name, role" />
            </Field>
          </FormSection>
          {r.on <= isoToday() && <DebriefSection round={r} onRound={setR} />}
          <FormSection title="Questions asked">
            <QuestionsEditor value={r.questions} defaultTopic={topicFor(r.kind)} onChange={(questions) => set({ questions })} />
          </FormSection>
          <FormSection title="How it went">
            <Field label="Your feeling">
              <SingleChips label="Your feeling" options={WENT_OPTIONS} value={r.went} onChange={(went) => set({ went })} />
            </Field>
            <Field label="Result">
              <SingleChips label="Result" options={OUTCOME_OPTIONS} value={r.outcome === 'pending' ? undefined : r.outcome} onChange={(o) => set({ outcome: o ?? 'pending' })} />
            </Field>
            <Field label="Their feedback">
              <TextArea value={r.feedback} onChange={(e) => set({ feedback: e.target.value })} placeholder="What the recruiter or interviewer said" />
            </Field>
            <Field label="Your reflection">
              <TextArea value={r.reflection} onChange={(e) => set({ reflection: e.target.value })} placeholder="What to do differently next time, what to revise" />
            </Field>
          </FormSection>
        </>
      )}
    </Drawer>
  );
}
