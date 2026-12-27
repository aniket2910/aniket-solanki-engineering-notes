import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../design-system/EmptyState';
import { TabPanel, Tabs } from '../../design-system/Tabs';
import { answersFor } from '../../features/me/model/answers';
import { AppAnswers } from '../../features/me/ui/tailored/AppAnswers';
import { removeApplication } from '../../features/tracker/model/edits';
import { blankRound, isoToday } from '../../features/tracker/model/empty';
import { nextRound } from '../../features/tracker/model/roundPlan';
import { roundSteps } from '../../features/tracker/model/roundSteps';
import type { Application, Round } from '../../features/tracker/model/types';
import { trackPath } from '../../features/tracker/paths';
import { apply, useTracker } from '../../features/tracker/store/useTracker';
import { ResearchPanel } from '../../features/tracker/ui/ai/ResearchPanel';
import { ApplicationDrawer } from '../../features/tracker/ui/applications/ApplicationDrawer';
import { Activity } from '../../features/tracker/ui/detail/Activity';
import { AppHeader } from '../../features/tracker/ui/detail/AppHeader';
import { Description } from '../../features/tracker/ui/detail/Description';
import { DetailsPanel } from '../../features/tracker/ui/detail/DetailsPanel';
import { FitPanel } from '../../features/tracker/ui/detail/FitPanel';
import { OfferPanel } from '../../features/tracker/ui/offer/OfferPanel';
import { LoopStrip } from '../../features/tracker/ui/rounds/LoopStrip';
import { RoundDrawer } from '../../features/tracker/ui/rounds/RoundDrawer';
import { RoundsTab } from '../../features/tracker/ui/rounds/RoundsTab';

type Tab = 'overview' | 'rounds' | 'answers' | 'research';
const TABS: Tab[] = ['overview', 'rounds', 'answers', 'research'];

/** One application, laid out like an issue: header, tabs for the long parts, and the facts in a side panel. */
export default function ApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { phase, data } = useTracker();
  const [editing, setEditing] = useState<Application | null>(null);
  const [logging, setLogging] = useState<Round | null>(null);
  const app = data.applications.find((a) => a.id === id);
  const target = data.targets.find((t) => t.id === app?.targetId);
  const tab = (TABS as string[]).includes(params.get('tab') ?? '') ? (params.get('tab') as Tab) : 'overview';
  const go = (next: Tab, round?: string) => setParams(round ? { tab: next, round } : { tab: next }, { replace: true });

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
    if (!window.confirm(`Delete ${app.company}? Its timeline and the answers tailored for it go with it.`)) return;
    navigate(trackPath.home);
    apply(removeApplication(app.id), `Deleted ${app.company}`);
  };
  const steps = roundSteps(app, isoToday());
  const tabs = [
    { value: 'overview' as const, label: 'Overview' },
    { value: 'rounds' as const, label: 'Rounds & prep', count: steps.length || undefined },
    { value: 'answers' as const, label: 'Answers', count: answersFor(data.answers, app.id).length || undefined },
    { value: 'research' as const, label: 'Company research' },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-8 sm:py-10">
      <AppHeader app={app} onEdit={() => setEditing(app)} onRemove={remove} />
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <Tabs id="app" label="Application sections" value={tab} tabs={tabs} onChange={(t) => go(t)} />
          <TabPanel id="app" value={tab}>
            {tab === 'overview' && (
              <div className="flex flex-col gap-10">
                <Description app={app} onEdit={() => setEditing(app)} />
                <LoopStrip steps={steps} onOpen={(key) => go('rounds', key)} />
                <Activity app={app} onOpenRound={(rid) => go('rounds', rid)} onLogRound={() => setLogging(nextRound(app) ?? blankRound())} />
              </div>
            )}
            {tab === 'rounds' && <RoundsTab app={app} selected={params.get('round') ?? undefined} onSelect={(key) => go('rounds', key)} />}
            {tab === 'answers' && <AppAnswers app={app} />}
            {tab === 'research' && <ResearchPanel app={app} target={target} />}
          </TabPanel>
        </div>
        <aside className="grid gap-4 sm:grid-cols-2 xl:sticky xl:top-20 xl:flex xl:flex-col">
          <OfferPanel app={app} target={target} />
          <DetailsPanel app={app} target={target} />
          <FitPanel app={app} target={target} />
        </aside>
      </div>
      <ApplicationDrawer app={editing} isNew={false} targets={data.targets} onClose={() => setEditing(null)} />
      <RoundDrawer appId={app.id} round={logging} isNew onClose={() => setLogging(null)} />
    </div>
  );
}
