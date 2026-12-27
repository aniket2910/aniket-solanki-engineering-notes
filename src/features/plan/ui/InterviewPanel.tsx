import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../design-system/Button';
import { DateInput, Field, Select, TextInput } from '../../../design-system/form/Field';
import { IconButton } from '../../../design-system/IconButton';
import { newId } from '../../tracker/model/empty';
import { ROUND_KIND } from '../../tracker/model/rounds';
import type { RoundKind } from '../../tracker/model/roundTypes';
import type { Application } from '../../tracker/model/types';
import { appOf, FOCUS_DAYS, type Upcoming } from '../model/focus';
import { addInterview, removeInterview } from '../model/state';
import { changePlan } from '../store';
import { dayName } from './dayName';

type Props = { ahead: Upcoming[]; applications: Application[]; today: string };

/** Interviews coming up. Within a week of one, each day's plan is built around it. */
export function InterviewPanel({ ahead, applications, today }: Props) {
  const [adding, setAdding] = useState(false);
  const [company, setCompany] = useState('');
  const [kind, setKind] = useState<RoundKind>('dsa');
  const [on, setOn] = useState('');

  const add = () => {
    changePlan(addInterview({ id: newId(), company: company.trim(), kind, on }));
    setAdding(false);
    setCompany('');
    setOn('');
  };

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink-3">Interviews ahead</h2>
        {!adding && <Button small onClick={() => setAdding(true)}>Add an interview</Button>}
      </div>
      {!ahead.length && !adding && <p className="text-sm text-ink-3">None yet. Add one, or give a round a date in Track. In the last {FOCUS_DAYS} days before it, your plan changes to match that round.</p>}
      <ul className="flex flex-col gap-3">
        {ahead.map((i) => {
          const app = appOf(i, applications);
          return (
            <li key={i.id} className="flex items-start justify-between gap-2 text-sm">
              <span>
                <span className="font-medium text-ink">{i.company}</span> <span className="text-ink-3">· {ROUND_KIND[i.kind]}</span>
                <span className="block text-xs text-ink-4">{i.on === today ? 'Today' : dayName(i.on)}</span>
                {app && !app.prep && <Link to={`/track/app/${app.id}`} className="text-xs">Find the questions they ask →</Link>}
                {!app && <Link to="/track" className="text-xs">Add it in Track to find the questions they ask →</Link>}
              </span>
              {!i.fromTrack && <IconButton icon="trash" label={`Remove ${i.company}`} onClick={() => changePlan(removeInterview(i.id))} />}
            </li>
          );
        })}
      </ul>
      {adding && (
        <form className="flex flex-col gap-3" onSubmit={(e) => (e.preventDefault(), add())}>
          <Field label="Company">
            <TextInput required autoFocus list="plan-companies" value={company} onChange={(e) => setCompany(e.target.value)} />
          </Field>
          <datalist id="plan-companies">{[...new Set(applications.map((a) => a.company))].map((c) => <option key={c} value={c} />)}</datalist>
          <Field label="Round">
            <Select aria-label="Round" value={kind} options={Object.entries(ROUND_KIND).map(([value, label]) => ({ value, label }))} onChange={(v) => setKind(v as RoundKind)} />
          </Field>
          <Field label="Date">
            <DateInput min={today} value={on} onChange={(v) => setOn(v ?? '')} />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" small variant="primary" disabled={!company.trim() || !on}>Add</Button>
            <Button small variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </form>
      )}
    </section>
  );
}
