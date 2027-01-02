import { useState } from 'react';
import { cx } from '@/shared/lib/cx';
import { Note } from '../parts';
import { closure, keyKind, type Dependency } from './logic';
import './dbms.css';

const COLUMNS = ['order_id', 'dish_id', 'qty', 'dish', 'price', 'customer_id', 'phone'];
const RULES: Dependency[] = [
  ['order_id,dish_id', 'qty'],
  ['dish_id', 'dish'],
  ['dish_id', 'price'],
  ['order_id', 'customer_id'],
  ['customer_id', 'phone'],
];
const arrow = ([from, to]: Dependency) => `${from.replace(',', ', ')} → ${to}`;

const VERDICT = {
  none: 'This is not a key, because it does not decide all the columns.',
  super: 'This is a super key, but not a candidate key. You can remove a column and it still decides everything.',
  candidate: 'This is a candidate key. It decides all the columns, and there is nothing extra in it.',
};

export function ClosureWidget() {
  const [picked, setPicked] = useState<string[]>(['order_id']);
  const { known, used } = closure(picked, RULES);
  const kind = keyKind(picked, COLUMNS, RULES);
  const toggle = (c: string) => setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));
  return (
    <div>
      <div className="w-label">Pick the starting columns</div>
      <div className="chips">
        {COLUMNS.map((c) => (
          <button key={c} type="button" aria-pressed={picked.includes(c)} className={cx('chip', picked.includes(c) ? 'is-picked' : known.has(c) && 'is-known')} onClick={() => toggle(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="w-grid-2">
        <div>
          <div className="w-label">Rules (functional dependencies)</div>
          <ul className="rules">
            {RULES.map((r) => (
              <li key={arrow(r)} className={cx(used.includes(r) && 'is-used')}>
                {arrow(r)}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="w-label">Closure</div>
          <pre className="w-code">{picked.length ? `{${picked.join(', ')}}⁺ =\n${COLUMNS.filter((c) => known.has(c)).join(', ')}` : 'Pick at least one column'}</pre>
        </div>
      </div>
      <Note tone={kind === 'candidate' ? 'good' : undefined}>{VERDICT[kind]}</Note>
    </div>
  );
}
