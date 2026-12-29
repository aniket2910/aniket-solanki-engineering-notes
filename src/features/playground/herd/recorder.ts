import type { Query } from './database.ts';
import { MODEL, type Run, type Sample } from './types.ts';

/** Writes down what happens in a run, in tenths of a second and in totals. */
export class Recorder {
  private samples: Sample[] = Array.from({ length: MODEL.length / MODEL.sample }, () => ({ requests: 0, hits: 0, waiting: 0, running: 0, failed: 0 }));
  private requests = 0;
  private hits = 0;
  private stale = 0;
  private waited = 0;
  private failed = 0;
  private slowest = 0;
  rebuilds = 0;
  other = { requests: 0, failed: 0 };

  private at(ms: number): Sample | undefined {
    return this.samples[Math.floor(ms / MODEL.sample)];
  }
  request(now: number) {
    this.requests++;
    this.at(now)!.requests++;
  }
  hit(now: number, old = false) {
    this.hits++;
    if (old) this.stale++;
    this.at(now)!.hits++;
  }
  fail(when: number) {
    this.failed++;
    const sample = this.at(when);
    if (sample) sample.failed++;
  }
  /** The database answered a page request. After the timeout nobody is there to read it. */
  answered(arrived: number, now: number) {
    if (now - arrived > MODEL.timeout) return this.fail(arrived + MODEL.timeout);
    this.waited++;
    this.slowest = Math.max(this.slowest, now - arrived);
  }
  otherAnswered(arrived: number, now: number) {
    if (now - arrived > MODEL.timeout) this.other.failed++;
  }
  database(now: number, waiting: number, running: number) {
    const sample = this.at(now)!;
    sample.waiting = Math.max(sample.waiting, waiting);
    sample.running = Math.max(sample.running, running);
  }

  finish(unfinished: Query[]): Run {
    let open = 0;
    for (const { item, callers } of unfinished) {
      for (const arrived of callers) {
        const late = arrived + MODEL.timeout < MODEL.length;
        if (item < 0) this.other.failed += Number(late);
        else if (late) this.fail(arrived + MODEL.timeout);
        else open++;
      }
    }
    const { samples, requests, hits, stale, waited, failed, slowest, rebuilds, other } = this;
    return { samples, requests, hits, stale, waited, failed, slowest, rebuilds, other, open, peakWaiting: Math.max(...samples.map((s) => s.waiting)) };
  }
}
