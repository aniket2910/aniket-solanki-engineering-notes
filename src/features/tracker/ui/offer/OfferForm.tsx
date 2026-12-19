import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Field, NumberInput, Select, TextArea, TextInput } from '../../../../design-system/form/Field';
import { DECISION, offerTotal, type Decision, type Offer } from '../../model/offer';
import { CURRENCIES, money } from '../options';

const DECISIONS = (Object.keys(DECISION) as Decision[]).map((d) => ({ value: d, label: DECISION[d] }));

/** The offer's figures, yearly, plus the dates and where the decision stands. */
export function OfferForm({ offer, onSave, onCancel }: { offer: Offer; onSave: (o: Offer) => void; onCancel: () => void }) {
  const [o, setO] = useState(offer);
  const set = (patch: Partial<Offer>) => setO((x) => ({ ...x, ...patch }));
  const total = offerTotal(o);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...o, notes: o.notes.trim() });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Base a year">
          <NumberInput autoFocus value={o.base} onChange={(base) => set({ base })} placeholder="3600000" />
        </Field>
        <Field label="Currency">
          <Select value={o.currency} options={CURRENCIES} onChange={(currency) => set({ currency })} />
        </Field>
        <Field label="Bonus a year">
          <NumberInput value={o.bonus} onChange={(bonus) => set({ bonus })} />
        </Field>
        <Field label="Stock a year">
          <NumberInput value={o.stock} onChange={(stock) => set({ stock })} />
        </Field>
        <Field label="Joining bonus" hint="Paid once">
          <NumberInput value={o.joining} onChange={(joining) => set({ joining })} />
        </Field>
        <Field label="Decision">
          <Select value={o.decision} options={DECISIONS} onChange={(d) => set({ decision: d as Decision })} />
        </Field>
        <Field label="Received">
          <TextInput type="date" value={o.receivedOn ?? ''} onChange={(e) => set({ receivedOn: e.target.value || undefined })} />
        </Field>
        <Field label="Reply by">
          <TextInput type="date" value={o.deadline ?? ''} onChange={(e) => set({ deadline: e.target.value || undefined })} />
        </Field>
        <Field label="Joining on" className="col-span-2">
          <TextInput type="date" value={o.joinOn ?? ''} onChange={(e) => set({ joinOn: e.target.value || undefined })} />
        </Field>
      </div>
      <Field label="Notes">
        <TextArea value={o.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Notice period buyout, relocation, what you asked for" className="min-h-16" />
      </Field>
      <p className="text-sm text-ink-3">{total ? `${money(total, o.currency)} a year in all` : 'Add the base to see the yearly total.'}</p>
      <div className="flex gap-2">
        <Button variant="primary" type="submit">
          Save offer
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
