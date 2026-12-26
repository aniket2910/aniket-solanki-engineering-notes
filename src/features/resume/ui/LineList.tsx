import { Button } from '../../../design-system/Button';
import { Icon } from '../../../design-system/Icon';
import { IconButton } from '../../../design-system/IconButton';
import { Select } from '../../../design-system/form/Field';
import { Sortable } from '../../../design-system/Sortable';
import { cx } from '../../../shared/lib/cx';
import { sized } from '../../../design-system/form/control';
import { inOrder, line, patchIn, without } from '../model/sections';
import type { Line } from '../model/types';

type Props = {
  lines: Line[];
  onChange: (next: Line[]) => void;
  /** "bullet", "line": used in the buttons. */
  noun: string;
  placeholder: string;
  /** Lines you already wrote in Me, to add with one pick. */
  saved: string[];
};

/** Text rows you can write, drag into order, remove, or bring in from your saved experience. */
export function LineList({ lines, onChange, noun, placeholder, saved }: Props) {
  const left = saved.filter((s) => !lines.some((l) => l.text.trim() === s));
  return (
    <div className="flex flex-col gap-2">
      <Sortable items={lines.map((l) => l.id)} onReorder={(ids) => onChange(inOrder(lines, ids))} label={`${noun}s in order`} name={(id) => lines.find((l) => l.id === id)?.text || noun}>
        {(id, handle) => (
          <div className="flex items-start gap-1">
            {handle}
            <textarea
              rows={1}
              aria-label={noun}
              value={lines.find((l) => l.id === id)?.text ?? ''}
              placeholder={placeholder}
              onChange={(e) => onChange(patchIn(lines, id, { text: e.target.value.replace(/\n/g, ' ') }))}
              className={cx(sized('min-w-0 flex-1', true), '[field-sizing:content] resize-none leading-relaxed')}
            />
            <IconButton icon="trash" label={`Delete this ${noun}`} small onClick={() => onChange(without(lines, id))} />
          </div>
        )}
      </Sortable>
      <div className="flex flex-wrap items-center gap-2 pl-8">
        <Button small variant="ghost" onClick={() => onChange([...lines, line()])}>
          <Icon name="plus" size={12} />
          Add a {noun}
        </Button>
        {left.length > 0 && (
          <Select compact className="w-48" aria-label={`Add a saved ${noun}`} placeholder="Add from my experience" value="" options={left.map((s) => ({ value: s, label: s }))} onChange={(s) => onChange([...lines, line(s)])} />
        )}
      </div>
    </div>
  );
}
