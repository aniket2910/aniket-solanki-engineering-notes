import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '../../../design-system/Button';
import { itemVariants } from '../../../design-system/motion';
import { Markdown } from '../blocks/Markdown';
import { NoteSection } from '../blocks/NoteSection';

/** Three hints, one at a time. */
export function HintsSection({ hints, revise }: { hints: string[]; revise: boolean }) {
  const [shown, setShown] = useState(0);
  const count = revise ? hints.length : shown;
  return (
    <NoteSection title="Hints" kicker="3 · Stuck?">
      <ol className="flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {hints.slice(0, count).map((h, i) => (
            <motion.li key={i} variants={itemVariants} initial="hidden" animate="show" className="rounded-m border border-line bg-surface p-4 text-ink-2">
              <span className="mr-2 text-xs font-semibold text-accent">Hint {i + 1}</span>
              <Markdown text={h} inline />
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      {count < hints.length && (
        <Button className="self-start" onClick={() => setShown(count + 1)}>
          Show hint {count + 1}
        </Button>
      )}
    </NoteSection>
  );
}
