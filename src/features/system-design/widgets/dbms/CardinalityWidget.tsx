import { useState } from 'react';
import { Choice, Controls, Note } from '../parts';
import type { TableData } from './data';
import { Tables } from './DataTable';
import './dbms.css';

type Kind = 'one' | 'many' | 'mn';

const people: TableData = { name: 'customers', columns: ['id', 'name'], rows: [[1, 'Asha'], [2, 'Ravi']] };

const KINDS: { id: Kind; label: string; left: string; right: string; verb: string; ends: [string, string]; tables: TableData[]; text: string }[] = [
  {
    id: 'one', label: 'One to one', left: 'Customer', verb: 'has', right: 'Wallet', ends: ['1', '1'],
    tables: [people, { name: 'wallets', columns: ['id', 'customer_id UNIQUE', 'balance'], rows: [[1, 1, 500], [2, 2, 200]], cells: { '0:1': 'hot', '1:1': 'hot' } }],
    text: 'Put the foreign key on one side and make it UNIQUE. Without UNIQUE, one customer could have two wallets.',
  },
  {
    id: 'many', label: 'One to many', left: 'Customer', verb: 'places', right: 'Order', ends: ['1', 'N'],
    tables: [people, { name: 'orders', columns: ['id', 'customer_id', 'amount'], rows: [[101, 1, 250], [102, 1, 400], [103, 2, 150]], cells: { '0:1': 'hot', '1:1': 'hot', '2:1': 'hot' } }],
    text: 'The foreign key goes on the "many" side. Each order has only one customer, so one column is enough.',
  },
  {
    id: 'mn', label: 'Many to many', left: 'Order', verb: 'contains', right: 'Dish', ends: ['M', 'N'],
    tables: [
      { name: 'orders', columns: ['id'], rows: [[101], [102]] },
      { name: 'order_items', columns: ['order_id', 'dish_id', 'qty'], rows: [[101, 1, 2], [101, 2, 1], [102, 2, 3]], cells: { '0:0': 'hot', '0:1': 'hot', '1:0': 'hot', '1:1': 'hot', '2:0': 'hot', '2:1': 'hot' } },
      { name: 'dishes', columns: ['id', 'name'], rows: [[1, 'Dosa'], [2, 'Tea']] },
    ],
    text: 'One foreign key is not enough here, so we make a third table with both keys. The quantity belongs to the relationship, so it also goes in this table.',
  },
];

export function CardinalityWidget() {
  const [id, setId] = useState<Kind>('many');
  const k = KINDS.find((x) => x.id === id)!;
  return (
    <div>
      <Controls>
        <Choice label="Relationship" value={id} options={KINDS} onChange={setId} />
      </Controls>
      <svg className="er" viewBox="0 0 460 90" role="img" aria-label={`${k.left} ${k.verb} ${k.right}, ${k.ends.join(' to ')}`}>
        <path className="er__line" d="M110 45H165M295 45H350" />
        <rect className="er__box" x="10" y="22" width="100" height="46" rx="6" />
        <path className="er__box" d="M230 8 295 45 230 82 165 45z" />
        <rect className="er__box" x="350" y="22" width="100" height="46" rx="6" />
        <text className="graph__label" x="60" y="45">{k.left}</text>
        <text className="graph__label" x="230" y="45">{k.verb}</text>
        <text className="graph__label" x="400" y="45">{k.right}</text>
        <text className="er__end" x="136" y="34">{k.ends[0]}</text>
        <text className="er__end" x="324" y="34">{k.ends[1]}</text>
      </svg>
      <Tables tables={k.tables} />
      <Note>{k.text}</Note>
    </div>
  );
}
