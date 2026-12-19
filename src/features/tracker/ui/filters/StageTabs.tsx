import { motion } from 'motion/react';
import { pillSpring } from '../../../../design-system/motion';
import { cx } from '../../../../shared/lib/cx';
import { STAGES } from '../../model/status';
import type { Application } from '../../model/types';

type Props = { value: string; apps: Application[]; onChange: (stage: string) => void };

/** The quick filters: applied, interviewing, offers, and the two kinds of rejection, each with its count. */
export function StageTabs({ value, apps, onChange }: Props) {
  return (
    <div role="tablist" aria-label="Stage" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {STAGES.map((s) => {
        const n = apps.filter((a) => s.match(a.status)).length;
        const on = s.id === value;
        return (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(s.id)}
            className={cx('relative shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm whitespace-nowrap transition-colors', on ? 'text-ink' : 'text-ink-3 hover:text-ink')}
          >
            {on && <motion.span layoutId="stage-pill" transition={pillSpring} className="absolute inset-0 rounded-full bg-fill-strong" />}
            <span className="relative">
              {s.label}
              <span className="ml-1.5 text-xs text-ink-4">{n}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
