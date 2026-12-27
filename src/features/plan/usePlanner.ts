// Joins the saved plan, your ratings and Track into what the Plan pages show, and builds today when
// it is missing or when the settings, levels or next interview changed.

import { useEffect, useMemo } from 'react';
import { today as todayIso } from '../dsa/progress/dates';
import { useProgress, useProgressStatus } from '../dsa/progress/store';
import { useTracker } from '../tracker/store/useTracker';
import { buildCatalog, companyAnswers } from './catalog';
import { buildDay } from './model/build';
import { appOf, boosts, focusLabel, interviewsAhead, nextFocus } from './model/focus';
import { trackMinutes } from './model/shares';
import { basisOf, doneItems, saveDay } from './model/state';
import { missedGroups } from './model/testResult';
import { testFor } from './model/testSchedule';
import type { PlanItem } from './model/types';
import { changePlan, planDoc, usePlan } from './store';

export function usePlanner() {
  const plan = usePlan();
  const planStatus = planDoc.useStatus();
  const progressStatus = useProgressStatus();
  const progress = useProgress().items;
  const { phase, data } = useTracker();
  const today = todayIso();
  const { settings, levels, tests } = plan;

  const catalog = useMemo(() => buildCatalog(data.answers), [data.answers]);
  const groups = useMemo(() => catalog.filter((g) => settings?.subjects.includes(g.subject)), [catalog, settings]);
  const ahead = useMemo(() => interviewsAhead(plan.interviews, data.applications, today), [plan.interviews, data.applications, today]);
  const focus = nextFocus(ahead, today);
  const app = focus && appOf(focus, data.applications);
  const all = useMemo(() => [...groups, ...companyAnswers(data.answers, app?.id)], [groups, data.answers, app?.id]);

  const ready = planStatus === 'ready' && progressStatus === 'ready' && phase !== 'loading';
  const failed = planStatus === 'error' || progressStatus === 'error';
  const started = !!settings && settings.start <= today;
  const day = plan.days[today];
  const dsaMinutes = settings ? trackMinutes(settings.study, all, focus?.kind).dsa : 0;
  const slot = useMemo(() => (started && settings && dsaMinutes ? testFor(today, settings, tests, dsaMinutes) : undefined), [started, settings, dsaMinutes, tests, today]);
  const missed = useMemo(() => missedGroups(tests, today), [tests, today]);
  const basis = useMemo(() => basisOf(settings, levels, focus?.id, focus?.on, focus?.kind, app?.prep?.on, slot?.id, slot?.block, missed), [settings, levels, focus, app, slot, missed]);

  useEffect(() => {
    if (!ready || !settings || !started || day?.basis === basis) return;
    const first = focus ? boosts(focus, data.applications, all.flatMap((g) => g.items)) : [];
    const next = buildDay({ groups: all, progress, settings, levels, today, round: focus?.kind, boosts: first, missed, test: slot && { id: slot.id, block: slot.block }, done: doneItems(day, progress) }, basis, focus && focusLabel(focus));
    changePlan(saveDay(next));
  }, [ready, settings, started, day, basis, focus, data.applications, all, progress, levels, today, slot, missed]);

  const byId = useMemo(() => new Map<string, PlanItem>([...all.flatMap((g) => g.items), ...(day?.extras ?? [])].map((i) => [i.id, i])), [all, day?.extras]);

  return { ready, failed, started, plan, settings, levels, progress, catalog, groups, dsaMinutes, slot, tests, ahead, focus, today, day: day?.basis === basis ? day : undefined, byId, applications: data.applications };
}

export type Planner = ReturnType<typeof usePlanner>;
