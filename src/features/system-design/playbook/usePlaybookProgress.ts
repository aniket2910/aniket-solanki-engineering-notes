import { useCallback, useMemo } from 'react';
import { playbookDone } from '../sync/state';

/** Which playbook items you've ticked, kept in Postgres and shared by the web and desktop apps. */
export function usePlaybookProgress() {
  const ids = playbookDone.use();
  const done = useMemo(() => new Set(ids), [ids]);

  const toggle = useCallback((id: string) => playbookDone.update((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id])), []);
  const reset = useCallback(() => playbookDone.update(() => []), []);

  return { done, toggle, reset };
}
