import { useState } from 'react';
import { Choice, Controls, Note } from '../parts';
import { CUSTOMER_COLUMNS, customers, orders, type Cell, type Mark } from './data';
import { Tables } from './DataTable';
import { join, type JoinType } from './logic';
import './dbms.css';

const TYPES: { id: JoinType; label: string; text: string }[] = [
  { id: 'inner', label: 'INNER', text: 'Only the matching rows. Kabir has no order and order 106 has no customer, so both are missing.' },
  { id: 'left', label: 'LEFT', text: 'All customers stay. Kabir has no order, so his order columns are NULL.' },
  { id: 'right', label: 'RIGHT', text: 'All orders stay. Order 106 is a guest order, so its customer columns are NULL.' },
  { id: 'full', label: 'FULL', text: 'Both sides stay: Kabir without an order, and order 106 without a customer.' },
  { id: 'cross', label: 'CROSS', text: 'Every customer with every order: 4 × 6 = 24 rows. This is also what you get if you forget the ON condition in an old style join.' },
];
/** Order id, customer id and amount. The status is not needed here. */
const slim = orders.map((o) => [o[0], o[1], o[3]]);

/** Dims the rows of one side that are not in the result. */
const unused = (rows: Cell[][], result: Cell[][], at: number): Record<number, Mark> => Object.fromEntries(rows.flatMap((r, i) => (result.some((x) => x[at] === r[0]) ? [] : [[i, 'dim' as const]])));

export function JoinWidget() {
  const [type, setType] = useState<JoinType>('inner');
  const result = join(type, customers, slim, 0, 1);
  return (
    <div>
      <Controls>
        <Choice label="Join type" value={type} options={TYPES} onChange={setType} />
      </Controls>
      <Tables
        tables={[
          { name: 'customers', columns: CUSTOMER_COLUMNS, rows: customers, marks: unused(customers, result, 0) },
          { name: 'orders', columns: ['id', 'customer_id', 'amount'], rows: slim, marks: unused(slim, result, 3) },
        ]}
      />
      <Tables tables={[{ name: `result: ${result.length} rows`, columns: [...CUSTOMER_COLUMNS, 'order', 'customer_id', 'amount'], rows: result }]} />
      <Note>{TYPES.find((t) => t.id === type)!.text}</Note>
    </div>
  );
}
