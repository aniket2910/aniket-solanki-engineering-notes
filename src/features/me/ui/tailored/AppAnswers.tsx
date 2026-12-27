import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../design-system/Button';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Select } from '../../../../design-system/form/Field';
import { Icon } from '../../../../design-system/Icon';
import type { Answer, Application } from '../../../tracker/model/types';
import { apply, useTracker } from '../../../tracker/store/useTracker';
import { EditDrawer, type Editing } from '../../../tracker/ui/journal/EditDrawer';
import { answersFor, baseOf, blankAnswer, genericAnswers, removeAnswer, saveAnswer, tailorFrom } from '../../model/answers';
import { mePath } from '../../paths';
import { AnswerCard } from '../AnswerCard';
import { AnswerFields } from '../AnswerFields';
import { BaseAnswer } from './BaseAnswer';

/**
 * An application's Answers tab: the 10 to 15 percent that changes for this company. Your generic
 * answers stay in Me; here you keep the tailored versions, each with its generic one to compare.
 */
export function AppAnswers({ app }: { app: Application }) {
  const { data } = useTracker();
  const [quiz, setQuiz] = useState(false);
  const [editing, setEditing] = useState<Editing<Answer>>(null);
  const mine = answersFor(data.answers, app.id);
  const tailorable = genericAnswers(data.answers).filter((g) => !mine.some((m) => baseOf(data.answers, m)?.id === g.id));
  const tailor = (id: string) => {
    const g = tailorable.find((x) => x.id === id);
    if (g) setEditing({ item: tailorFrom(g, app.id), isNew: true });
  };
  const remove = (a: Answer) => window.confirm(`Delete your ${app.company} answer to “${a.question}”?`) && apply(removeAnswer(a.id), 'Deleted the answer');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Select compact className="w-full sm:w-80" aria-label="Tailor a generic answer" placeholder="Tailor a generic answer…" value="" options={tailorable.map((g) => ({ value: g.id, label: g.question }))} onChange={tailor} />
        <span className="ml-auto flex gap-2">
          <Button small variant={quiz ? 'primary' : 'secondary'} aria-pressed={quiz} onClick={() => setQuiz(!quiz)}>
            <Icon name="eye" size={13} />
            {quiz ? 'Answers hidden' : 'Hide answers'}
          </Button>
          <Button small variant="primary" onClick={() => setEditing({ item: blankAnswer('intro', app.id), isNew: true })}>
            <Icon name="plus" size={13} />
            Answer
          </Button>
        </span>
      </div>
      <p className="text-sm text-ink-3">
        Only what changes for {app.company} goes here. Everything you'd say anywhere lives in <Link to={mePath.answers}>Me → Answers</Link>, so it's ready even when you haven't prepared for this company.
      </p>
      {mine.length ? (
        <div className="flex flex-col gap-8">
          {mine.map((a) => (
            <AnswerCard key={`${a.id}-${quiz}`} a={a} quiz={quiz} onEdit={() => setEditing({ item: a, isNew: false })} onDelete={() => remove(a)}>
              <BaseAnswer base={baseOf(data.answers, a)} />
            </AnswerCard>
          ))}
        </div>
      ) : (
        <EmptyState icon="chat" title={`No ${app.company} answers yet`}>
          Pick a generic answer above to make a copy for {app.company}, then change only what's different: the closing line of your intro, why this company, their stack.
        </EmptyState>
      )}
      <EditDrawer editing={editing} noun="answer" valid={(d) => !!d.question.trim()} onSave={(d) => apply(saveAnswer(d))} onClose={() => setEditing(null)}>
        {(d, set) => <AnswerFields value={d} stories={data.stories} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
