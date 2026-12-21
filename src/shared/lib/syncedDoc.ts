// A document kept in Postgres through the server's /api/state/<key>, shared by the web and desktop
// apps. Reads are synchronous from memory; changes apply at once and save in the background, one at
// a time. Changes are functions, so when the other app saved first they are replayed on its newer
// version and neither change is lost. On window focus it fetches the latest.

import { useSyncExternalStore } from 'react';
import { stateCall, type StateReply, type SyncedDoc, type SyncedDocOptions } from './stateApi';

export { legacyKey, type SyncedDoc, type SyncStatus } from './stateApi';

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export function syncedDoc<T>({ key, empty, parse, legacy }: SyncedDocOptions<T>): SyncedDoc<T> {
  let base = empty();
  let rev = 0;
  let value = base;
  let loaded = false;
  let problem = '';
  let pending: ((t: T) => T)[] = [];
  let inFlight = false;
  let clearLegacy = false;
  const listeners = new Set<() => void>();

  const recompute = () => {
    value = pending.reduce((acc, change) => change(acc), base);
    listeners.forEach((notify) => notify());
  };

  const adopt = (body: StateReply) => {
    base = (body.data == null ? null : parse(body.data)) ?? empty();
    rev = typeof body.rev === 'number' ? body.rev : 0;
  };

  async function flush() {
    if (inFlight || !loaded || !pending.length) return;
    inFlight = true;
    const sending = pending.length;
    const data = value;
    let retry = false;
    try {
      const { status, body } = await stateCall(key, { method: 'PUT', body: JSON.stringify({ baseRev: rev, data }) });
      if (status === 409) {
        adopt(body); // the other app saved first: replay our changes on its version
        retry = true;
      } else if (status !== 200) {
        throw new Error(body.error ?? `Save failed (${status})`);
      } else {
        [base, rev, pending, problem] = [data, body.rev ?? rev + 1, pending.slice(sending), ''];
        if (clearLegacy) legacy?.clear();
        clearLegacy = false;
        retry = pending.length > 0;
      }
    } catch (err) {
      problem = message(err, 'Save failed'); // changes are kept; the next change or focus retries
    }
    inFlight = false;
    recompute();
    if (retry) void flush();
  }

  function takeLegacy() {
    const old = legacy?.read();
    if (!legacy || !old) return;
    const merge = legacy.merge ?? ((server: T, o: T) => (rev === 0 ? o : server));
    pending.unshift((server) => merge(server, old));
    clearLegacy = true;
  }

  async function load() {
    try {
      const { status, body } = await stateCall(key);
      if (status !== 200) throw new Error(body.error ?? `Load failed (${status})`);
      adopt(body);
      if (!loaded) takeLegacy();
      [loaded, problem] = [true, ''];
      void flush();
    } catch (err) {
      problem = message(err, 'Load failed');
    }
    recompute();
  }

  const subscribe = (listener: () => void) => (listeners.add(listener), () => void listeners.delete(listener));

  if (typeof window !== 'undefined') {
    void load();
    const refresh = () => (!loaded ? void load() : pending.length ? void flush() : inFlight ? undefined : void load());
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && refresh());
  }

  return {
    get: () => value,
    error: () => problem,
    update(change) {
      pending.push(change);
      recompute();
      void flush();
    },
    use: () => useSyncExternalStore(subscribe, () => value),
    useStatus: () => useSyncExternalStore(subscribe, () => (loaded ? 'ready' : problem ? 'error' : 'loading')),
  };
}
