import type { DemoKit } from './demo.ts';
import type { Target } from './types.ts';

const STACK = ['React', 'TypeScript', 'Node.js'];
const ok = { 'Product company': true };
const noBond = { 'Bond period': false };

/** The demo's applications, one at each interesting stage. Companies are made up. */
export function demoApplications({ at, q, round, facts, app }: DemoKit, now: Target, before: Target) {
  const y0 = before.year;
  return [
    app(now, 'Northwind Labs', 'Senior Frontend Engineer', { status: 'interviewing', source: 'referral', appliedOn: at(-24), nextAction: 'Revise rate limiting and caching', nextActionOn: at(2), facts: facts({ salaryMin: 3_800_000, salaryMax: 4_600_000, location: 'Bengaluru', workMode: 'hybrid', size: 'scaleup', stack: STACK, mustHaves: ok, dealBreakers: noBond }) }, [
      round('screen', -20, 'passed', [], { interviewer: 'Recruiter' }),
      round('dsa', -12, 'passed', [q('Top K frequent elements', 'dsa', 'strong'), q('LRU cache', 'dsa', 'ok')], { feedback: 'Clean code, talk through trade-offs earlier.' }),
      round('system-design', 3, 'pending', [], { time: '15:00', title: 'Design a news feed' }),
    ]),
    app(now, 'Lumen Pay', 'Frontend Engineer II', { status: 'offer', source: 'linkedin', appliedOn: at(-48), facts: facts({ salaryMax: 4_200_000, location: 'Pune', workMode: 'remote', size: 'enterprise', stack: ['React', 'TypeScript'], mustHaves: ok, dealBreakers: noBond }), offer: { currency: 'INR', base: 3_600_000, bonus: 360_000, stock: 400_000, joining: 200_000, receivedOn: at(-2), deadline: at(5), decision: 'negotiating', notes: 'Asked for a higher base.' }, nextAction: 'Reply to the offer', nextActionOn: at(5) }, [
      round('screen', -44, 'passed'),
      round('frontend', -36, 'passed', [q('Build an autocomplete with debouncing', 'react', 'strong'), q('Explain the event loop', 'javascript', 'strong')]),
      round('dsa', -30, 'passed', [q('Merge intervals', 'dsa', 'ok')]),
      round('hiring-manager', -22, 'passed', [q('A conflict with a teammate', 'behavioural', 'strong')]),
    ]),
    app(now, 'Quill & Co', 'SDE-2, Web Platform', { status: 'rejected-after-interview', endedAtRound: 'System design', source: 'career-page', appliedOn: at(-60), facts: facts({ salaryMax: 3_600_000, location: 'Bengaluru', workMode: 'onsite', stack: ['React'], mustHaves: ok }) }, [
      round('dsa', -50, 'passed', [q('Number of islands', 'dsa', 'strong')]),
      round('system-design', -41, 'failed', [q('Design a rate limiter', 'system-design', 'weak'), q('Consistent hashing for a cache cluster', 'system-design', 'weak')], {
        feedback: 'Strong coding, but the design stayed shallow on scaling and failure modes.',
        reflection: 'Practise capacity estimates and say the trade-offs out loud.',
      }),
    ]),
    app(now, 'Atlas Cloud', 'Frontend Engineer', { status: 'rejected-after-interview', endedAtRound: 'DSA', source: 'linkedin', appliedOn: at(-70), facts: facts({ workMode: 'remote', stack: ['Vue', 'TypeScript'] }) }, [
      round('dsa', -62, 'failed', [q('Trapping rain water', 'dsa', 'weak'), q('Promise.all polyfill', 'javascript', 'weak')]),
    ]),
    app(now, 'Orbit Health', 'UI Engineer', { status: 'screening', source: 'recruiter', appliedOn: at(-6), nextAction: 'Send availability', nextActionOn: at(1), facts: facts({ location: 'Pune', workMode: 'hybrid' }) }, [
      round('screen', 1, 'pending', [], { time: '11:30', interviewer: 'Talent partner' }),
    ]),
    app(now, 'Cedar Systems', 'Software Engineer II', { status: 'applied', source: 'job-board', appliedOn: at(-38), facts: facts({ salaryMax: 3_400_000, location: 'Hyderabad', workMode: 'onsite', stack: ['Angular'] }) }),
    app(now, 'Brightpath', 'Frontend Developer', { status: 'rejected-no-interview', source: 'career-page', appliedOn: at(-55) }),
    app(now, 'Harbor Analytics', 'Frontend Engineer', { status: 'ghosted', source: 'linkedin', appliedOn: at(-80) }),
    app(now, 'Kite Commerce', 'SDE-2', { status: 'withdrawn', source: 'recruiter', appliedOn: at(-28), facts: facts({ salaryMax: 4_000_000, dealBreakers: { 'Bond period': true } }), notes: 'Two-year bond. Withdrew.' }),
    app(now, 'Pixel Forge', 'Design Engineer', { status: 'wishlist', source: 'other', appliedOn: undefined, jdUrl: 'https://example.com/careers' }),
    app(before, 'Meadow Software', 'SDE-1', { status: 'offer', source: 'referral', appliedOn: `${y0}-03-04`, facts: facts({ salaryMax: 2_100_000, location: 'Bengaluru', workMode: 'hybrid', stack: ['React', 'Node.js'] }), offer: { currency: 'INR', base: 1_900_000, bonus: 150_000, receivedOn: `${y0}-03-20`, decision: 'accepted', notes: '' } }, [
      round('dsa', -1, 'passed', [q('Valid parentheses', 'dsa', 'strong')], { on: `${y0}-03-12` }),
    ]),
    app(before, 'Vertex Retail', 'Full-stack Engineer', { status: 'rejected-no-interview', source: 'job-board', appliedOn: `${y0}-02-10` }),
    app(before, 'Sprocket', 'SDE-1', { status: 'rejected-after-interview', endedAtRound: 'Hiring manager', source: 'linkedin', appliedOn: `${y0}-01-20` }, [
      round('hiring-manager', -1, 'failed', [q('Why are you leaving?', 'behavioural', 'weak')], { on: `${y0}-02-02` }),
    ]),
  ];
}
