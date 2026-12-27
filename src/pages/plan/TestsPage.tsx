import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Badge } from '../../design-system/Badge';
import { Button } from '../../design-system/Button';
import { EmptyState } from '../../design-system/EmptyState';
import { Page, PageHeader, Section } from '../../design-system/Page';
import { today as isoDay } from '../../features/dsa/progress/dates';
import { cleared, reviewed, solvedIn, stuckCounts, timeText } from '../../features/plan/model/testResult';
import { nextTest, sizeFor, TEST_NAME } from '../../features/plan/model/testSchedule';
import type { DsaTest } from '../../features/plan/model/testTypes';
import { planPath } from '../../features/plan/paths';
import { dayName } from '../../features/plan/ui/dayName';
import { PlanGate } from '../../features/plan/ui/PlanGate';
import { begin, KEEP_CODE } from '../../features/plan/ui/test/begin';
import { stuckOf } from '../../features/plan/ui/test/words';
import type { Planner } from '../../features/plan/usePlanner';

function state(t: DsaTest) {
  if (t.skipped) return <Badge tone="faint">Skipped</Badge>;
  if (!t.finishedAt) return <Badge tone="info">Running</Badge>;
  if (!reviewed(t)) return <Badge tone="note">To review</Badge>;
  return cleared(t) ? <Badge tone="accent">Cleared</Badge> : <Badge tone="warn">Missed {t.problems.length - solvedIn(t)}</Badge>;
}

function Tests({ p }: { p: Planner }) {
  const go = useNavigate();
  const all = Object.values(p.tests).sort((a, b) => b.startedAt - a.startedAt);
  const taken = all.filter((t) => t.finishedAt);
  const top = stuckCounts(p.tests)[0];
  const next = nextTest(p.today, p.settings!);
  const extra = () => {
    const slot = { ...sizeFor('contest', Infinity), id: `extra-${Date.now()}`, kind: 'contest' as const };
    begin(p, slot);
    go(planPath.test(slot.id));
  };
  return (
    <Page>
      <PageHeader eyebrow="Plan · Tests" title="Attempt first. Then learn why." lead="A contest on Wednesdays and Fridays, a weekly test on Mondays, and a unit test at the end of the month and of your plan." />
      <div className="-mt-6 flex flex-wrap items-center gap-4">
        <Button variant="primary" onClick={extra} disabled={!p.dsaMinutes}>Take an extra 1-hour test</Button>
        <span className="text-sm text-ink-3">{p.slot && !p.tests[p.slot.id] ? <Link to={planPath.test(p.slot.id)}>{TEST_NAME[p.slot.kind]} is waiting today</Link> : `Next: ${TEST_NAME[next.kind].toLowerCase()}, ${dayName(next.on)}`}</span>
      </div>
      {taken.length > 0 && (
        <p className="text-ink-2">
          {taken.filter(cleared).length} of {taken.length} cleared.{top && ` What stops you most: "${stuckOf(top[0]).label}" (${top[1]} time${top[1] === 1 ? '' : 's'}).`}
        </p>
      )}
      {all.length ? (
        <Section title="Your tests">
          <ul className="flex flex-col gap-2">
            {all.map((t) => (
              <li key={t.id}>
                <Link to={planPath.test(t.id)} className="flex flex-wrap items-center justify-between gap-3 rounded-m border border-line bg-surface px-5 py-4 text-ink no-underline hover:border-line-strong">
                  <span>
                    <span className="font-medium">{t.id.startsWith('extra') ? 'Extra test' : TEST_NAME[t.kind]}</span>
                    <span className="block text-sm text-ink-3">{dayName(isoDay(new Date(t.startedAt)))}{t.finishedAt ? ` · ${solvedIn(t)} of ${t.problems.length} solved · ${timeText(t)}` : t.skipped ? ' · you can still take it' : ''}</span>
                  </span>
                  {state(t)}
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-4">Your code is kept for the last {KEEP_CODE} tests.</p>
        </Section>
      ) : (
        <EmptyState icon="target" title="No tests yet">Your first one appears on the Today page on its day. You can also take an extra one now.</EmptyState>
      )}
    </Page>
  );
}

/** Every test taken or skipped, and the pattern in what goes wrong. */
export default function TestsPage() {
  return <PlanGate>{(p) => (p.settings ? <Tests p={p} /> : <Navigate to={planPath.home} replace />)}</PlanGate>;
}
