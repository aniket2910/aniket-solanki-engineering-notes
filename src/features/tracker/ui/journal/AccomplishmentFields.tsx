import { MultiChips, YesNo } from '../../../../design-system/form/Chips';
import { Field, NumberInput, Select, TextArea, TextInput } from '../../../../design-system/form/Field';
import { TagInput } from '../../../../design-system/form/TagInput';
import { FormSection } from '../../../../design-system/Drawer';
import { QUALITIES, QUALITY, suggest } from '../../../journey/model/qualities';
import { checkBullet, LANES, WIN_KIND } from '../../model/lanes';
import type { Accomplishment, Lane, Role, WinKind } from '../../model/types';
import { bulletOf } from '../../model/resume';
import { PolishBullet } from '../ai/PolishBullet';

const KINDS = Object.entries(WIN_KIND).map(([value, label]) => ({ value, label }));
const LANE_OPTIONS = (Object.keys(LANES) as Lane[]).map((value) => ({ value, label: LANES[value] }));

const MONTH_OPTIONS = [{ value: '', label: 'Not sure' }, ...Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: new Date(2000, i).toLocaleDateString('en-GB', { month: 'long' }) }))];
const QUALITY_OPTIONS = QUALITIES.map((value) => ({ value, label: QUALITY[value].label }));

type Props = { value: Accomplishment; roles: Role[]; onChange: (patch: Partial<Accomplishment>) => void };

/** What you did, written as situation, action and result, plus the line it becomes on a resume. */
export function AccomplishmentFields({ value: a, roles, onChange }: Props) {
  const roleOptions = [{ value: '', label: 'No role' }, ...roles.map((r) => ({ value: r.id, label: `${r.title} · ${r.company}` }))];
  return (
    <>
      <FormSection title="What">
        <Field label="Title">
          <TextInput autoFocus value={a.title} onChange={(e) => onChange({ title: e.target.value })} placeholder="Cut checkout load time by two thirds" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kind">
            <Select value={a.kind} options={KINDS} onChange={(k) => onChange({ kind: k as WinKind })} />
          </Field>
          <Field label="Year">
            <NumberInput value={a.year} onChange={(v) => onChange({ year: v ?? a.year })} min={1990} max={2100} />
          </Field>
          <Field label="Month">
            <Select value={a.month ? String(a.month) : ''} options={MONTH_OPTIONS} onChange={(m) => onChange({ month: Number(m) || undefined })} />
          </Field>
          <Field label="Role">
            <Select value={a.roleId ?? ''} options={roleOptions} onChange={(v) => onChange({ roleId: v || undefined })} />
          </Field>
        </div>
        <Field label="What it shows about you" hint={a.qualities ? 'Counts as proof for your medals.' : 'Counts as proof for your medals. These are guesses from your words. Change them if they are wrong.'}>
          <MultiChips label="What it shows about you" options={QUALITY_OPTIONS} value={a.qualities ?? suggest(a)} onChange={(qualities) => onChange({ qualities })} />
        </Field>
        <YesNo label="One of your strongest?" value={a.strongest} onChange={(v) => onChange({ strongest: v ?? false })} />
      </FormSection>
      <FormSection title="The story">
        <Field label="Situation" hint="What was wrong, or what was needed.">
          <TextArea className="min-h-20" value={a.situation} onChange={(e) => onChange({ situation: e.target.value })} />
        </Field>
        <Field label="What you did">
          <TextArea className="min-h-20" value={a.action} onChange={(e) => onChange({ action: e.target.value })} />
        </Field>
        <Field label="Result">
          <TextArea className="min-h-20" value={a.result} onChange={(e) => onChange({ result: e.target.value })} />
        </Field>
        <Field label="The number" hint="Write it now, while you still remember it.">
          <TextInput value={a.metric} onChange={(e) => onChange({ metric: e.target.value })} placeholder="p95 load 4.1s → 1.3s" />
        </Field>
        <Field label="Skills" hint="Matched against a target's stack when you build a resume.">
          <TagInput label="Skills" value={a.skills} onChange={(skills) => onChange({ skills })} placeholder="React, performance…" />
        </Field>
      </FormSection>
      <FormSection title="On a resume">
        <Field label="Bullet" hint={a.bullet.trim() ? undefined : `Empty, so the builder writes: ${bulletOf(a)}`}>
          <TextArea className="min-h-16" value={a.bullet} onChange={(e) => onChange({ bullet: e.target.value })} />
        </Field>
        {checkBullet(a.bullet).map((p) => (
          <p key={p} className="text-xs text-viz-2">
            {p}
          </p>
        ))}
        <Field label="Suits these roles" hint="Which kinds of resume it belongs on.">
          <MultiChips label="Suits these roles" options={LANE_OPTIONS} value={a.lanes} onChange={(lanes) => onChange({ lanes })} />
        </Field>
        <PolishBullet acc={a} onBullet={(bullet) => onChange({ bullet })} />
      </FormSection>
    </>
  );
}
