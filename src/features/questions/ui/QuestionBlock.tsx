import { useState } from 'react';
import { Button } from '../../../design-system/Button';
import { Markdown } from '../../system-design/docs/Markdown';
import type { Level, Question } from '../parse';
import { LevelBadge } from './LevelBadge';

type Props = { q: Question; n: number; quiz: boolean; labels?: Record<Level, string> };

/** One question and its answer. In quiz mode the answer waits behind a button. */
export function QuestionBlock({ q, n, quiz, labels }: Props) {
  const [shown, setShown] = useState(false);
  const open = !quiz || shown;
  return (
    <section id={q.id} className="scroll-mt-[calc(var(--header-h)+1.5rem)] border-t border-line pt-10 first:border-t-0 first:pt-0">
      <div className="flex items-start gap-3">
        <span className="pt-1.5 font-mono text-xs text-ink-4">{String(n).padStart(2, '0')}</span>
        <div className="flex min-w-0 flex-col gap-2">
          <h2 className="text-2xl font-semibold tracking-tight text-ink">{q.text}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <LevelBadge level={q.level} label={labels?.[q.level]} />
            {q.also.map((a) => (
              <span key={a} className="text-xs text-ink-4">
                Also asked: {a}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-5">
        {open ? (
          <Markdown>{q.answer}</Markdown>
        ) : (
          <Button small onClick={() => setShown(true)}>
            Show the answer
          </Button>
        )}
      </div>
    </section>
  );
}
