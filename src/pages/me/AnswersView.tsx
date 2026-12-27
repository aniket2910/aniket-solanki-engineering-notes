import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../design-system/Button';
import { EmptyState } from '../../design-system/EmptyState';
import { Icon } from '../../design-system/Icon';
import { answersIn, blankAnswer, genericAnswers, removeAnswer, saveAnswer, tailoredOf, TOPICS } from '../../features/me/model/answers';
import { AnswerCard } from '../../features/me/ui/AnswerCard';
import { AnswerFields } from '../../features/me/ui/AnswerFields';
import { TailoredLinks } from '../../features/me/ui/tailored/TailoredLinks';
import { questionPath } from '../../features/questions/bank';
import type { Answer, AnswerTopic } from '../../features/tracker/model/types';
import { apply, useTracker } from '../../features/tracker/store/useTracker';
import { EditDrawer, type Editing } from '../../features/tracker/ui/journal/EditDrawer';
import { cx } from '../../shared/lib/cx';

/**
 * Me → Answers: what you say in the room, in your own words, by part of the interview. Only the
 * generic answers show here; versions tailored for one company live on that application.
 */
export default function AnswersView() {
  const { data } = useTracker();
  const [topic, setTopic] = useState<AnswerTopic | 'all'>('all');
  const [quiz, setQuiz] = useState(false);
  const [editing, setEditing] = useState<Editing<Answer>>(null);
  const generic = genericAnswers(data.answers);
  const shown = answersIn(generic, topic);
  const storyTitle = (id?: string) => data.stories.find((s) => s.id === id)?.title;
  const chips = [{ id: 'all' as const, label: 'All', n: generic.length }, ...TOPICS.map((t) => ({ ...t, n: answersIn(generic, t.id).length }))].filter((c) => c.id === 'all' || c.n);
  const remove = (a: Answer) => window.confirm(`Delete your answer to “${a.question}”?`) && apply(removeAnswer(a.id), 'Deleted the answer');

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={topic === c.id}
            onClick={() => setTopic(c.id)}
            className={cx('cursor-pointer rounded-full border px-3 py-1 text-sm', topic === c.id ? 'border-accent bg-accent-soft text-ink' : 'border-line text-ink-3 hover:text-ink')}
          >
            {c.label} <span className="font-mono text-xs text-ink-4">{c.n}</span>
          </button>
        ))}
        <span className="ml-auto flex gap-2">
          <Button small variant={quiz ? 'primary' : 'secondary'} aria-pressed={quiz} onClick={() => setQuiz(!quiz)}>
            <Icon name="eye" size={13} />
            {quiz ? 'Answers hidden' : 'Hide answers'}
          </Button>
          <Button small variant="primary" onClick={() => setEditing({ item: blankAnswer(topic === 'all' ? 'intro' : topic), isNew: true })}>
            <Icon name="plus" size={13} />
            Answer
          </Button>
        </span>
      </div>
      <p className="text-sm text-ink-3">
        How to shape an answer, and the follow-ups each kind of question brings, is in <Link to={questionPath('interview-communication')}>Read → Interview communication</Link>. Your own words go here: the answers you'd give at any company. What changes for one company goes in that application's Answers tab.
      </p>
      {shown.length ? (
        <div className="flex flex-col gap-8">
          {shown.map((a) => (
            <AnswerCard key={`${a.id}-${quiz}`} a={a} story={storyTitle(a.storyId)} quiz={quiz} onEdit={() => setEditing({ item: a, isNew: false })} onDelete={() => remove(a)}>
              <TailoredLinks tailored={tailoredOf(data.answers, a)} applications={data.applications} />
            </AnswerCard>
          ))}
        </div>
      ) : (
        <EmptyState icon="chat" title="No answers yet">
          Start with “Tell me about yourself”: write it the way you say it, then add the follow-ups it opens.
        </EmptyState>
      )}
      <EditDrawer editing={editing} noun="answer" valid={(d) => !!d.question.trim()} onSave={(d) => apply(saveAnswer(d))} onClose={() => setEditing(null)}>
        {(d, set) => <AnswerFields value={d} stories={data.stories} onChange={set} />}
      </EditDrawer>
    </div>
  );
}
