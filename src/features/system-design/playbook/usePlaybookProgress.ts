import { useCallback, useEffect, useState } from 'react';
import { safeStorage } from '@/shared/lib/safeStorage';

const KEY = 'sdp:playbook';

/** Which playbook items you've ticked — remembered in this browser only. */
export function usePlaybookProgress() {
  const [done, setDone] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(safeStorage.get(KEY) ?? '[]') as string[]);
    } catch {
      return new Set();
    }
  });

  useEffect(() => safeStorage.set(KEY, JSON.stringify([...done])), [done]);

  const toggle = useCallback(
    (id: string) =>
      setDone((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    [],
  );
  const reset = useCallback(() => setDone(new Set()), []);

  return { done, toggle, reset };
}
