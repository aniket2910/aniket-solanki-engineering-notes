import { useState } from 'react';
import { motion } from 'motion/react';
import { Button } from '../../../../design-system/Button';
import { Field, TextInput } from '../../../../design-system/form/Field';
import { Icon, type IconName } from '../../../../design-system/Icon';
import { ease } from '../../../../design-system/motion';
import { buildDemo } from '../../model/demo';
import { currentYear } from '../../model/empty';
import { onboard } from '../../model/edits';
import { apply } from '../../store/useTracker';
import { setView } from '../../store/useTrackView';

const HALVES: { icon: IconName; title: string; blurb: string }[] = [
  { icon: 'target', title: 'Targets', blurb: 'What you want this year: the role, the pay floor, locations, culture and your bare minimum.' },
  { icon: 'briefcase', title: 'Applications', blurb: 'Every company you apply to, where it stands, and whether it is a strong fit or borderline against your target.' },
  { icon: 'lock', title: 'Yours alone', blurb: 'Stays on your machine: in data/tracker.json, which is git-ignored, or in this browser on a static build.' },
];

/** First run: what the tracker is, and the first target to aim at. Skippable. */
export function Onboarding() {
  const [title, setTitle] = useState('');

  const demo = () => {
    apply((d) => ({ ...buildDemo(), rev: d.rev }));
    setView({ year: currentYear() });
  };

  const start = (withTarget: boolean) => {
    apply(onboard(withTarget ? title : ''));
    setView({ year: currentYear() });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease } }} className="flex flex-col gap-10">
      <ul className="grid gap-4 sm:grid-cols-3">
        {HALVES.map((h) => (
          <li key={h.title} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-6 shadow-s">
            <span className="grid size-10 place-items-center rounded-m bg-accent-soft text-accent">
              <Icon name={h.icon} size={20} />
            </span>
            <h3 className="font-semibold text-ink">{h.title}</h3>
            <p className="text-sm text-ink-3">{h.blurb}</p>
          </li>
        ))}
      </ul>
      <form
        className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6 shadow-s sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          start(true);
        }}
      >
        <div>
          <h2 className="text-xl font-semibold text-ink">Start with this year's target</h2>
          <p className="text-sm text-ink-3">You can add the pay, locations and must-haves next, and more targets any time.</p>
        </div>
        <Field label="Role you are aiming for">
          <TextInput autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="SDE-2 Frontend" />
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" type="submit" disabled={!title.trim()}>
            Create target
          </Button>
          <Button variant="ghost" onClick={() => start(false)}>
            Skip for now
          </Button>
          <Button variant="ghost" className="sm:ml-auto" onClick={demo}>
            Look around with demo data
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
