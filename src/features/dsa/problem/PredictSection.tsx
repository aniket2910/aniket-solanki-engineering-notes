import { useState } from 'react';
import { motion } from 'motion/react';
import type { ProblemNote } from '@content/types.ts';
import { Bullets } from '../blocks/Lists';
import { Markdown } from '../blocks/Markdown';
import { NoteSection, SubHeading } from '../blocks/NoteSection';
import { cx } from '../../../shared/lib/cx';

/** Tricky cases to work out in your head before checking. */
export function PredictSection({ note, revise }: { note: ProblemNote; revise: boolean }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  return (
    <NoteSection title="Predict the output" kicker="2 · Test yourself">
      <p className="text-sm text-ink-3">Work out each answer, then check. These are the cases interviewers use to catch bugs.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {note.predict.map((p, i) => {
          const shown = revise || open.has(i);
          return (
            <motion.button
              key={i}
              type="button"
              layout
              onClick={() => setOpen((s) => new Set(s).add(i))}
              className={cx(
                'flex cursor-pointer flex-col items-start gap-2 rounded-m border p-4 text-left text-sm transition-colors',
                shown ? 'border-accent/40 bg-accent-soft' : 'border-line bg-surface hover:border-line-strong',
              )}
            >
              <code>{p.input}</code>
              {shown ? (
                <>
                  <span className="font-medium text-ink">
                    → <code>{p.output}</code>
                  </span>
                  <span className="text-ink-3">
                    <Markdown text={p.why} inline />
                  </span>
                </>
              ) : (
                <span className="text-xs text-accent">Tap to check →</span>
              )}
            </motion.button>
          );
        })}
      </div>
      <SubHeading>Edge cases to clarify before coding</SubHeading>
      <Bullets items={note.edgeCases} />
    </NoteSection>
  );
}
