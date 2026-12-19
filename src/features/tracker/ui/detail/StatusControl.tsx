import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Select, TextInput } from '../../../../design-system/form/Field';
import { lastRoundName, setStatus } from '../../model/edits';
import { ROUND_KIND } from '../../model/rounds';
import type { Application, Status } from '../../model/types';
import { apply } from '../../store/useTracker';
import { STATUS_OPTIONS } from '../options';

/** Moves an application along. "Rejected after interview" first asks which round it ended at, starting from the latest one logged. */
export function StatusControl({ app }: { app: Application }) {
  const [askRound, setAskRound] = useState(false);
  const [round, setRound] = useState(app.endedAtRound || lastRoundName(app));
  const named = [...new Set(app.rounds.map((r) => r.title || ROUND_KIND[r.kind]))];

  const pick = (v: string) => {
    const status = v as Status;
    if (status === 'rejected-after-interview') return setAskRound(true);
    setAskRound(false);
    apply(setStatus(app.id, status));
  };

  const confirm = () => {
    apply(setStatus(app.id, 'rejected-after-interview', round.trim()));
    setAskRound(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select aria-label="Status" className="w-auto" value={askRound ? 'rejected-after-interview' : app.status} options={STATUS_OPTIONS} onChange={pick} />
      {askRound && (
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            confirm();
          }}
        >
          <TextInput autoFocus aria-label="Round it ended at" value={round} onChange={(e) => setRound(e.target.value)} list={`rounds-${app.id}`} placeholder="Which round? e.g. System design" className="w-60" />
          <datalist id={`rounds-${app.id}`}>
            {named.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <Button variant="primary" type="submit">
            Save
          </Button>
          <Button variant="ghost" onClick={() => setAskRound(false)}>
            Cancel
          </Button>
        </form>
      )}
    </div>
  );
}
