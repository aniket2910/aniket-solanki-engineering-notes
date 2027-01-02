import { useState } from 'react';
import { cx } from '@/shared/lib/cx';
import { Choice, Controls, Note, Stat } from '../parts';
import { indexPages, KEYS, leafOf, LEAVES, ROOT, scanPages } from './pages';
import './dbms.css';

type Mode = 'tree' | 'range' | 'scan';
const SIZES = [1_000, 100_000, 10_000_000, 1_000_000_000];
const n = (x: number) => x.toLocaleString('en-US');
const RANGE_END = 35;

export function IndexWidget() {
  const [mode, setMode] = useState<Mode>('tree');
  const [key, setKey] = useState(31);
  const [size, setSize] = useState(SIZES[2]);
  const at = leafOf(key);
  const to = mode === 'range' ? Math.max(at, leafOf(RANGE_END)) : at;
  const read = (leaf: number) => (mode === 'scan' ? true : leaf >= at && leaf <= to);
  const hit = (k: number) => (mode === 'range' ? k >= key && k <= Math.max(key, RANGE_END) : k === key);
  return (
    <div>
      <Controls>
        <Choice label="How to search" value={mode} options={[{ id: 'tree', label: 'Index, one value' }, { id: 'range', label: 'Index, a range' }, { id: 'scan', label: 'No index' }]} onChange={setMode} />
        <label className="btree__pick">
          id {mode === 'range' ? '≥' : '='}
          <select value={key} onChange={(e) => setKey(Number(e.target.value))}>
            {KEYS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          {mode === 'range' && `and id ≤ ${Math.max(key, RANGE_END)}`}
        </label>
      </Controls>
      <div className="btree">
        {mode !== 'scan' && (
          <div className="btree__node is-read">
            {ROOT.map((k) => (
              <span key={k}>{k}</span>
            ))}
          </div>
        )}
        <div className="btree__leaves">
          {LEAVES.map((leaf, i) => (
            <div key={i} className={cx('btree__node', read(i) && 'is-read')}>
              {leaf.map((k) => (
                <span key={k} className={cx(hit(k) && 'is-hit')}>
                  {k}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <Note>
        {mode === 'tree' && `The root page says that ${key} can only be in leaf ${at + 1}. So the database reads 2 pages and skips the other leaves.`}
        {mode === 'range' && `It finds ${key} first. The leaves are sorted and linked to each other, so it just walks to the right until it passes ${Math.max(key, RANGE_END)}.`}
        {mode === 'scan' && 'Without an index, the database does not know where the row is, so it reads every page.'}
      </Note>
      <div className="btree__size">
        <Choice label="Rows in the table" value={String(size)} options={SIZES.map((s) => ({ id: String(s), label: `${n(s)} rows` }))} onChange={(v) => setSize(Number(v))} />
      </div>
      <div className="w-stats">
        <Stat label="Pages read without index" value={n(scanPages(size))} hint="about 100 rows in a page" />
        <Stat label="Pages read with index" value={n(indexPages(size))} hint="about 300 keys in an index page, plus 1 table page" />
      </div>
    </div>
  );
}
