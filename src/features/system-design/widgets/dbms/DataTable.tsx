import { cx } from '@/shared/lib/cx';
import type { TableData } from './data';

/** A small database table. Rows and cells can be marked, and NULL is shown as NULL. */
export function DataTable({ name, columns, rows, marks, cells }: TableData) {
  return (
    <div className="dt">
      <div className="dt__name">{name}</div>
      <div className="dt__scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th key={i}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} className={cx(marks?.[r] && `is-${marks[r]}`)}>
                {row.map((cell, c) => (
                  <td key={c} className={cx(cell === null && 'is-null', cells?.[`${r}:${c}`] && `is-${cells[`${r}:${c}`]}`)}>
                    {cell ?? 'NULL'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="dt__empty">No rows</p>}
      </div>
    </div>
  );
}

export function Tables({ tables }: { tables: TableData[] }) {
  return (
    <div className="dt-row">
      {tables.map((t) => (
        <DataTable key={t.name} {...t} />
      ))}
    </div>
  );
}
