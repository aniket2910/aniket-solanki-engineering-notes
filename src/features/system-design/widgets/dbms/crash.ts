// Asha (500) sends 100 to Ravi (200), and the power goes off at a moment you choose.

import type { Cell, Step, TableData } from './data.ts';

export type CrashAt = 'none' | 'before' | 'after' | 'without';
export const CRASHES: { id: CrashAt; label: string }[] = [
  { id: 'before', label: 'Crash before COMMIT' },
  { id: 'after', label: 'Crash after COMMIT' },
  { id: 'none', label: 'No crash' },
  { id: 'without', label: 'No transaction' },
];

const accounts = (name: string, asha: Cell, ravi: Cell): TableData => ({ name, columns: ['name', 'balance'], rows: [['Asha', asha], ['Ravi', ravi]] });
const memory = (asha: Cell, ravi: Cell) => accounts('memory (lost in a crash)', asha, ravi);
const file = (asha: Cell, ravi: Cell) => accounts('table file on disk', asha, ravi);
const wal = (...lines: string[]): TableData => ({ name: 'WAL on disk', columns: ['record'], rows: lines.length ? lines.map((l) => [l]) : [['(empty)']] });

const DEBIT = 'T1: Asha 500 → 400';
const CREDIT = 'T1: Ravi 200 → 300';

const begin: Step = { title: 'BEGIN', text: 'Total money is 700. After any crash, it must still be 700.', tables: [memory(500, 200), wal(), file(500, 200)] };
const debit: Step = { title: 'Take 100 from Asha', text: 'The change is made in memory, and a record of it goes to the WAL (Write-Ahead Log). The table file is not changed yet.', tables: [memory(400, 200), wal(DEBIT), file(500, 200)] };
const credit: Step = { title: 'Give 100 to Ravi, then COMMIT', text: 'The COMMIT record is written to the WAL and forced to disk. Only after that the user sees "success". The table file is still old.', tables: [memory(400, 300), wal(DEBIT, CREDIT, 'T1: COMMIT'), file(500, 200)] };

export const crashSteps: Record<CrashAt, Step[]> = {
  before: [
    begin,
    debit,
    { title: 'Power goes off', tone: 'bad', text: 'Memory is gone. In the WAL there is a change of T1, but no COMMIT.', tables: [memory(null, null), wal(DEBIT), file(500, 200)] },
    { title: 'Recovery', tone: 'good', text: 'The database reads the WAL. T1 has no COMMIT, so its change does not count. Total is 700. This is atomicity: all or nothing.', tables: [wal(DEBIT, '(no COMMIT, so T1 is cancelled)'), file(500, 200)] },
  ],
  after: [
    begin,
    debit,
    credit,
    { title: 'Power goes off', tone: 'bad', text: 'Memory is gone, and the table file still has the old values. But the WAL has everything.', tables: [memory(null, null), wal(DEBIT, CREDIT, 'T1: COMMIT'), file(500, 200)] },
    { title: 'Recovery', tone: 'good', text: 'The database finds the COMMIT and does the changes again from the WAL. Total is 700, and the transfer is not lost. This is durability.', tables: [wal(DEBIT, CREDIT, 'T1: COMMIT'), file(400, 300)] },
  ],
  none: [
    begin,
    debit,
    credit,
    { title: 'Checkpoint, some time later', tone: 'good', text: 'In the background, the database writes the changed pages to the table file. After this, the old part of the WAL is not needed for a crash.', tables: [memory(400, 300), wal('T1: COMMIT', 'CHECKPOINT'), file(400, 300)] },
  ],
  without: [
    { ...begin, title: 'Two separate updates', text: 'There is no BEGIN here, so each UPDATE is its own small transaction and commits alone.' },
    { title: 'Take 100 from Asha', text: 'This update commits immediately.', tables: [memory(400, 200), wal(DEBIT, 'COMMIT'), file(500, 200)] },
    { title: 'Power goes off', tone: 'bad', text: 'The second update never ran.', tables: [memory(null, null), wal(DEBIT, 'COMMIT'), file(500, 200)] },
    { title: 'Recovery', tone: 'bad', text: 'The database did its job: it kept the committed update. But total is now 600, so 100 rupees are lost. The mistake is in our code, because we did not use one transaction.', tables: [wal(DEBIT, 'COMMIT'), file(400, 200)] },
  ],
};
