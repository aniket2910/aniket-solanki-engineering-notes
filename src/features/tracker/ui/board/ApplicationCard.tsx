import { useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { itemVariants } from '../../../../design-system/motion';
import { STATUS } from '../../model/status';
import type { Application } from '../../model/types';
import { FitBadge, GhostHint, StatusBadge } from '../Badges';
import { shortDate } from '../options';
import { trackPath } from '../../paths';
import { cx } from '../../../../shared/lib/cx';
import { CARD } from './dnd';
import type { Row } from './rows';

type Props = { row: Row; onStep: (appId: string, by: -1 | 1) => void };

/** One application on the board: who, what, how good a fit, and what is next. Drag it to move it. */
export function ApplicationCard({ row, onStep }: Props) {
  const { app, target, fit, ghosted } = row;
  const [dragging, setDragging] = useState(false);
  return (
    <motion.li layout variants={itemVariants}>
      <Link
        to={trackPath.app(app.id)}
        draggable
        aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
        title="Drag to another column, or Alt + arrow keys, to move it"
        onDragStart={(e) => {
          e.dataTransfer.setData(CARD, app.id);
          e.dataTransfer.effectAllowed = 'move';
          setDragging(true);
        }}
        onDragEnd={() => setDragging(false)}
        onKeyDown={(e) => {
          if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
          e.preventDefault();
          onStep(app.id, e.key === 'ArrowLeft' ? -1 : 1);
        }}
        className={cx(
          'flex cursor-grab flex-col gap-2 rounded-m border border-line bg-surface p-3.5 no-underline shadow-s transition duration-200 ease-soft hover:-translate-y-0.5 hover:border-line-strong hover:shadow-island active:cursor-grabbing',
          dragging && 'opacity-40',
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{app.company}</p>
            {app.role && <p className="truncate text-xs text-ink-3">{app.role}</p>}
          </div>
          {app.appliedOn && <span className="shrink-0 text-xs text-ink-4">{shortDate(app.appliedOn)}</span>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STATUS[app.status].closed && <StatusBadge app={app} />}
          <FitBadge fit={fit.fit} overridden={fit.overridden} />
          {ghosted && <GhostHint />}
        </div>
        {target && <p className="text-xs text-ink-4">{target.title}</p>}
        {app.nextAction && !STATUS[app.status].closed && <NextStep app={app} />}
      </Link>
    </motion.li>
  );
}

function NextStep({ app }: { app: Application }) {
  return (
    <p className="border-t border-line pt-2 text-xs text-ink-2">
      <span className="text-ink-4">Next: </span>
      {app.nextAction}
      {app.nextActionOn && <span className="text-ink-4"> · {shortDate(app.nextActionOn)}</span>}
    </p>
  );
}

