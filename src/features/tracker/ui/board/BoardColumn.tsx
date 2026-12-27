import { useState, type DragEvent } from 'react';
import { motion } from 'motion/react';
import { listVariants } from '../../../../design-system/motion';
import { cx } from '../../../../shared/lib/cx';
import { ApplicationCard } from './ApplicationCard';
import { CARD, isCard } from './dnd';
import type { Row } from './rows';

type Props = { id: string; label: string; cards: Row[]; onDrop: (appId: string, columnId: string) => void; onStep: (appId: string, by: -1 | 1) => void };

/** One stage column. Cards can be dropped on it to move them to this stage. */
export function BoardColumn({ id, label, cards, onDrop, onStep }: Props) {
  const [over, setOver] = useState(false);

  const onDragOver = (e: DragEvent) => {
    if (!isCard(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setOver(true);
  };
  const onDragLeave = (e: DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const appId = e.dataTransfer.getData(CARD);
    if (appId) onDrop(appId, id);
  };

  return (
    <section aria-label={label} className="flex flex-col gap-3">
      <h3 className="flex items-center justify-between px-1 text-xs font-semibold tracking-wide text-ink-3 uppercase">
        {label}
        <span className="rounded-full bg-fill px-2 py-0.5 font-medium text-ink-4">{cards.length}</span>
      </h3>
      <motion.ul
        variants={listVariants}
        initial="hidden"
        animate="show"
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={drop}
        className={cx(
          'flex min-h-24 flex-1 flex-col gap-2.5 rounded-lg p-2 outline-2 -outline-offset-2 transition-colors duration-150',
          over ? 'bg-accent-soft outline-dashed outline-accent' : 'bg-fill/60 outline-transparent',
        )}
      >
        {cards.map((r) => (
          <ApplicationCard key={r.app.id} row={r} onStep={onStep} />
        ))}
        {!cards.length && <li className="grid flex-1 place-items-center text-xs text-ink-4">{over ? 'Drop here' : 'Nothing here'}</li>}
      </motion.ul>
    </section>
  );
}
