import { useMemo } from 'react';
import { today as todayIso } from '../dsa/progress/dates';
import { useProgress } from '../dsa/progress/store';
import { activeLog, mergeDays } from './model/merge';
import { useActivity } from './store';

/** Every active day, from this app and the connected sites. */
export function useDays() {
  const log = useProgress().days;
  const sites = useActivity().days;
  const today = todayIso();
  return useMemo(() => mergeDays(log, sites, today), [log, sites, today]);
}

/** The same days in the form the streak counter reads. */
export function useActiveLog() {
  const days = useDays();
  return useMemo(() => activeLog(days), [days]);
}
