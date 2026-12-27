import { motion } from 'motion/react';
import { Button } from '../../../../design-system/Button';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { listVariants, itemVariants } from '../../../../design-system/motion';
import type { Step } from '../../model/assistantSteps';
import type { Application } from '../../model/types';

type Props = { steps: Step[]; onPick: (key: string, app: Application) => void; onDrop: (key: string) => void; onConfirm: () => void; onDiscard: () => void };

/** I10: what the assistant is about to change. Nothing happens until you press Apply. */
export function StepList({ steps, onPick, onDrop, onConfirm, onDiscard }: Props) {
  const ready = steps.filter((s) => s.edit).length;
  return (
    <div className="flex flex-col gap-3 rounded-m border border-line bg-bg p-3">
      <motion.ul variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-1.5">
        {steps.map((s) => (
          <motion.li key={s.key} variants={itemVariants} className="flex items-start gap-2.5 rounded-sm px-2 py-1.5">
            <Icon name={s.edit ? 'check' : 'bell'} size={15} className={s.edit ? 'mt-0.5 shrink-0 text-accent' : 'mt-0.5 shrink-0 text-viz-2'} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-sm text-ink">{s.label}</span>
              {s.problem && <span className="text-xs text-ink-3">{s.problem}</span>}
              {s.candidates && (
                <div className="flex flex-wrap gap-1.5">
                  {s.candidates.map((a) => (
                    <Button key={a.id} small onClick={() => onPick(s.key, a)}>
                      {a.company}
                      {a.role && <span className="text-ink-4">· {a.role}</span>}
                    </Button>
                  ))}
                </div>
              )}
            </div>
            <IconButton icon="close" label="Leave this one out" small onClick={() => onDrop(s.key)} />
          </motion.li>
        ))}
      </motion.ul>
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" small onClick={onDiscard}>
          Discard
        </Button>
        <Button variant="primary" small disabled={!ready} onClick={onConfirm}>
          Apply {ready > 1 ? `all ${ready}` : ''}
        </Button>
      </div>
    </div>
  );
}
