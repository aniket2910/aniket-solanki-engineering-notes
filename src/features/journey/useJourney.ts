import { useMemo } from 'react';
import { activityDoc, useActivity } from '../activity/store';
import { useDays } from '../activity/useDays';
import { today as todayIso } from '../dsa/progress/dates';
import { useProgressStatus } from '../dsa/progress/store';
import { useTracker } from '../tracker/store/useTracker';
import { journey } from './model/line';
import { series } from './model/series';

/** Everything the journey shows, from your profile, your days here and your connected accounts. */
export function useJourney() {
  const { phase, data } = useTracker();
  const activity = useActivity();
  const days = useDays();
  const status = [useProgressStatus(), activityDoc.useStatus()];
  const today = todayIso();
  const { roles, accomplishments, profile } = data;
  const points = useMemo(() => journey({ roles, accomplishments, education: profile.education, days, today }), [roles, accomplishments, profile.education, days, today]);
  const values = useMemo(() => series(points, days, today), [points, days, today]);
  // Each part is waited for, so the line is drawn once and not three times.
  return { ready: phase !== 'loading' && !status.includes('loading'), data, activity, days, today, points, values };
}
export type Journey = ReturnType<typeof useJourney>;
