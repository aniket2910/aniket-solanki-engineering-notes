import { useState, type ReactNode } from 'react';
import { Badge } from '../../../design-system/Badge';
import { Button } from '../../../design-system/Button';
import { IconButton } from '../../../design-system/IconButton';
import { Markdown } from '../../system-design/docs/Markdown';
import type { Answer } from '../../tracker/model/journalTypes';
import { TOPIC_LABEL } from '../model/answers';

type Props = { a: Answer; story?: string; quiz: boolean; onEdit: () => void; onDelete: () => void; children?: ReactNode };

/**
 * One of your answers. In quiz mode it waits behind a button, so you can say it out loud first.
 * `children` go under the answer: links to its company versions, or the generic version it adapts.
 */
export function AnswerCard({ a, story, quiz, onEdit, onDelete, children }: Props) {
  const [shown, setShown] = useState(false);
  const open = !quiz || shown;
  return (
    <article id={a.id} className="scroll-mt-24 border-t border-line pt-8 first:border-t-0 first:pt-0">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h2 className="text-xl font-semibold tracking-tight text-ink">{a.question}</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-4">
            <Badge>{TOPIC_LABEL[a.topic]}</Badge>
            {story && <span>Story: {story}</span>}
            {a.also.map((x) => (
              <span key={x}>Also asked: {x}</span>
            ))}
          </div>
        </div>
        <IconButton icon="pencil" label="Edit answer" small onClick={onEdit} />
        <IconButton icon="trash" label="Delete answer" small onClick={onDelete} />
      </div>
      <div className="mt-4">
        {open ? (
          a.answer.trim() ? <Markdown>{a.answer}</Markdown> : <p className="text-sm text-ink-4">No answer written yet.</p>
        ) : (
          <Button small onClick={() => setShown(true)}>
            Show my answer
          </Button>
        )}
      </div>
      {children}
    </article>
  );
}
