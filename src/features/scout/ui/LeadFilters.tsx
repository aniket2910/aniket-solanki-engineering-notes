import { Button } from '../../../design-system/Button';
import { Select } from '../../../design-system/form/Select';
import { Tabs } from '../../../design-system/Tabs';
import { money } from '../../tracker/ui/options';
import type { Assessed } from '../model/assess';
import { skillKey } from '../model/skills';
import { bucketOf, cityOf, emptyLeadFilter, tally, TYPE_HEADING, type Bucket, type GroupBy, type LeadFilter, type SortBy } from '../model/view';

type Props = { rows: Assessed[]; filter: LeadFilter; currency: string; onChange: (patch: Partial<LeadFilter>) => void };

const BUCKETS: { value: Bucket; label: string }[] = [
  { value: 'match', label: 'My preferences' },
  { value: 'skills', label: 'Other matches' },
  { value: 'saved', label: 'On my board' },
  { value: 'closed', label: 'Closed' },
  { value: 'hidden', label: 'Hidden' },
];
const SORTS: { value: SortBy; label: string }[] = [
  { value: 'newest', label: 'Newest posting first' },
  { value: 'pay', label: 'Highest pay first' },
  { value: 'rating', label: 'Best rated first' },
  { value: 'best', label: 'Best match first' },
];
const GROUPS: { value: GroupBy; label: string }[] = [
  { value: 'age', label: 'Group by posting date' },
  { value: 'type', label: 'Group by company type' },
  { value: 'location', label: 'Group by location' },
  { value: 'fit', label: 'Group by fit' },
];
const POSTED = [7, 14, 30, 60].map((d) => ({ value: String(d), label: `Posted in the last ${d} days` }));
const RATINGS = [4.5, 4, 3.8, 3.5].map((r) => ({ value: String(r), label: `Rated ${r} or more` }));
const payOptions = (currency: string) => (currency === 'INR' ? [1_800_000, 2_500_000, 3_000_000, 4_000_000, 5_000_000] : [60_000, 100_000, 150_000, 200_000]).map((n) => ({ value: String(n), label: `Pays ${money(n, currency)} or more` }));

const all = (label: string) => ({ value: 'all', label });
const counted = (pairs: [string, number][], name = (v: string) => v) => pairs.map(([value, n]) => ({ value, label: `${name(value)} (${n})` }));

/** The four lists as tabs, then dropdowns that narrow the open one. */
export function LeadFilters({ rows, filter: f, currency, onChange }: Props) {
  const here = rows.filter((a) => bucketOf(a) === f.bucket);
  const skillNames = new Map(here.flatMap((a) => a.lead.stack.map((s) => [skillKey(s), s] as const)));
  const none = emptyLeadFilter();
  const narrowed = (['type', 'location', 'skill', 'culture', 'minPay', 'minRating', 'change', 'posted'] as const).some((k) => f[k] !== none[k]);
  const clear = () => onChange({ ...none, bucket: f.bucket, groupBy: f.groupBy, sortBy: f.sortBy });
  const changes = [all('All jobs'), { value: 'new', label: `New in the last run (${here.filter((a) => a.isNew).length})` }, { value: 'pay', label: `Pay changed (${here.filter((a) => a.lead.payWas).length})` }];
  const tabs = BUCKETS.map((b) => ({ ...b, count: rows.filter((a) => bucketOf(a) === b.value).length }));

  return (
    <div className="flex flex-col gap-4">
      <Tabs id="scout" label="Job lists" value={f.bucket} tabs={tabs} onChange={(bucket) => onChange({ ...none, bucket, groupBy: f.groupBy, sortBy: f.sortBy })} />
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Posting date" compact className="w-auto" value={f.posted} options={[all('Any posting date'), ...POSTED]} onChange={(posted) => onChange({ posted })} />
        <Select aria-label="What changed" compact className="w-auto" value={f.change} options={changes} onChange={(change) => onChange({ change })} />
        <Select aria-label="Company type" compact className="w-auto" value={f.type} options={[all('Any company type'), ...counted(tally(here, (a) => [a.lead.companyType ?? 'unknown']), (v) => TYPE_HEADING[v])]} onChange={(type) => onChange({ type })} />
        <Select aria-label="Location" compact className="w-auto" value={f.location} options={[all('Any location'), ...counted(tally(here, (a) => [cityOf(a)]))]} onChange={(location) => onChange({ location })} />
        <Select aria-label="Skill" compact className="w-auto" value={f.skill} options={[all('Any skill'), ...counted(tally(here, (a) => a.lead.stack.map(skillKey)), (v) => skillNames.get(v) ?? v)]} onChange={(skill) => onChange({ skill })} />
        <Select aria-label="Pay" compact className="w-auto" value={f.minPay} options={[all('Any pay'), ...payOptions(currency)]} onChange={(minPay) => onChange({ minPay })} />
        <Select aria-label="Rating" compact className="w-auto" value={f.minRating} options={[all('Any rating'), ...RATINGS]} onChange={(minRating) => onChange({ minRating })} />
        <Select aria-label="Culture" compact className="w-auto" value={f.culture} options={[all('Any culture'), ...counted(tally(here, (a) => a.lead.cultureMet))]} onChange={(culture) => onChange({ culture })} />
        {narrowed && (
          <Button variant="ghost" small onClick={clear}>
            Clear
          </Button>
        )}
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Select aria-label="Group by" compact className="w-auto" value={f.groupBy} options={GROUPS} onChange={(v) => onChange({ groupBy: v as GroupBy })} />
          <Select aria-label="Sort by" compact className="w-auto" value={f.sortBy} options={SORTS} onChange={(v) => onChange({ sortBy: v as SortBy })} />
        </div>
      </div>
    </div>
  );
}
