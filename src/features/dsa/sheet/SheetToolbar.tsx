import { Icon } from '../../../design-system/Icon';
import { Segmented } from '../../../design-system/Segmented';
import { FILTERS, type SheetFilter } from './useSheetFilter';

type Props = { query: string; onQuery: (q: string) => void; filter: SheetFilter; onFilter: (f: SheetFilter) => void };

export function SheetToolbar({ query, onQuery, filter, onFilter }: Props) {
  return (
    <div className="sticky top-(--header-h) z-10 -mx-6 flex flex-col gap-3 bg-bg/85 px-6 py-3 backdrop-blur-xl sm:flex-row sm:items-center">
      <label className="flex flex-1 items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 focus-within:border-line-strong">
        <Icon name="search" size={15} className="text-ink-4" />
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search problems or patterns"
          aria-label="Search problems or patterns"
          className="w-full bg-transparent text-sm outline-none placeholder:text-ink-4"
        />
      </label>
      <Segmented id="sheet-filter" label="Filter" value={filter} options={FILTERS} onChange={onFilter} />
    </div>
  );
}
