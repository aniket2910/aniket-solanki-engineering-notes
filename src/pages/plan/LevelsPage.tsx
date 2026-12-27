import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../design-system/Badge';
import { Meter } from '../../design-system/Meter';
import { Page, PageHeader } from '../../design-system/Page';
import { Select } from '../../design-system/form/Field';
import { levelOf } from '../../features/dsa/progress/levels';
import { SUBJECTS } from '../../features/plan/catalog';
import { groupLevel } from '../../features/plan/model/levels';
import { setLevel } from '../../features/plan/model/state';
import { planPath } from '../../features/plan/paths';
import { changePlan } from '../../features/plan/store';
import { LevelButtons } from '../../features/plan/ui/LevelButtons';
import { PlanGate } from '../../features/plan/ui/PlanGate';
import type { Planner } from '../../features/plan/usePlanner';

function Levels({ p }: { p: Planner }) {
  const chosen = p.settings ? p.groups : p.catalog;
  const subjects = SUBJECTS.filter((s) => chosen.some((g) => g.subject === s.id));
  const [subject, setSubject] = useState(subjects[0]?.id ?? '');
  const levelled = chosen.filter((g) => groupLevel(g, p.progress, p.levels[g.id]).level).length;
  const next = subjects[subjects.findIndex((s) => s.id === subject) + 1];

  return (
    <Page>
      <PageHeader eyebrow="Plan · level check" title="Where do you stand today?" lead="For each topic, read the sample and be honest: could you do it in an interview right now? Once you have rated three items in a topic, your results take over from this answer." />
      <div className="-mt-4 flex flex-col gap-4">
        <Meter value={levelled} max={chosen.length} label="Topics levelled" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-ink-3">
            {levelled} of {chosen.length} topics
          </span>
          <Select aria-label="Subject" className="w-64" value={subject} options={subjects.map((s) => ({ value: s.id, label: s.title }))} onChange={setSubject} />
        </div>
      </div>
      <ul className="flex flex-col">
        {chosen.filter((g) => g.subject === subject).map((g) => {
          const { level, rated, proven } = groupLevel(g, p.progress, p.levels[g.id]);
          const sample = g.items[Math.floor(g.items.length / 2)];
          return (
            <li key={g.id} className="grid items-center gap-4 border-t border-line py-5 md:grid-cols-2">
              <div>
                <h2 className="font-semibold text-ink">{g.title}</h2>
                {sample && <p className="text-sm text-ink-3">For example: {sample.title}</p>}
                {proven && <p className="text-xs text-accent">From your {rated} ratings</p>}
              </div>
              {proven && level ? <Badge tone="accent">{levelOf(level).label}</Badge> : <LevelButtons small label={g.title} value={level} onPick={(r) => changePlan(setLevel(g.id, r))} />}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-3">
        {next && (
          <button type="button" onClick={() => (setSubject(next.id), window.scrollTo(0, 0))} className="cursor-pointer rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:bg-fill">
            Next: {next.title}
          </button>
        )}
        <Link to={planPath.home} className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-surface no-underline hover:opacity-90">
          Done, show my plan
        </Link>
      </div>
    </Page>
  );
}

/** The level check: one honest answer per topic, so the plan starts with the weakest. */
export default function LevelsPage() {
  return <PlanGate>{(p) => <Levels p={p} />}</PlanGate>;
}
