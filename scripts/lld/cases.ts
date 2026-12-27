// What each low-level design sample must do, by question id. `m` holds what the sample defines.
/* eslint-disable @typescript-eslint/no-explicit-any */

import assert from 'node:assert/strict';

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

export const cases: Record<string, (m: any) => void | Promise<void>> = {
  'how-do-you-decide-which-class-owns-a-behaviour': ({ Account }) => {
    const a = new Account();
    a.deposit(50);
    assert.throws(() => a.withdraw(60));
    a.withdraw(20);
    assert.equal(a.current, 30);
  },
  'when-should-you-use-a-design-pattern-in-the-round-and-when-not': ({ hourly, flat }) => assert.deepEqual([hourly(20)(61), flat(100)(61)], [40, 100]),
  'what-happens-when-two-requests-come-at-the-same-time': async ({ Seats }) => {
    const unsafe = new Seats();
    assert.deepEqual(await Promise.all([unsafe.bookUnsafe('A1', 'x', tick), unsafe.bookUnsafe('A1', 'y', tick)]), [true, true], 'the wrong version really is wrong');
    const s = new Seats();
    assert.deepEqual(await Promise.all([s.book('A1', 'x', tick), s.book('A1', 'y', tick)]), [true, false]);
    await assert.rejects(s.book('A2', 'x', () => Promise.reject(new Error('card'))));
    assert.equal(s.ownerOf('A2'), undefined);
  },
  'how-should-your-design-handle-errors': ({ messageFor }) => assert.match(messageFor({ ok: false, reason: 'closed' }), /closed/),
  'how-do-you-make-a-design-easy-to-test': ({ before, after }) => assert.deepEqual([before, after], [true, false]),
  'design-a-rate-limiter': ({ TokenBucketLimiter }) => {
    let now = 0;
    const l = new TokenBucketLimiter(2, 1, () => now);
    assert.deepEqual([l.allow('a'), l.allow('a'), l.allow('a'), l.allow('b')], [true, true, false, true]);
    now = 500;
    assert.equal(l.allow('a'), false);
    now = 1000;
    assert.deepEqual([l.allow('a'), l.allow('a')], [true, false]);
  },
  'design-an-lru-cache-with-expiry': ({ LruCache }) => {
    let now = 0;
    const c = new LruCache(2, 100, () => now);
    c.set('a', 1);
    c.set('b', 2);
    c.get('a');
    c.set('c', 3);
    assert.deepEqual([c.get('a'), c.get('b'), c.get('c'), c.size], [1, undefined, 3, 2]);
    now = 100;
    assert.deepEqual([c.get('a'), c.size], [undefined, 1]);
  },
  'design-an-event-bus': async ({ EventBus }) => {
    const [seen, errors]: [unknown[], unknown[]] = [[], []];
    const bus = new EventBus((e: Error) => errors.push(e.message));
    bus.on('paid', () => { throw new Error('bad'); });
    const off = bus.on('paid', (d: number) => seen.push(d));
    await bus.publish('paid', 1);
    off();
    await bus.publish('paid', 2);
    assert.deepEqual([seen, errors], [[1], ['bad', 'bad']]);
  },
  'design-a-logger': ({ Logger, JsonOutput }) => {
    const lines: string[] = [];
    const log = new Logger('info', [new JsonOutput((l: string) => lines.push(l))], {}, () => new Date(0)).child({ request: 7 });
    log.log('debug', 'no');
    log.log('error', 'yes', { code: 1 });
    assert.deepEqual(lines.map((l) => JSON.parse(l)), [{ request: 7, code: 1, level: 'error', at: '1970-01-01T00:00:00.000Z', message: 'yes' }]);
  },
  'design-a-job-queue-with-retries': async ({ JobQueue }) => {
    const waits: number[] = [];
    let [live, most, flaky] = [0, 0, 0];
    const q = new JobQueue(async (job: string) => {
      most = Math.max(most, ++live);
      await tick();
      live--;
      if (job === 'bad' || (job === 'flaky' && ++flaky < 2)) throw new Error(job);
    }, { limit: 2, tries: 3, waitMs: 100, sleep: async (ms: number) => void waits.push(ms) });
    await q.idle();
    ['ok', 'bad', 'flaky', 'ok', 'ok'].forEach((j) => q.add(j));
    await q.idle();
    assert.deepEqual([most, live, flaky, q.dead.map((d: any) => d.job), waits.sort((a, b) => a - b)], [2, 0, 2, ['bad'], [100, 100, 200]]);
  },
  'design-a-notification-service': async ({ NotificationService }) => {
    const sent: string[] = [];
    let smsDown = true;
    const channel = (name: string) => ({ name, send: async (_: string, text: string) => { if (name === 'sms' && smsDown) throw new Error(); sent.push(`${name}:${text}`); } });
    const s = new NotificationService([channel('email'), channel('sms'), channel('push')], async () => ['email', 'sms']);
    const n = { id: '1', userId: 'u', text: 'hi' };
    assert.deepEqual(await s.notify(n), ['sms']);
    smsDown = false;
    assert.deepEqual(await s.notify(n), []);
    assert.deepEqual(sent, ['email:hi', 'sms:hi']);
  },
  'design-a-feature-flag-service': ({ FeatureFlags }) => {
    const users = Array.from({ length: 2000 }, (_, i) => `user-${i}`);
    const on = (percent: number) => users.filter((u) => new FeatureFlags({ x: { on: true, percent } }).isOn('x', u));
    const ten = on(10);
    const twenty = new Set(on(20));
    assert.ok(ten.length > 120 && ten.length < 280 && ten.every((u) => twenty.has(u)));
    const f = new FeatureFlags({ off: { on: false, users: ['a'] }, some: { on: true, users: ['a'] }, all: { on: true } });
    assert.deepEqual([f.isOn('off', 'a'), f.isOn('some', 'a'), f.isOn('some', 'b'), f.isOn('all', 'b'), f.isOn('none', 'a')], [false, true, false, true, false]);
  },
  'design-a-parking-lot': ({ ParkingLot }) => {
    let now = 0;
    const lot = new ParkingLot([{ id: 'b1', size: 'bike' }, { id: 't1', size: 'truck' }], (size: string, min: number) => (size === 'bike' ? min : min * 5), () => now);
    const [one, two] = [lot.enter('A', 'bike'), lot.enter('B', 'bike')];
    assert.deepEqual([one.spot.id, two.spot.id, lot.enter('C', 'bike')], ['b1', 't1', undefined]);
    now = 600_000;
    assert.equal(lot.exit(two.id), 10);
    assert.throws(() => lot.exit(two.id));
    assert.equal(lot.enter('D', 'truck').spot.id, 't1');
  },
  'design-an-elevator-system': ({ Elevator, ElevatorSystem }) => {
    const e = new Elevator('a', 3);
    [5, 1, 4].forEach((f) => e.addStop(f));
    const opened: number[] = [];
    for (let i = 0; i < 20; i++) if (e.step() === 'open') opened.push(e.floor);
    assert.deepEqual([opened, e.direction], [[4, 5, 1], 'idle']);
    const [near, far] = [new Elevator('near', 4), new Elevator('far', 0)];
    near.addStop(9);
    near.step();
    assert.equal(new ElevatorSystem([near, far]).call(3).id, 'far', 'the near one is moving away');
  },
  'design-a-vending-machine': ({ VendingMachine }) => {
    const make = () => new VendingMachine(new Map([['A', { price: 15, count: 1 }]]), new Map([[20, 0], [10, 0], [5, 1]]));
    const m = make();
    m.insert(10);
    assert.equal(m.buy('A').reason, 'more money');
    m.insert(10);
    assert.deepEqual(m.buy('A'), { ok: true, change: [5] });
    m.insert(20);
    assert.equal(m.buy('A').reason, 'empty');
    assert.deepEqual([m.cancel(), m.cancel()], [[20], []]);
    const noChange = new VendingMachine(new Map([['A', { price: 15, count: 1 }]]), new Map([[20, 0]]));
    noChange.insert(20);
    assert.equal(noChange.buy('A').reason, 'no change');
  },
  'design-a-movie-ticket-booking-system': ({ Show }) => {
    let now = 0;
    const s = new Show(new Set(['A1', 'A2']), 100, () => now);
    assert.deepEqual([s.hold('x', ['A1']), s.hold('y', ['A1', 'A2']), s.hold('y', ['A2']), s.hold('y', ['Z9'])], [true, false, true, false]);
    assert.deepEqual([s.confirm('x', ['A1']), s.confirm('x', ['A1'])], [true, true]);
    now = 100;
    assert.deepEqual([s.confirm('y', ['A2']), s.hold('x', ['A2']), s.hold('y', ['A1'])], [false, true, false]);
  },
  'design-an-app-to-split-expenses': ({ Group, exactly }) => {
    const g = new Group(['asha', 'ben', 'chen']);
    g.add('asha', 100);
    g.add('ben', 30, exactly({ chen: 30 }));
    assert.deepEqual(g.balances(), { asha: 66, ben: -3, chen: -63 });
    assert.deepEqual(g.settle(), [{ from: 'chen', to: 'asha', amount: 63 }, { from: 'ben', to: 'asha', amount: 3 }]);
    assert.throws(() => g.add('ben', 30, exactly({ chen: 29 })));
  },
  'design-tic-tac-toe-for-any-board-size': ({ TicTacToe }) => {
    const play = (moves: number[][]) => { const g = new TicTacToe(); return [moves.map(([r, c]) => g.play(r, c)).at(-1), g]; };
    const [won, g] = play([[0, 2], [0, 0], [1, 1], [0, 1], [2, 0]]);
    assert.equal(won, 'X');
    assert.throws(() => g.play(2, 2));
    assert.equal(play([[0, 0], [0, 1], [0, 2], [1, 1], [1, 0], [1, 2], [2, 1], [2, 0], [2, 2]])[0], 'draw');
    assert.throws(() => new TicTacToe().play(0, 3));
  },
  'design-a-login-and-registration-system': async ({ AuthService }) => {
    const users = new Map<string, any>();
    const saved: any[] = [];
    const checked: string[] = [];
    let id = 0;
    const security = { hash: async (p: string) => `h(${p})`, matches: async (p: string, h: string) => (checked.push(h), h === `h(${p})`), newId: () => `id${++id}`, digest: (t: string) => `d(${t})` };
    const store = { byEmail: async (e: string) => users.get(e), insert: async (u: any) => !users.has(u.email) && !!users.set(u.email, u) };
    const auth = new AuthService(store, { save: async (s: any) => void saved.push(s) }, security, 'dummy', () => 0);
    assert.deepEqual(await Promise.all([auth.register(' A@example.com', 'pw'), auth.register('a@example.com', 'pw')]), ['send verification', 'send already registered']);
    assert.deepEqual([await auth.login('a@example.com', 'no'), await auth.login('b@example.com', 'pw')], [undefined, undefined]);
    assert.equal(checked.at(-1), 'dummy');
    const token = await auth.login('A@Example.com', 'pw');
    assert.deepEqual(saved.map((s) => s.tokenHash), [`d(${token})`]);
  },
  'design-a-live-assessment-session': ({ LiveSession }) => {
    let now = 0;
    const updates: any[] = [];
    const s = new LiveSession((_: string, c: any) => updates.push(c), 1000, () => now);
    s.join('a');
    s.join('b');
    s.open('q1', 10);
    assert.equal(s.submit('z', 'q1', 'A').reason, 'not joined');
    s.submit('a', 'q1', 'A');
    s.submit('a', 'q1', 'A');
    s.submit('b', 'q1', 'A');
    s.submit('a', 'q1', 'B');
    assert.deepEqual(updates, [{ A: 1 }, { A: 2 }, { A: 1, B: 1 }]);
    assert.equal(s.stateFor('a').myChoice, 'B');
    now = 11_000;
    assert.equal(s.submit('b', 'q1', 'B').ok, true);
    now = 11_001;
    assert.equal(s.submit('b', 'q1', 'A').reason, 'closed');
    s.open('q2', 10);
    assert.equal(s.submit('b', 'q1', 'A').reason, 'closed');
  },
  'design-roles-and-permissions': ({ AccessPolicy, byRole, byOwner }) => {
    const p = new AccessPolicy([byRole, byOwner]);
    const asha = { id: 'asha', roles: { t1: 'editor' } };
    assert.deepEqual([
      p.can(asha, 'post.edit', { teamId: 't1' }), p.can(asha, 'post.edit', { teamId: 't2' }), p.can(asha, 'post.delete', { teamId: 't1' }),
      p.can(asha, 'post.delete', { teamId: 't1', ownerId: 'asha' }), p.can(asha, 'post.delete', { teamId: 't2', ownerId: 'asha' }),
    ], [true, false, false, true, false]);
  },
  'design-a-shopping-cart-with-discounts': ({ checkout, percentOff, buyTwoGetOne }) => {
    const cart = (quantity: number) => [{ sku: 'pen', price: 100, quantity }];
    const offers = [percentOff(10), percentOff(5, 250), buyTwoGetOne('pen')];
    assert.deepEqual([1, 3].map((n) => checkout(cart(n), offers)).map((r) => [r.total, r.applied.length]), [[90, 1], [200, 1]]);
    assert.equal(checkout(cart(1), [percentOff(80), percentOff(80)]).total, 0);
  },
  'design-a-meeting-room-booking-system': ({ RoomBooking }) => {
    const r = new RoomBooking([{ id: 'large', seats: 10 }, { id: 'small', seats: 4 }]);
    const at = (from: number, to: number) => ({ from, to });
    assert.equal(r.findRoom(3, at(10, 11)).id, 'small');
    const b = r.book('small', 'asha', at(10, 11));
    assert.equal(r.book('small', 'ben', at(10, 12)), undefined);
    assert.ok(r.book('small', 'ben', at(11, 12)), 'back to back is fine');
    assert.equal(r.findRoom(3, at(10, 11)).id, 'large');
    assert.deepEqual([r.cancel(b.id, 'ben'), r.cancel(b.id, 'asha')], [false, true]);
    assert.throws(() => r.book('small', 'asha', at(5, 5)));
  },
};
