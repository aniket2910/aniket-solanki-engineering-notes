import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '../../../../design-system/Button';
import { TextInput } from '../../../../design-system/form/Field';
import { Icon } from '../../../../design-system/Icon';
import { isFiltered } from '../../model/filter';
import { removePreset, savePreset } from '../../model/edits';
import type { TrackerFilter } from '../../model/types';
import { setView } from '../../store/useTrackView';
import { apply, useTracker } from '../../store/useTracker';

/** Saved filters: one click to get back to "rejected after interview, strong fit" and the like. */
export function Presets({ filter }: { filter: TrackerFilter }) {
  const { presets } = useTracker().data;
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');

  const save = () => {
    if (name.trim()) apply(savePreset(name.trim(), filter));
    setName('');
    setNaming(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <AnimatePresence initial={false}>
        {presets.map((p) => (
          <motion.span key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center rounded-full border border-line-strong text-xs">
            <button type="button" onClick={() => setView({ filter: p.filter })} className="cursor-pointer py-1 pr-1 pl-3 text-ink-2 hover:text-ink">
              {p.name}
            </button>
            <button type="button" aria-label={`Delete preset ${p.name}`} onClick={() => apply(removePreset(p.id))} className="grid size-6 cursor-pointer place-items-center rounded-full text-ink-4 hover:text-ink">
              <Icon name="close" size={10} strokeWidth={2} />
            </button>
          </motion.span>
        ))}
      </AnimatePresence>
      {naming ? (
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <TextInput autoFocus aria-label="Preset name" value={name} onChange={(e) => setName(e.target.value)} onBlur={save} placeholder="Name this filter" compact className="w-40" />
        </form>
      ) : (
        isFiltered(filter) && (
          <Button variant="ghost" small onClick={() => setNaming(true)}>
            Save filter
          </Button>
        )
      )}
    </div>
  );
}
