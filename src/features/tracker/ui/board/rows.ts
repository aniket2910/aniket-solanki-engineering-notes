import { assessFit } from '../../model/fit';
import { applyFilter, byRecent } from '../../model/filter';
import { isoToday } from '../../model/empty';
import { looksGhosted } from '../../model/status';
import { appYear } from '../../model/years';
import type { Application, Target, TrackerData, TrackerFilter } from '../../model/types';

/** An application with everything the board and list need already worked out. */
export type Row = {
  app: Application;
  target?: Target;
  fit: ReturnType<typeof assessFit>;
  ghosted: boolean;
};

/** The year's applications, filtered and enriched, newest activity first. */
export function buildRows(data: TrackerData, year: number, filter: TrackerFilter): Row[] {
  const targets = new Map(data.targets.map((t) => [t.id, t]));
  const today = isoToday();
  const inYear = data.applications.filter((a) => appYear(a) === year);
  return applyFilter(inYear, data.targets, filter)
    .sort(byRecent)
    .map((app) => {
      const target = app.targetId ? targets.get(app.targetId) : undefined;
      return { app, target, fit: assessFit(target, app), ghosted: looksGhosted(app, data.ghostAfterDays, today) };
    });
}
