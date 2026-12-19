import assert from 'node:assert/strict';
import { contextFor } from '../../src/features/tracker/model/assistantContext.ts';
import { asPlan } from '../../src/features/tracker/model/assistantParse.ts';
import { stepsFor } from '../../src/features/tracker/model/assistantSteps.ts';
import { lastRoundName, setStatus } from '../../src/features/tracker/model/edits.ts';
import { blankApplication, blankRound, blankTarget, currentYear, emptyTracker } from '../../src/features/tracker/model/empty.ts';
import { offersOf, offerTotal, payVerdict, setOffer, type Offer } from '../../src/features/tracker/model/offer.ts';
import { parseTracker } from '../../src/features/tracker/model/validate.ts';
import { readInput } from '../../src/features/tracker/model/weeklyRead.ts';
import { test } from './harness.ts';

const target = { ...blankTarget(), title: 'SDE-2', salaryMin: 3_500_000, salaryIdeal: 4_500_000 };
const data = () => {
  const rounds = [{ ...blankRound(), kind: 'dsa' as const, on: '2026-11-01' }, { ...blankRound(), kind: 'system-design' as const, title: 'Design a feed', on: '2026-11-10' }];
  return { ...emptyTracker(), targets: [target], applications: [{ ...blankApplication(target.id), company: 'Lumen Pay', role: 'FE II', status: 'interviewing' as const, rounds }] };
};
const offer = (patch: Partial<Offer> = {}): Offer => ({ currency: 'INR', base: 3_600_000, bonus: 360_000, stock: 400_000, joining: 200_000, decision: 'pending', notes: '', ...patch });

test('an offer totals base, bonus and stock a year; the joining bonus stays apart', () => {
  assert.equal(offerTotal(offer()), 4_360_000);
  assert.equal(offerTotal(offer({ base: undefined })), undefined);
});

test('the offer is read against the target: above the ideal, at the floor, or under it', () => {
  assert.equal(payVerdict(offer({ base: 5_000_000 }), target)?.tone, 'good');
  assert.match(payVerdict(offer(), target)!.text, /Meets your floor, ₹1\.4L short of your ideal/);
  assert.match(payVerdict(offer({ base: 3_000_000, bonus: 0, stock: 0 }), target)!.text, /₹5L under your floor/);
  assert.equal(payVerdict(offer({ currency: 'USD' }), target), undefined, 'different currencies are not compared');
});

test('saving an offer moves the application to Offer and says what changed on the timeline', () => {
  const base = data();
  const id = base.applications[0].id;
  let d = setOffer(id, offer())(base);
  let a = d.applications[0];
  assert.equal(a.status, 'offer');
  assert.deepEqual(a.events.map((e) => e.text), ['Interviewing → Offer', 'Offer: ₹36L base, ₹43.6L a year in all']);
  d = setOffer(id, offer({ decision: 'accepted' }))(d);
  a = d.applications[0];
  assert.equal(a.events.at(-1)!.text, 'Offer accepted (₹36L base, ₹43.6L a year in all)');
  assert.equal(parseTracker(JSON.parse(JSON.stringify(d)))!.applications[0].offer!.decision, 'accepted');
  assert.equal(offersOf(d.applications)[0].total, 4_360_000);
  assert.match(readInput(d.applications), /Offers \(figures left out\): Lumen Pay accepted/);
  assert.ok(!readInput(d.applications).includes('36'), 'no pay figures in the weekly read input');
});

test('rejected after interview names the latest logged round when none is said', () => {
  const d = data();
  const a = d.applications[0];
  assert.equal(lastRoundName(a), 'Design a feed');
  assert.equal(lastRoundName(a, '2026-11-05'), 'DSA', 'a round still to come is not where it ended');
  assert.equal(setStatus(a.id, 'rejected-after-interview')(d).applications[0].endedAtRound, 'Design a feed');
  assert.equal(setStatus(a.id, 'rejected-after-interview', 'Hiring manager')(d).applications[0].endedAtRound, 'Hiring manager');
  assert.equal(setStatus(a.id, 'withdrawn')(d).applications[0].endedAtRound, '');
});

test('the assistant can log an offer by talking; figures not said are kept', () => {
  const base = data();
  const d = setOffer(base.applications[0].id, offer({ deadline: '2026-12-10' }))(base);
  const ctx = contextFor(d, currentYear());
  const plan = asPlan({ inScope: true, reply: 'ok', actions: [{ type: 'set_offer', match: '#1', offerBase: 3_900_000, offerDecision: 'negotiating', offerStock: -5 }] })!;
  const [step] = stepsFor(plan, d, ctx.refs);
  assert.equal(step.label, 'Offer from Lumen Pay (FE II): ₹39L base, ₹46.6L a year in all, negotiating');
  const o = step.edit!(d).applications[0].offer!;
  assert.deepEqual([o.base, o.stock, o.joining, o.deadline, o.decision], [3_900_000, 400_000, 200_000, '2026-12-10', 'negotiating']);
});
