import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../../design-system/EmptyState';
import { IconButton } from '../../design-system/IconButton';
import { removeApplication } from '../../features/tracker/model/edits';
import { STATUS } from '../../features/tracker/model/status';
import type { Application } from '../../features/tracker/model/types';
import { trackPath } from '../../features/tracker/paths';
import { apply, useTracker } from '../../features/tracker/store/useTracker';
import { PrepPanel } from '../../features/tracker/ui/ai/PrepPanel';
import { ResearchPanel } from '../../features/tracker/ui/ai/ResearchPanel';
import { ApplicationDrawer } from '../../features/tracker/ui/applications/ApplicationDrawer';
import { StatusBadge } from '../../features/tracker/ui/Badges';
import { DetailsPanel, JobDescription } from '../../features/tracker/ui/detail/DetailsPanel';
import { FitPanel } from '../../features/tracker/ui/detail/FitPanel';
import { StatusControl } from '../../features/tracker/ui/detail/StatusControl';
import { Timeline } from '../../features/tracker/ui/detail/Timeline';
import { OfferPanel } from '../../features/tracker/ui/offer/OfferPanel';
import { RoundsPanel } from '../../features/tracker/ui/rounds/RoundsPanel';
import { shortDate } from '../../features/tracker/ui/options';

/** One application: where it stands, how it fits, what happened, and what is next. */
export default function ApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { phase, data } = useTracker();
  const [editing, setEditing] = useState<Application | null>(null);
  const app = data.applications.find((a) => a.id === id);
  const target = data.targets.find((t) => t.id === app?.targetId);

  if (phase === 'loading') return <p className="mx-auto w-full max-w-6xl px-6 py-16 text-sm text-ink-4">Loading…</p>;
  if (!app) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <EmptyState icon="briefcase" title="No such application">
          It may have been deleted. <Link to={trackPath.home}>Back to the board</Link>
        </EmptyState>
      </div>
    );
  }

  const remove = () => {
    if (!window.confirm(`Delete ${app.company}? Its timeline goes with it.`)) return;
    navigate(trackPath.home);
    apply(removeApplication(app.id));
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-12 sm:py-16">
      <Link to={trackPath.home} className="self-start text-sm text-ink-3 no-underline hover:text-ink">
        ← All applications
      </Link>
      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <StatusBadge app={app} />
            <h1 className="text-4xl font-semibold text-ink">{app.company}</h1>
            {app.role && <p className="text-lg text-ink-3">{app.role}</p>}
          </div>
          <div className="flex gap-1">
            <IconButton icon="pencil" label="Edit" onClick={() => setEditing(app)} />
            <IconButton icon="trash" label="Delete" onClick={remove} />
          </div>
        </div>
        <StatusControl key={app.status} app={app} />
        {app.nextAction && !STATUS[app.status].closed && (
          <p className="self-start rounded-m bg-note px-4 py-2.5 text-sm text-note-ink">
            <span className="font-medium">Next: </span>
            {app.nextAction}
            {app.nextActionOn && ` · by ${shortDate(app.nextActionOn)}`}
          </p>
        )}
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          <RoundsPanel app={app} />
          <PrepPanel app={app} />
          <ResearchPanel app={app} target={target} />
          <Timeline app={app} />
          <JobDescription text={app.jdText} />
        </div>
        <aside className="flex flex-col gap-6">
          <OfferPanel app={app} target={target} />
          <FitPanel app={app} target={target} />
          <DetailsPanel app={app} target={target} />
        </aside>
      </div>
      <ApplicationDrawer app={editing} isNew={false} targets={data.targets} onClose={() => setEditing(null)} />
    </div>
  );
}
