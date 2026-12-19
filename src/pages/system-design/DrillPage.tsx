import { useMemo, useState } from 'react';
import { PageIntro } from '@/features/system-design/ui/PageIntro';
import { DrillDeck } from '@/features/system-design/drill/DrillDeck';
import { drillSources } from '@/features/system-design/drill/sources';
import { Select } from '@/design-system/form/Select';
import { cx } from '@/shared/lib/cx';
import './pages.css';

type Filter = 'all' | 'Fundamentals' | string;

export function DrillPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [skipKnown, setSkipKnown] = useState(true);
  const cards = useMemo(() => {
    const picked = drillSources.filter((s) => filter === 'all' || s.kind === filter || s.id === filter);
    return picked.flatMap((s) => s.cards);
  }, [filter]);
  const kinds = [...new Set(drillSources.map((s) => s.kind))];

  return (
    <div className="page page--narrow">
      <PageIntro eyebrow="Drill" title="Answer out loud." lead="Interview questions from every topic and case study, one at a time. Mark the ones you nailed; the rest come back." />
      <div className="drill-filters" role="group" aria-label="Question source">
        {['all', ...kinds].map((k) => (
          <button key={k} type="button" className={cx('chip', filter === k && 'is-on')} onClick={() => setFilter(k)}>
            {k === 'all' ? 'Everything' : k}
          </button>
        ))}
        <Select
          aria-label="Pick one source"
          compact
          className="w-64"
          placeholder="One topic or case study…"
          value={kinds.includes(filter as never) || filter === 'all' ? '' : filter}
          options={drillSources.map((s) => ({ value: s.id, label: `${s.label} (${s.cards.length})` }))}
          onChange={(v) => setFilter(v || 'all')}
        />
      </div>
      <label className="drill-options check">
        <input type="checkbox" checked={skipKnown} onChange={(e) => setSkipKnown(e.target.checked)} /> Skip questions I've marked as known
      </label>
      <DrillDeck key={`${filter}-${skipKnown}`} cards={cards} skipKnown={skipKnown} showSource />
    </div>
  );
}
