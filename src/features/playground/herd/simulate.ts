// Runs 30 seconds of traffic, request by request. The same input always gives the same run.

import { Database, type Query } from './database.ts';
import { Recorder } from './recorder.ts';
import { MODEL, type Cause, type Fixes, type Run, type Settings } from './types.ts';

/** Repeatable random numbers from 0 to 1 (a small linear generator is enough here). */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

export function simulate(cause: Cause, fixes: Fixes, settings: Settings): Run {
  const { ttl, step } = MODEL;
  // Two generators, so traffic stays the same when a fix uses random numbers.
  const traffic = seeded(7);
  const spread = seeded(99);
  const items = cause === 'hot' ? 1 : MODEL.items;
  const life = () => (fixes.jitter ? ttl * (1 - spread() * MODEL.jitterShare) : ttl);
  // Before a restart the items expire at different times, so the restart is the only event.
  const expires = Array.from({ length: items }, (_, i) => (cause === 'restart' ? ((i + 1) / items) * ttl : life()));
  const refreshing = new Set<number>();
  const flights = new Map<number, Query>();
  const db = new Database(settings.connections);
  const log = new Recorder();
  const full = () => fixes.cap && db.rebuilds >= settings.connections / 2;

  const rebuild = (item: number, callers: number[], after: () => void): Query => {
    const query: Query = {
      item, takes: settings.queryMs, callers,
      done: (now) => {
        expires[item] = now + life();
        after();
        for (const at of callers) log.answered(at, now);
      },
    };
    log.rebuilds++;
    db.add(query);
    return query;
  };
  const refresh = (item: number) => {
    if (refreshing.has(item) || full()) return;
    refreshing.add(item);
    rebuild(item, [], () => refreshing.delete(item));
  };
  const miss = (item: number, server: number, now: number) => {
    const flight = fixes.merge === 'shared' ? item : item * settings.servers + server;
    const joined = fixes.merge === 'off' ? undefined : flights.get(flight);
    if (joined) joined.callers.push(now);
    else if (full()) log.fail(now);
    else {
      const query = rebuild(item, [now], () => flights.get(flight) === query && flights.delete(flight));
      flights.set(flight, query);
    }
  };
  const request = (now: number) => {
    const item = Math.floor(traffic() * items);
    const server = Math.floor(traffic() * settings.servers);
    const left = expires[item] - now;
    log.request(now);
    if (left > 0) {
      log.hit(now);
      if (fixes.early && left < ttl * MODEL.earlyShare) refresh(item);
    } else if (fixes.stale && left > -MODEL.staleFor) {
      log.hit(now, true);
      refresh(item);
    } else miss(item, server, now);
  };

  let owed = 0;
  let owedOther = 0;
  for (let now = 0; now < MODEL.length; now += step) {
    if (cause === 'restart' && now === MODEL.restartAt && !fixes.replica) expires.fill(-Infinity);
    db.step(now);
    for (owed += (settings.rps * step) / 1000; owed >= 1; owed--) request(now);
    for (owedOther += (MODEL.otherRps * step) / 1000; owedOther >= 1; owedOther--) {
      const at = now;
      log.other.requests++;
      db.add({ item: -1, takes: MODEL.otherQueryMs, callers: [at], done: (end) => log.otherAnswered(at, end) });
    }
    log.database(now, db.waiting, db.running);
  }
  return log.finish(db.unfinished());
}
