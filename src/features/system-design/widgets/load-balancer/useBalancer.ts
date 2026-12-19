import { useCallback, useState } from 'react';

export type Algorithm = 'round-robin' | 'least-conn' | 'ip-hash';
export interface Server {
  name: string;
  active: number[]; // remaining ticks per open request
  served: number;
  down: boolean;
}

const fresh = (): Server[] => ['A', 'B', 'C'].map((name) => ({ name, active: [], served: 0, down: false }));

/** Simulates requests of varying duration from 6 clients against 3 servers. */
export function useBalancer() {
  const [algo, setAlgo] = useState<Algorithm>('round-robin');
  const [servers, setServers] = useState<Server[]>(fresh);
  const [cursor, setCursor] = useState(0);
  const [last, setLast] = useState('');

  const pick = (healthy: number[], client: number): number => {
    if (algo === 'round-robin') return healthy[cursor % healthy.length];
    if (algo === 'least-conn') return healthy.reduce((best, i) => (servers[i].active.length < servers[best].active.length ? i : best), healthy[0]);
    return healthy[client % healthy.length]; // naive hash: changes when the healthy set changes
  };

  const tick = useCallback(() => {
    const healthy = servers.map((s, i) => (s.down ? -1 : i)).filter((i) => i >= 0);
    const client = Math.floor(Math.random() * 6) + 1;
    const duration = Math.random() > 0.7 ? 6 : 1; // some requests are slow (uploads, long polls)
    const target = healthy.length ? pick(healthy, client) : -1;
    setCursor((c) => c + 1);
    setLast(target >= 0 ? `client ${client} → server ${servers[target].name}${duration > 1 ? ' (slow request)' : ''}` : 'all servers down → 503');
    setServers((ss) =>
      ss.map((s, i) => ({
        ...s,
        active: [...s.active.map((t) => t - 1).filter((t) => t > 0), ...(i === target ? [duration] : [])],
        served: s.served + (i === target ? 1 : 0),
      })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servers, algo, cursor]);

  const toggleDown = (i: number) => setServers((ss) => ss.map((s, j) => (j === i ? { ...s, down: !s.down, active: [] } : s)));
  const reset = () => setServers(fresh());

  return { algo, setAlgo, servers, tick, toggleDown, reset, last };
}
