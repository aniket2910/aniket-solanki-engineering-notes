// What each isolation level does with each problem, as a timeline of two transactions.

export type Problem = 'dirty' | 'repeat' | 'phantom' | 'lost' | 'skew';
export type IsoLevel = 'ru' | 'rc' | 'rr' | 's';

export const LEVELS: { id: IsoLevel; label: string }[] = [
  { id: 'ru', label: 'Read uncommitted' },
  { id: 'rc', label: 'Read committed' },
  { id: 'rr', label: 'Repeatable read' },
  { id: 's', label: 'Serializable' },
];

/** The first level that stops the problem in PostgreSQL. */
const STOPS_AT: Record<Problem, IsoLevel> = { dirty: 'rc', repeat: 'rr', phantom: 'rr', lost: 'rr', skew: 's' };
const rank = (l: IsoLevel) => LEVELS.findIndex((x) => x.id === l);
export const happens = (p: Problem, l: IsoLevel) => rank(l) < rank(STOPS_AT[p]);

export interface Moment {
  a?: string;
  b?: string;
  /** The line where it goes wrong, or where the database steps in. */
  key?: boolean;
}

interface Story {
  id: Problem;
  label: string;
  bad: Moment[];
  safe: Moment[];
  badNote: string;
  safeNote: string;
}

const start = (a: string, b: string): Moment => ({ a, b });
const ERROR = 'ERROR: could not serialize access. Roll back and try again';

export const STORIES: Story[] = [
  {
    id: 'dirty', label: 'Dirty read',
    bad: [{ a: 'UPDATE stock: 5 → 0 (not committed)' }, { b: 'reads stock = 0', key: true }, { a: 'ROLLBACK, stock is 5 again' }, { b: 'tells the user "sold out"' }],
    safe: [{ a: 'UPDATE stock: 5 → 0 (not committed)' }, { b: 'reads stock = 5, the last committed value', key: true }, { a: 'ROLLBACK, stock is still 5' }, { b: 'tells the user "available"' }],
    badNote: 'B used a value that never really existed. PostgreSQL does not allow this even if you ask for Read uncommitted: it gives you Read committed.',
    safeNote: 'B sees only committed data.',
  },
  {
    id: 'repeat', label: 'Non-repeatable read',
    bad: [{ a: 'reads price = 200' }, { b: 'UPDATE price to 250, COMMIT' }, { a: 'reads price = 250', key: true }],
    safe: [{ a: 'reads price = 200' }, { b: 'UPDATE price to 250, COMMIT' }, { a: 'reads price = 200, from its own snapshot', key: true }],
    badNote: 'A read the same row two times in one transaction and got two answers.',
    safeNote: 'A works on one snapshot, which was taken at its first query.',
  },
  {
    id: 'phantom', label: 'Phantom read',
    bad: [{ a: 'COUNT orders of today = 10' }, { b: 'INSERT a new order, COMMIT' }, { a: 'COUNT orders of today = 11', key: true }],
    safe: [{ a: 'COUNT orders of today = 10' }, { b: 'INSERT a new order, COMMIT' }, { a: 'COUNT orders of today = 10', key: true }],
    badNote: 'No old row changed, but a new row appeared in the same condition.',
    safeNote: 'The SQL standard allows phantoms at Repeatable read. PostgreSQL is stricter, because its snapshot hides new rows also.',
  },
  {
    id: 'lost', label: 'Lost update',
    bad: [start('reads wallet = 100', 'reads wallet = 100'), { a: 'writes 100 + 10 = 110, COMMIT' }, { b: 'writes 100 + 20 = 120, COMMIT', key: true }],
    safe: [start('reads wallet = 100', 'reads wallet = 100'), { a: 'writes 100 + 10 = 110, COMMIT' }, { b: ERROR, key: true }, { b: 'tries again: reads 110, writes 130, COMMIT' }],
    badNote: 'The answer should be 130. The 10 rupees from A are lost, and there is no error.',
    safeNote: 'The database saw that the row changed after the snapshot of B, so it stopped B. Your code must catch this error and retry.',
  },
  {
    id: 'skew', label: 'Write skew',
    bad: [start('2 riders are on duty, so I can leave', '2 riders are on duty, so I can leave'), { a: 'sets rider 1 to off duty, COMMIT' }, { b: 'sets rider 2 to off duty, COMMIT', key: true }],
    safe: [start('2 riders are on duty, so I can leave', '2 riders are on duty, so I can leave'), { a: 'sets rider 1 to off duty, COMMIT' }, { b: ERROR, key: true }, { b: 'tries again: only 1 rider is on duty, so stays' }],
    badNote: 'They changed different rows, so there is no row conflict. But the rule "at least one rider on duty" is broken.',
    safeNote: 'Only Serializable checks what each transaction has read, so only it can catch this.',
  },
];

export const storyOf = (p: Problem) => STORIES.find((s) => s.id === p)!;
