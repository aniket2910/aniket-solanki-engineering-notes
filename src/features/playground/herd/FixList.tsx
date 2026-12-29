import { fixes as notes, type FixNote } from '@content/playground/thundering-herd.ts';
import { Segmented } from '@/design-system/Segmented';
import { Markdown } from '@/features/dsa/blocks/Markdown';
import { cx } from '@/shared/lib/cx';
import type { Fixes, Merge } from './types';

const MERGE: { value: Merge; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'server', label: 'In each server' },
  { value: 'shared', label: 'Across servers' },
];

const PARTS: { key: 'how' | 'why' | 'whyNot' | 'cost'; label: string }[] = [
  { key: 'how', label: 'How it works' },
  { key: 'why', label: 'Why use it' },
  { key: 'whyNot', label: 'Why not' },
  { key: 'cost', label: 'What it costs' },
];

type Props = { fixes: Fixes; onChange: (patch: Partial<Fixes>) => void };

function Fix({ note, fixes, onChange }: Props & { note: FixNote }) {
  const id = note.id;
  const on = id === 'merge' ? fixes.merge !== 'off' : fixes[id];
  const text = (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="font-medium text-ink">{note.name}</span>
      <span className="text-sm text-ink-3">{note.short}</span>
    </span>
  );
  return (
    <li className={cx('flex flex-col gap-3 rounded-m border p-4 transition-colors', on ? 'border-accent bg-accent-soft' : 'border-line-strong bg-surface')}>
      {id === 'merge' ? (
        <>
          {text}
          <Segmented id="herd-merge" label={note.name} value={fixes.merge} options={MERGE} onChange={(merge) => onChange({ merge })} />
        </>
      ) : (
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={fixes[id]} onChange={(e) => onChange({ [id]: e.target.checked })} className="mt-1 size-4 shrink-0 cursor-pointer accent-accent" />
          {text}
        </label>
      )}
      <details>
        <summary className="w-fit cursor-pointer text-sm text-ink-3 hover:text-ink">Trade-offs</summary>
        <dl className="mt-3 flex flex-col gap-3 text-sm">
          {PARTS.map((p) => (
            <div key={p.key}>
              <dt className="font-medium text-ink">{p.label}</dt>
              <dd className="text-ink-2"><Markdown text={note[p.key]} inline /></dd>
            </div>
          ))}
        </dl>
      </details>
    </li>
  );
}

/** The fixes you can switch on, each with its trade-offs. They work together. */
export function FixList(props: Props) {
  return (
    <ul className="flex flex-col gap-3">
      {notes.map((note) => (
        <Fix key={note.id} note={note} {...props} />
      ))}
    </ul>
  );
}
