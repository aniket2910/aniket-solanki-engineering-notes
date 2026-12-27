import { useState } from 'react';
import { Button } from '../../design-system/Button';
import { Field, TextInput } from '../../design-system/form/Field';
import { Icon } from '../../design-system/Icon';
import { cardPng } from '../../features/me/export/cardPng';
import { allSkills, cardData, defaultCard, FINISHES, type CardPrefs } from '../../features/me/model/card';
import { ProfileCard3D } from '../../features/me/ui/card/ProfileCard3D';
import { FinishPicker } from '../../features/me/ui/card/FinishPicker';
import { saveProfile } from '../../features/tracker/model/journal';
import { apply, getTracker, useTracker } from '../../features/tracker/store/useTracker';
import { useRestored } from '../../features/tracker/store/undo';
import { cx } from '../../shared/lib/cx';
import { download } from '../../shared/lib/download';
import { useAutosave } from '../../shared/lib/useAutosave';

const MAX_STACK = 6;

/** Me → Card: your professional card in 3D. Pick a finish, a headline and your stack; download it as an image. */
export default function CardView() {
  const { data, restores } = useTracker();
  const stored = () => data.profile.card ?? defaultCard();
  const [card, setCard] = useState<CardPrefs>(stored);
  useRestored(restores, () => setCard(stored()));
  const [flipped, setFlipped] = useState(false);
  const [note, setNote] = useState('');
  useAutosave(card, (c) => apply(saveProfile({ ...getTracker().data.profile, card: c })), restores);
  const d = cardData(data.profile, data.roles, card);
  const skills = allSkills(data.profile);
  const toggle = (s: string) => {
    const cur = card.stack.length ? card.stack : d.stack;
    setCard({ ...card, stack: cur.includes(s) ? cur.filter((x) => x !== s) : cur.length < MAX_STACK ? [...cur, s] : cur });
  };
  const png = async () => {
    download(await cardPng(d, card.finish), `${data.profile.name.trim().replace(/\s+/g, '_') || 'Profile'}_Card.png`);
    setNote('Downloaded');
    window.setTimeout(() => setNote(''), 1800);
  };

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="relative flex flex-col items-center gap-6 overflow-hidden rounded-[28px] bg-[radial-gradient(80%_70%_at_50%_35%,var(--color-fill),transparent)] px-6 py-14 sm:py-20">
        <ProfileCard3D d={d} finish={card.finish} flipped={flipped} className="max-w-[34rem]" />
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button onClick={() => setFlipped(!flipped)}>
            <Icon name="reset" size={14} />
            {flipped ? 'Show the front' : 'Turn it over'}
          </Button>
          <Button variant="primary" onClick={png}>
            <Icon name="download" size={14} />
            Download image
          </Button>
          {note && <span className="text-xs text-ink-3">{note}</span>}
        </div>
        <p className="text-xs text-ink-4">Move your pointer across the card. The image is the front, at twice this size.</p>
      </section>
      <aside className="flex flex-col gap-6 rounded-lg border border-line bg-surface p-5 shadow-s">
        <Field label="Finish">
          <FinishPicker value={card.finish} onChange={(finish) => setCard({ ...card, finish })} />
        </Field>
        <p className="-mt-4 text-xs text-ink-4">{FINISHES.find((f) => f.id === card.finish)?.blurb}</p>
        <Field label="Headline" hint="Empty uses your latest role.">
          <TextInput value={card.headline} placeholder={d.headline} onChange={(e) => setCard({ ...card, headline: e.target.value })} />
        </Field>
        <Field label={`Stack on the front · ${d.stack.length} of ${MAX_STACK}`} hint="Tap to add or remove; they show in the order you tap.">
          <div className="flex max-h-64 flex-wrap gap-1.5 overflow-y-auto">
            {skills.map((s) => {
              const on = d.stack.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(s)}
                  className={cx('rounded-full border px-2.5 py-1 text-xs transition-colors', on ? 'border-accent bg-accent-soft text-ink' : 'border-line text-ink-3 hover:border-line-strong hover:text-ink')}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </Field>
        <p className="text-xs text-ink-4">Name, email, links and location come from your profile. The card is saved with it, on this machine only.</p>
      </aside>
    </div>
  );
}
