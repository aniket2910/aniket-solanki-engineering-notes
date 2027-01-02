// A database with a fixed number of connections and one line of waiting queries.

export interface Query {
  /** The cached item it rebuilds, or -1 for another feature's query. */
  item: number;
  takes: number;
  /** When each request that waits for this answer arrived. */
  callers: number[];
  done: (now: number) => void;
}

export class Database {
  private queue: Query[] = [];
  private head = 0;
  private active: { query: Query; ends: number }[] = [];
  /** Rebuild queries that wait or run now. */
  rebuilds = 0;
  private readonly connections: number;

  constructor(connections: number) {
    this.connections = connections;
  }

  get waiting() {
    return this.queue.length - this.head;
  }
  get running() {
    return this.active.length;
  }

  add(query: Query) {
    if (query.item >= 0) this.rebuilds++;
    this.queue.push(query);
  }

  /** Finishes what is due, then gives free connections to the queries that waited longest. */
  step(now: number) {
    const due = this.active.filter((a) => a.ends <= now);
    if (due.length) this.active = this.active.filter((a) => a.ends > now);
    for (const { query } of due) {
      if (query.item >= 0) this.rebuilds--;
      query.done(now);
    }
    while (this.active.length < this.connections && this.waiting) {
      const query = this.queue[this.head++];
      this.active.push({ query, ends: now + query.takes });
    }
  }

  /** Queries that never finished before the run ended. */
  unfinished(): Query[] {
    return [...this.active.map((a) => a.query), ...this.queue.slice(this.head)];
  }
}
