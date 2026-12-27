// The demo's career journal: two made-up jobs, a few wins with numbers, stories told in the demo's
// rounds, and two resume versions the demo applications point at. Every company is fictional.

import { appYear } from './years.ts';
import { addDaysIso, newId } from './empty.ts';
import { blankAccomplishment, blankResume, blankRole, storyFrom } from './journal.ts';
import type { Accomplishment, RoundKind, TrackerData } from './types.ts';

const win = (year: number, roleId: string, title: string, f: Partial<Accomplishment>): Accomplishment => ({ ...blankAccomplishment(year, roleId), title, ...f });

/** Adds the journal to a demo document. Rounds are found by company and kind. */
export function withDemoJournal(d: TrackerData, today: string): TrackerData {
  const year = Number(today.slice(0, 4));
  const now = { ...blankRole(), company: 'Tessera Retail', title: 'Software Engineer II', start: `${year - 2}-04`, location: 'Bengaluru, hybrid', summary: 'Checkout and catalogue web app, team of six. Owned the frontend build and performance.' };
  const first = { ...blankRole(), company: 'Moss Logistics', title: 'Software Engineer', start: `${year - 5}-07`, end: `${year - 2}-03`, location: 'Pune', summary: 'Full-stack on the shipment tracking dashboard.' };

  const month = Number(today.slice(5, 7));
  /** Months of this year that have already passed. */
  const ago = (n: number) => Math.max(1, month - n);

  const wins = [
    win(year, now.id, 'Cut checkout load time by two thirds', { month: ago(2), qualities: ['ownership', 'accountability'], strongest: true, situation: 'Checkout took over 4 seconds to load on mid-range phones and conversion was dropping.', action: 'Split the bundle by route, moved price rules to the server and lazy-loaded the address form.', result: 'Checkout got faster on every device we measured.', metric: 'p95 load 4.1s → 1.3s', skills: ['React', 'TypeScript', 'Performance'] }),
    win(year, now.id, 'Led the move to a typed API client', { month: ago(5), qualities: ['ownership', 'leadership', 'communication'], situation: 'Three hand-written API layers drifted from the backend.', action: 'Generated a typed client from the OpenAPI spec and migrated 40 screens in six weeks.', result: 'Contract bugs stopped reaching production.', metric: '0 contract bugs in two quarters', skills: ['TypeScript', 'Node.js'] }),
    win(year, now.id, 'Mentored two new joiners', { month: ago(8), qualities: ['mentorship', 'communication'], action: 'Paired weekly and wrote the onboarding guide.', result: 'Both shipped their first feature in week two.', skills: ['Mentoring'] }),
    win(year - 1, now.id, 'Built the design-system button and form kit', { month: 9, qualities: ['ownership', 'leadership'], strongest: true, action: 'Built 14 accessible components with tests and docs.', result: 'Adopted by four teams.', metric: '4 teams, 14 components', skills: ['React', 'Accessibility'], bullet: 'Built an accessible React component kit (14 components) adopted by four product teams.' }),
    win(year - 1, now.id, 'Fixed the flaky end-to-end suite', { month: 4, qualities: ['ownership', 'accountability'], action: 'Found shared test state and rewrote the fixtures.', result: 'The suite became trustworthy again.', metric: 'flaky runs 18% → 1%', skills: ['Testing', 'Playwright'] }),
    win(year - 3, first.id, 'Real-time shipment map', { month: 6, qualities: ['ownership'], action: 'Replaced polling with a WebSocket feed and clustered markers.', result: 'Ops could watch every truck live.', metric: 'API calls down 90%', skills: ['React', 'Node.js', 'WebSockets'] }),
  ];

  const roundOf = (company: string, kind: RoundKind) => d.applications.find((a) => a.company === company)?.rounds.find((r) => r.kind === kind)?.id;
  const told = (...ids: (string | undefined)[]) => ids.filter((x): x is string => !!x);
  const stories = [
    { ...storyFrom(wins[0]), prompts: ['your proudest work', 'a hard technical problem'], task: 'Get checkout under 2 seconds before the sale season.', roundIds: told(roundOf('Lumen Pay', 'frontend')) },
    { ...storyFrom(wins[1]), prompts: ['leading without authority', 'a disagreement'], task: 'Convince two teams to stop hand-writing API calls.', roundIds: told(roundOf('Lumen Pay', 'hiring-manager'), roundOf('Northwind Labs', 'screen')) },
    { ...storyFrom(), id: newId(), title: 'The release I broke', prompts: ['a failure', 'a mistake you made'], situation: 'A config change I shipped hid the pay button for 20 minutes.', task: 'Fix it and make sure it could not happen again.', action: 'Rolled back, wrote the postmortem, added a smoke test on the release path.', result: 'No repeat in a year.', roundIds: [] },
  ];

  const resumes = [
    { ...blankResume(d.targets.find((t) => t.year === year)?.id), name: 'frontend-v3', createdOn: addDaysIso(today, -50), link: '~/Documents/resume/frontend-v3.pdf', notes: 'Led with the checkout numbers.' },
    { ...blankResume(d.targets.find((t) => t.year === year)?.id), name: 'frontend-v2', createdOn: addDaysIso(today, -90), link: '~/Documents/resume/frontend-v2.pdf', notes: 'Generic, no numbers.' },
  ];
  const sent = d.applications.filter((a) => a.status !== 'wishlist');
  const applications = d.applications.map((a) => (a.status === 'wishlist' ? a : { ...a, resume: appYear(a) < year ? 'fullstack-v1' : sent.indexOf(a) % 3 === 2 ? 'frontend-v2' : 'frontend-v3' }));

  return { ...d, applications, roles: [now, first], accomplishments: wins, stories, resumes };
}
