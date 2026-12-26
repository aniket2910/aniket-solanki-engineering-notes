import { Button } from '../../../design-system/Button';
import { Check } from '../../../design-system/form/Check';
import { Range } from '../../../design-system/form/Range';
import { Segmented } from '../../../design-system/Segmented';
import { LIMITS, PRESETS, type NumberKey } from '../model/style';
import type { PageStyle } from '../model/types';

type Props = { look: PageStyle; onChange: (style: PageStyle) => void };
type Slider = [NumberKey, string, (v: number) => string];

const pt = (v: number) => `${v} pt`;
const inch = (v: number) => `${(v / 72).toFixed(2)} in`;
const GROUPS: { title: string; sliders: Slider[] }[] = [
  { title: 'Text', sliders: [['size', 'Font size', pt], ['nameSize', 'Name size', pt]] },
  { title: 'Spacing', sliders: [['lineHeight', 'Between lines', (v) => v.toFixed(2)], ['sectionGap', 'Between sections', pt], ['bulletGap', 'Between bullets', pt]] },
  { title: 'Margins', sliders: [['marginX', 'Left and right', inch], ['marginTop', 'Top', inch], ['marginBottom', 'Bottom', inch]] },
];
const SWITCHES: [keyof PageStyle & ('datesRight' | 'justify' | 'headingRule' | 'blueLinks' | 'upperName'), string][] = [
  ['datesRight', 'Dates at the right edge'],
  ['justify', 'Text flush on both sides'],
  ['headingRule', 'Line under headings'],
  ['blueLinks', 'Blue links'],
  ['upperName', 'Name in capitals'],
];

/** How the page looks: a ready-made start, then font, spacing, margins and small choices. */
export function LayoutPanel({ look: s, onChange }: Props) {
  const set = (patch: Partial<PageStyle>) => onChange({ ...s, ...patch });
  return (
    <div className="flex flex-col gap-5 rounded-m border border-line bg-surface p-4 shadow-s">
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-ink">Start from</h3>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Button key={p.id} small onClick={() => onChange({ ...p.style })}>
              {p.name}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Segmented id="r-font" label="Font" value={s.font} options={[{ value: 'serif', label: 'Times' }, { value: 'sans', label: 'Helvetica' }]} onChange={(font) => set({ font })} />
        <Segmented id="r-align" label="Header position" value={s.align} options={[{ value: 'center', label: 'Centre' }, { value: 'left', label: 'Left' }]} onChange={(align) => set({ align })} />
        <Segmented id="r-paper" label="Paper" value={s.paper} options={[{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'US Letter' }]} onChange={(paper) => set({ paper })} />
      </div>
      {GROUPS.map((g) => (
        <div key={g.title} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-ink">{g.title}</h3>
          {g.sliders.map(([k, label, show]) => (
            <Range key={k} label={label} value={s[k]} {...LIMITS[k]} show={show(Math.round(s[k] * 100) / 100)} onChange={(v) => set({ [k]: v })} />
          ))}
        </div>
      ))}
      <div className="flex flex-col gap-2">
        {SWITCHES.map(([k, label]) => (
          <Check key={k} label={label} checked={s[k]} onChange={(v) => set({ [k]: v })} />
        ))}
      </div>
    </div>
  );
}
