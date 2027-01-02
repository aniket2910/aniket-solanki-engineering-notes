import { useState } from 'react';
import { cx } from '@/shared/lib/cx';
import { Choice, Controls, Note } from '../parts';
import './dbms.css';

const LAYERS = [
  { id: 'app', name: 'Application', what: 'Queries from the restaurant screen' },
  { id: 'external', name: 'External level (views)', what: 'restaurant_orders: id, status, total. No customer phone' },
  { id: 'logical', name: 'Logical level (tables)', what: 'customers, orders, order_items, keys and constraints' },
  { id: 'physical', name: 'Physical level (storage)', what: 'pages, files, indexes, on SSD' },
];

type Change = 'index' | 'disk' | 'column' | 'split';
type State = 'changed' | 'mapping' | 'safe';
const CHANGES: { id: Change; label: string; states: Partial<Record<string, State>>; text: string }[] = [
  { id: 'index', label: 'Add an index', states: { physical: 'changed' }, text: 'Only the storage changed. The tables and queries are the same, but the queries can be faster. This is physical data independence.' },
  { id: 'disk', label: 'Move to a new disk', states: { physical: 'changed' }, text: 'The files are in a new place, but no table and no query knows about it. This is also physical data independence.' },
  { id: 'column', label: 'Add a column', states: { logical: 'changed' }, text: 'A new column in customers does not affect the view, because the view selects only its own columns. This is logical data independence.' },
  { id: 'split', label: 'Split a table', states: { logical: 'changed', external: 'mapping' }, text: 'The view definition is updated to join the two new tables, but it still returns the same columns. So the application does not change. Logical independence is harder, because someone has to update this mapping.' },
];
const LABEL: Record<State, string> = { changed: 'changed', mapping: 'definition updated', safe: 'no change' };

export function LevelsWidget() {
  const [id, setId] = useState<Change>('index');
  const change = CHANGES.find((c) => c.id === id)!;
  return (
    <div>
      <Controls>
        <Choice label="Change to make" value={id} options={CHANGES} onChange={setId} />
      </Controls>
      <div className="levels">
        {LAYERS.map((l) => {
          const state = change.states[l.id] ?? 'safe';
          return (
            <div key={l.id} className={cx('levels__row', state !== 'safe' && `is-${state}`)}>
              <div>
                <strong>{l.name}</strong>
                <span>{l.what}</span>
              </div>
              <em>{LABEL[state]}</em>
            </div>
          );
        })}
      </div>
      <Note tone="good">{change.text}</Note>
    </div>
  );
}
