import { useState } from 'react';
import { Choice, Controls, Note } from '../parts';
import { orders } from './data';
import { DataTable } from './DataTable';
import { rankRows } from './logic';
import './dbms.css';

type By = 'none' | 'status';

export function WindowWidget() {
  const [by, setBy] = useState<By>('none');
  const rows = rankRows(orders, 3, by === 'status' ? 2 : undefined);
  const over = by === 'status' ? 'PARTITION BY status ORDER BY amount DESC' : 'ORDER BY amount DESC';
  const tied = Object.fromEntries(rows.flatMap((r, i) => (r.row[3] === 400 ? [[i, 'hot' as const]] : [])));
  return (
    <div>
      <Controls>
        <Choice label="Partition" value={by} options={[{ id: 'none', label: 'No partition' }, { id: 'status', label: 'Partition by status' }]} onChange={setBy} />
      </Controls>
      <pre className="w-code steps__code">{`RANK() OVER (${over})`}</pre>
      <DataTable name="orders" columns={['id', 'status', 'amount', 'ROW_NUMBER', 'RANK', 'DENSE_RANK']} rows={rows.map((r) => [r.row[0], r.row[2], r.row[3], r.rowNumber, r.rank, r.denseRank])} marks={tied} />
      <Note>
        Orders 102 and 105 both have the amount 400. ROW_NUMBER gives them different numbers, and without one more column in ORDER BY you cannot be sure which one comes first. RANK gives both the same number and then skips one. DENSE_RANK gives both the same number and does not skip.
      </Note>
    </div>
  );
}
