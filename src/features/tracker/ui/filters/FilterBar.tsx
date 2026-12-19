import { Button } from '../../../../design-system/Button';
import { Select, TextInput } from '../../../../design-system/form/Field';
import { emptyFilter } from '../../model/empty';
import { FIT_LABEL } from '../../model/fit';
import { isFiltered, monthLabel, monthsIn } from '../../model/filter';
import type { Application, Fit, Target, TrackerFilter } from '../../model/types';
import { setFilter, setView } from '../../store/useTrackView';
import { SOURCE_OPTIONS } from '../options';
import { Presets } from './Presets';

type Props = { filter: TrackerFilter; apps: Application[]; targets: Target[] };

const SMALL = 'w-auto';

/** Target, fit, month and source, plus a search box and saved presets. */
export function FilterBar({ filter, apps, targets }: Props) {
  const all = (label: string) => ({ value: 'all', label });
  const targetOptions = [all('All targets'), ...targets.map((t) => ({ value: t.id, label: t.title })), { value: 'none', label: 'No target' }];
  const fitOptions = [all('Any fit'), ...(Object.keys(FIT_LABEL) as Fit[]).map((f) => ({ value: f, label: FIT_LABEL[f] })), { value: 'unknown', label: 'No verdict' }];
  const monthOptions = [all('Any month'), ...monthsIn(apps).map((m) => ({ value: m, label: monthLabel(m) }))];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <TextInput
        type="search"
        aria-label="Search applications"
        value={filter.query}
        onChange={(e) => setFilter({ query: e.target.value })}
        placeholder="Search company or role"
        compact className="w-48"
      />
      <Select aria-label="Target" compact className={SMALL} value={filter.targetId} options={targetOptions} onChange={(targetId) => setFilter({ targetId })} />
      <Select aria-label="Fit" compact className={SMALL} value={filter.fit} options={fitOptions} onChange={(fit) => setFilter({ fit })} />
      <Select aria-label="Month applied" compact className={SMALL} value={filter.month} options={monthOptions} onChange={(month) => setFilter({ month })} />
      <Select aria-label="Source" compact className={SMALL} value={filter.source} options={[all('Any source'), ...SOURCE_OPTIONS]} onChange={(source) => setFilter({ source })} />
      {isFiltered(filter) && (
        <Button variant="ghost" small onClick={() => setView({ filter: emptyFilter() })}>
          Clear
        </Button>
      )}
      <Presets filter={filter} />
    </div>
  );
}
