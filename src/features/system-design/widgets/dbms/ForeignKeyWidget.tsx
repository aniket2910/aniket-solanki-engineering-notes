import { useState } from 'react';
import { Button } from '@/features/system-design/ui/Button';
import { Choice, Controls, Note } from '../parts';
import { customers, orders, type Cell } from './data';
import { Tables } from './DataTable';
import './dbms.css';

type Rule = 'restrict' | 'cascade' | 'null';
const RULES: { id: Rule; label: string; text: string }[] = [
  { id: 'restrict', label: 'RESTRICT', text: 'Error: Asha still has orders, so the delete is refused. This is the safe choice for business data like orders and payments.' },
  { id: 'cascade', label: 'CASCADE', text: 'Asha is deleted, and her two orders are deleted also. Good for data that has no meaning alone, like the items of a cart. Dangerous for orders.' },
  { id: 'null', label: 'SET NULL', text: 'Asha is deleted. Her orders stay, but they no longer point to any customer. The column must allow NULL.' },
];
const people = customers.slice(0, 2).map((c) => c.slice(0, 2));
const theirs: Cell[][] = orders.slice(0, 3).map((o) => [o[0], o[1], o[3]]);

export function ForeignKeyWidget() {
  const [rule, setRule] = useState<Rule>('restrict');
  const [tried, setTried] = useState(false);
  const gone = tried && rule !== 'restrict';
  const isHers = (o: Cell[]) => o[1] === 1;
  const left = !gone ? theirs : rule === 'cascade' ? theirs.filter((o) => !isHers(o)) : theirs.map((o) => (isHers(o) ? [o[0], null, o[2]] : o));
  const pick = (r: Rule) => {
    setRule(r);
    setTried(false);
  };
  return (
    <div>
      <Controls>
        <Choice label="ON DELETE rule" value={rule} options={RULES} onChange={pick} />
        <Button variant="danger" disabled={tried} onClick={() => setTried(true)}>
          Delete Asha
        </Button>
        <Button disabled={!tried} onClick={() => setTried(false)}>
          Reset
        </Button>
      </Controls>
      <Tables
        tables={[
          { name: 'customers', columns: ['id', 'name'], rows: gone ? people.slice(1) : people },
          { name: 'orders', columns: ['id', 'customer_id', 'amount'], rows: left },
        ]}
      />
      <div aria-live="polite">
        <Note tone={tried ? (rule === 'restrict' ? 'bad' : 'good') : undefined}>{tried ? RULES.find((r) => r.id === rule)!.text : 'Orders 101 and 102 belong to Asha. What should happen to them?'}</Note>
      </div>
    </div>
  );
}
