import { Link } from 'react-router-dom';
import { Button } from '../../design-system/Button';
import { Page, PageHeader } from '../../design-system/Page';
import { SUBJECTS } from '../../features/plan/catalog';
import { defaultSettings, saveSettings, startOn } from '../../features/plan/model/state';
import { planPath } from '../../features/plan/paths';
import { changePlan } from '../../features/plan/store';
import { dayName } from '../../features/plan/ui/dayName';
import { InterviewPanel } from '../../features/plan/ui/InterviewPanel';
import { PlanGate } from '../../features/plan/ui/PlanGate';
import { SetupForm } from '../../features/plan/ui/SetupForm';
import { Today } from '../../features/plan/ui/Today';

/** Plan: set it up once, then every day opens on what to do today. */
export default function PlanPage() {
  return (
    <PlanGate>
      {(p) => {
        if (!p.settings) {
          return (
            <Page>
              <PageHeader eyebrow="Plan" title="Revise everything, on a schedule." lead="Say when you are free and what to cover. The app makes each day's plan, brings weak topics back, and changes course when an interview comes up." />
              <SetupForm isNew initial={defaultSettings(p.today, SUBJECTS.map((s) => s.id))} catalog={p.catalog} progress={p.progress} today={p.today} onSave={(s) => (changePlan(saveSettings(s)), window.scrollTo(0, 0))} />
            </Page>
          );
        }
        if (!p.started) {
          return (
            <Page>
              <PageHeader eyebrow="Plan" title={`Your plan starts ${dayName(p.settings.start)}.`} lead="Do the level check before then, so day one begins with your weakest topics." />
              <div className="-mt-6 flex flex-wrap items-center gap-3">
                <Link to={planPath.levels} className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-surface no-underline hover:opacity-90">Do the level check</Link>
                <Button onClick={() => changePlan(startOn(p.today))}>Start today instead</Button>
                <Link to={planPath.setup} className="rounded-full px-3 py-2 text-sm font-medium no-underline hover:bg-fill">Change the plan</Link>
              </div>
              <div className="max-w-md">
                <InterviewPanel ahead={p.ahead} applications={p.applications} today={p.today} />
              </div>
            </Page>
          );
        }
        return p.day ? <Today p={p} settings={p.settings} day={p.day} /> : <p className="p-14 text-center text-sm text-ink-4">Making today's plan…</p>;
      }}
    </PlanGate>
  );
}
