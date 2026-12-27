import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Badge } from '../../../../design-system/Badge';
import { Icon } from '../../../../design-system/Icon';
import { IconButton } from '../../../../design-system/IconButton';
import { ease } from '../../../../design-system/motion';
import { cx } from '../../../../shared/lib/cx';
import type { Story } from '../../model/types';

type Props = { story: Story; basedOn?: string; toldIn: string[]; onEdit: () => void; onRemove: () => void };

const PARTS = ['situation', 'task', 'action', 'result'] as const;

/** One story, folded to its title and the questions it answers. Open it to rehearse the STAR parts. */
export function StoryCard({ story: s, basedOn, toldIn, onEdit, onRemove }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-lg border border-line bg-surface shadow-s">
      <div className="flex items-start gap-3 p-5">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 cursor-pointer flex-col gap-2 text-left">
          <span className="flex items-center gap-2 font-semibold text-ink">
            <Icon name="chevronRight" size={14} className={cx('shrink-0 text-ink-4 transition-transform', open && 'rotate-90')} />
            {s.title}
          </span>
          <span className="flex flex-wrap gap-1.5">
            {s.prompts.map((p) => (
              <Badge key={p} tone="accent">
                {p}
              </Badge>
            ))}
          </span>
          <span className="text-xs text-ink-4">
            {[basedOn && `From: ${basedOn}`, toldIn.length ? `Told in ${toldIn.length} round${toldIn.length === 1 ? '' : 's'}` : 'Not told yet'].filter(Boolean).join(' · ')}
          </span>
        </button>
        <IconButton icon="pencil" label={`Edit ${s.title}`} onClick={onEdit} small />
        <IconButton icon="trash" label={`Delete ${s.title}`} onClick={onRemove} small />
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1, transition: { duration: 0.25, ease } }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <dl className="grid gap-3 border-t border-line px-5 py-4 sm:grid-cols-[6rem_1fr]">
              {PARTS.filter((k) => s[k].trim()).map((k) => (
                <div key={k} className="contents">
                  <dt className="text-xs font-medium text-ink-4 capitalize">{k}</dt>
                  <dd className="text-sm whitespace-pre-wrap text-ink-2">{s[k]}</dd>
                </div>
              ))}
              {toldIn.length > 0 && (
                <div className="contents">
                  <dt className="text-xs font-medium text-ink-4">Told in</dt>
                  <dd className="text-sm text-ink-2">{toldIn.join(' · ')}</dd>
                </div>
              )}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
