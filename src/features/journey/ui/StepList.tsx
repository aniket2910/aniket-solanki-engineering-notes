import { useState } from 'react';
import { Button } from '../../../design-system/Button';
import { EXTRA, POINTS, STUDY_CAP } from '../model/steps';
import type { Point } from '../model/line';
import { whenOf } from './when';

const SHOWN = 8;

/** Everything that earned points, newest first. */
export function StepList({ points, onEdit }: { points: Point[]; onEdit: (id: string) => void }) {
  const [all, setAll] = useState(false);
  const rows = [...points].reverse();
  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto rounded-m border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-ink-4">
            <tr>{['What', 'When', 'Points', 'Earned'].map((h, i) => <th key={h} scope="col" className={`px-4 py-3 font-medium ${i > 1 ? 'text-right' : ''}`}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.slice(0, all ? undefined : SHOWN).map((p) => (
              <tr key={p.id} className="border-t border-line align-top">
                <td className="min-w-52 px-4 py-3">
                  {p.entryId ? <button type="button" onClick={() => onEdit(p.entryId!)} className="cursor-pointer text-left font-medium text-ink hover:underline">{p.title}</button> : <span className="font-medium text-ink">{p.title}</span>}
                  <span className="block text-xs text-ink-4">{p.why}</span>
                </td>
                <td className="px-4 py-3 text-ink-3">{whenOf(p)}</td>
                <td className="px-4 py-3 text-right text-ink-2 tabular-nums">+{p.points}</td>
                <td className="px-4 py-3 text-right text-ink-2 tabular-nums">{p.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="px-4 py-6 text-sm text-ink-3">Nothing yet.</p>}
      </div>
      {rows.length > SHOWN && <Button small variant="ghost" className="self-start" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</Button>}
      <details className="text-sm text-ink-3">
        <summary className="cursor-pointer">How points work</summary>
        <p className="mt-2 max-w-2xl">
          Promotion {POINTS.promotion}, education {POINTS.education}, new role {POINTS.role}, award or bonus {POINTS.award}, certification {POINTS.certification}, work {POINTS.work}. An entry with a number adds {EXTRA.metric}, and one of your strongest adds {EXTRA.strongest}. Each active day adds {POINTS.study}, up to {STUDY_CAP} a month. These points never go down: a break or a lost job doesn't remove what you learned.
        </p>
      </details>
    </div>
  );
}
