import { widget, type WidgetDef } from '../define';

/** The interactive explainers of the DBMS and SQL notes. */
export const dbmsWidgets: Record<string, WidgetDef> = {
  'db-levels': widget('Three levels of a database', 'Make a change at one level and see who has to change with it.', () => import('./LevelsWidget'), 'LevelsWidget'),
  'db-cardinality': widget('From relationship to tables', 'Pick a relationship and see where the foreign key goes.', () => import('./CardinalityWidget'), 'CardinalityWidget'),
  'db-foreign-key': widget('Delete a parent row', 'Choose an ON DELETE rule, delete Asha, and see what happens to her orders.', () => import('./ForeignKeyWidget'), 'ForeignKeyWidget'),
  'db-closure': widget('Closure and key finder', 'Pick columns and see everything they decide. If they decide all columns, you have a key.', () => import('./ClosureWidget'), 'ClosureWidget'),
  'db-normal-forms': widget('Normalize one table, step by step', 'Go from one wide table to 3NF. The marked cells are the problem in that step.', () => import('./StepWidgets'), 'NormalFormsWidget'),
  'db-crash': widget('Crash in the middle of a transfer', 'Choose when the power goes off, then see what recovery does.', () => import('./StepWidgets'), 'CrashWidget'),
  'db-isolation': widget('Two transactions at the same time', 'Pick a problem and an isolation level, then see if the problem still happens.', () => import('./IsolationWidget'), 'IsolationWidget'),
  'db-schedule': widget('Schedule checker', 'Type a schedule, or pick one, and get its precedence graph and its type.', () => import('./ScheduleWidget'), 'ScheduleWidget'),
  'db-algebra': widget('A query as a pipeline', 'Each operator takes a table and gives a new table.', () => import('./StepWidgets'), 'AlgebraWidget'),
  'db-index': widget('Find a row, with and without an index', 'Search the same data in two ways and count the pages that are read.', () => import('./IndexWidget'), 'IndexWidget'),
  'db-sql-order': widget('The order in which SQL really runs', 'You write SELECT first, but it runs almost at the end.', () => import('./StepWidgets'), 'SqlOrderWidget'),
  'db-window': widget('ROW_NUMBER, RANK and DENSE_RANK', 'Change the partition and compare how each one handles a tie.', () => import('./WindowWidget'), 'WindowWidget'),
  'db-join': widget('Join explorer', 'Change the join type and see which rows stay, and where NULL appears.', () => import('./JoinWidget'), 'JoinWidget'),
};
