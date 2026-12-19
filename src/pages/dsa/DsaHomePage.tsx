import { Link } from 'react-router-dom';
import { Page, PageHeader } from '../../design-system/Page';
import { ModeSwitch } from '../../features/dsa/blocks/ModeSwitch';
import { dsaPath, notes, sheet } from '../../features/dsa/data';
import { SheetSectionView } from '../../features/dsa/sheet/SheetSectionView';
import { SheetToolbar } from '../../features/dsa/sheet/SheetToolbar';
import { useSheetFilter } from '../../features/dsa/sheet/useSheetFilter';
import { StatsPanel } from '../../features/dsa/stats/StatsPanel';

const total = sheet.reduce((a, s) => a + s.items.length, 0);

export default function DsaHomePage() {
  const f = useSheetFilter();
  const empty = f.sections.every((s) => !s.items.length) && !f.showConcepts;
  return (
    <Page>
      <PageHeader
        eyebrow="Read · DSA"
        title="The DSA sheet"
        lead={`${total} problems in the sheet's order, ${Object.keys(notes).length} with full revision notes. Start with the Foundation concepts: every answer ends with a complexity question.`}
      />
      <div className="-mt-6 flex flex-wrap items-center gap-3">
        <ModeSwitch />
        <Link to={dsaPath.cheatsheet} className="rounded-full px-4 py-2 text-sm font-medium no-underline hover:bg-fill">
          Night-before cheat sheet →
        </Link>
      </div>
      <StatsPanel />
      <div className="flex flex-col gap-12">
        <SheetToolbar query={f.query} onQuery={f.setQuery} filter={f.filter} onFilter={f.setFilter} />
        {f.sections.map(({ section, items }) => (
          <SheetSectionView key={section.num} section={section} items={items} showConcepts={f.showConcepts} />
        ))}
        {empty && <p className="text-center text-sm text-ink-3">Nothing matches. Try another filter.</p>}
      </div>
    </Page>
  );
}
