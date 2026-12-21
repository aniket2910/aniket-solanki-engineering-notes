import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { TextInput } from '../../../../design-system/form/Field';
import { cx } from '../../../../shared/lib/cx';
import { LINK_PRESETS } from '../../model/links';

/** Tap a kind of link, give its address, and it joins your header (saved to your profile). */
export function AddLink({ onAdd }: { onAdd: (link: { label: string; url: string }) => void }) {
  const [kind, setKind] = useState<(typeof LINK_PRESETS)[number] | null>(null);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const pick = (p: (typeof LINK_PRESETS)[number]) => (setKind(kind?.label === p.label ? null : p), setLabel(p.label === 'Other' ? '' : p.label), setUrl(''));
  const add = () => {
    if (!url.trim()) return;
    onAdd({ label: label.trim() || url.trim(), url: url.trim() });
    setKind(null);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {LINK_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => pick(p)}
            aria-pressed={kind?.label === p.label}
            className={cx(
              'rounded-full border px-2.5 py-1 text-xs transition-colors',
              kind?.label === p.label ? 'border-accent bg-accent-soft text-ink' : 'border-line text-ink-3 hover:border-line-strong hover:text-ink',
            )}
          >
            + {p.label}
          </button>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {kind && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-col gap-2 overflow-hidden"
            onSubmit={(e) => (e.preventDefault(), add())}
          >
            <div className="grid grid-cols-[7rem_1fr] gap-2 pt-1">
              <TextInput aria-label="Text shown on the resume" value={label} placeholder="Shown as" onChange={(e) => setLabel(e.target.value)} />
              <TextInput aria-label="Address it opens" autoFocus value={url} placeholder={kind.placeholder} onChange={(e) => setUrl(e.target.value)} />
            </div>
            <Button type="submit" small variant="primary" className="self-start" disabled={!url.trim()}>
              Add to header
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
