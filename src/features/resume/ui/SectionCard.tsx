import type { ReactNode } from 'react';
import { Field, TextInput } from '../../../design-system/form/Field';
import { Icon } from '../../../design-system/Icon';
import { IconButton } from '../../../design-system/IconButton';
import { cx } from '../../../shared/lib/cx';
import type { Section } from '../model/types';
import { SectionBody, type SavedLines } from './SectionBody';

type Props = { value: Section; open: boolean; handle: ReactNode; saved: SavedLines; onToggle: () => void; onChange: (patch: Partial<Section>) => void; onDelete: () => void };

const countOf = (s: Section) => (s.kind === 'text' ? '' : String(s.kind === 'lines' ? s.lines.length : s.entries.length));

/** One section of the resume: drag it, rename it, hide it, delete it, or open it to edit what it says. */
export function SectionCard({ value: s, open, handle, saved, onToggle, onChange, onDelete }: Props) {
  const name = s.heading || 'Section without a heading';
  return (
    <section aria-label={name} className="rounded-m border border-line bg-surface shadow-s">
      <div className="flex items-center gap-1 p-1.5">
        {handle}
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1 text-left">
          <span className={cx('truncate text-sm font-semibold', s.hidden ? 'text-ink-4 line-through' : 'text-ink')}>{name}</span>
          <span className="text-xs text-ink-4 tabular-nums">{s.hidden ? 'hidden' : countOf(s)}</span>
          <Icon name="chevronDown" size={14} className={cx('ml-auto shrink-0 text-ink-4 transition-transform', open && 'rotate-180')} />
        </button>
        <IconButton icon="eye" label={s.hidden ? `Show ${name} on the resume` : `Hide ${name} from the resume`} small onClick={() => onChange({ hidden: !s.hidden })} className={s.hidden ? 'opacity-40' : ''} />
        <IconButton icon="trash" label={`Delete ${name}`} small onClick={onDelete} />
      </div>
      {open && (
        <div className="flex flex-col gap-4 border-t border-line p-3">
          <Field label="Heading">
            <TextInput compact value={s.heading} onChange={(e) => onChange({ heading: e.target.value })} />
          </Field>
          <SectionBody value={s} saved={saved} onChange={onChange} />
        </div>
      )}
    </section>
  );
}
