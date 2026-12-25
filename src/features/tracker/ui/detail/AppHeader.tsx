import { Link } from 'react-router-dom';
import { IconButton } from '../../../../design-system/IconButton';
import { STATUS } from '../../model/status';
import type { Application } from '../../model/types';
import { trackPath } from '../../paths';
import { StatusBadge } from '../Badges';
import { shortDate } from '../options';
import { StatusControl } from './StatusControl';

type Props = { app: Application; onEdit: () => void; onRemove: () => void };

/** Breadcrumb, company and role, the status you can change in place, and what is next. */
export function AppHeader({ app, onEdit, onRemove }: Props) {
  return (
    <header className="flex flex-col gap-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-4">
        <Link to={trackPath.home} className="text-ink-3 no-underline hover:text-ink">
          Applications
        </Link>
        <span>/</span>
        <span className="truncate text-ink-2">{app.company}</span>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="min-w-0 text-3xl font-semibold text-ink">{app.company}</h1>
            <StatusBadge app={app} />
          </div>
          {app.role && <p className="text-base text-ink-3">{app.role}</p>}
        </div>
        <div className="flex items-center gap-2">
          <StatusControl key={app.status} app={app} />
          <IconButton icon="pencil" label="Edit" onClick={onEdit} />
          <IconButton icon="trash" label="Delete" onClick={onRemove} />
        </div>
      </div>
      {app.nextAction && !STATUS[app.status].closed && (
        <p className="flex items-start gap-2 rounded-m bg-note px-4 py-2.5 text-sm text-note-ink">
          <span className="shrink-0 font-semibold">Next</span>
          <span className="line-clamp-2">
            {app.nextAction}
            {app.nextActionOn && <span className="font-medium"> · by {shortDate(app.nextActionOn)}</span>}
          </span>
        </p>
      )}
    </header>
  );
}
