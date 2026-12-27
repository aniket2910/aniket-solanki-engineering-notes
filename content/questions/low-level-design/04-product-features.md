---
title: Product features
summary: Everyday features designed from the tables up to the code. Login and registration, a live assessment session, permissions, cart discounts and room booking.
---

## Design a login and registration system {advanced}

Also asked: Design the database for users, login and sessions.

**In one line:** store a slow hash of the password and never the password, give the browser a random session token, store only a hash of that token, and never tell a stranger which emails have accounts.

**Ask first:** only email and password, or Google login too? Must the email be verified? Should a user see and end their sessions on other devices?

```sql
CREATE TABLE users (
  id            uuid PRIMARY KEY,
  email         text NOT NULL,
  verified_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email ON users (lower(email));

-- One user, many ways to log in. Google login is a new row, not a new column.
CREATE TABLE credentials (
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider text NOT NULL,             -- 'password', 'google'
  subject  text NOT NULL,             -- the email, or the provider's own user id
  secret   text,                      -- password hash; empty for other providers
  PRIMARY KEY (provider, subject)
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device     text,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_by_user ON sessions (user_id);
```

```ts
interface User { id: string; email: string; passwordHash: string }
interface Users {
  byEmail(email: string): Promise<User | undefined>;
  /** False when the email exists. The unique index decides, not a check before the insert. */
  insert(user: User): Promise<boolean>;
}
interface Sessions { save(s: { tokenHash: string; userId: string; expiresAt: number }): Promise<void> }
interface Security {
  hash(password: string): Promise<string>;
  matches(password: string, hash: string): Promise<boolean>;
  newId(): string;
  digest(token: string): string;
}

const SESSION_MS = 14 * 24 * 60 * 60 * 1000;
const clean = (email: string) => email.trim().toLowerCase();

class AuthService {
  constructor(
    private users: Users,
    private sessions: Sessions,
    private security: Security,
    /** The hash of a random password, used when the email is unknown. */
    private dummyHash: string,
    private now: () => number = () => Date.now(),
  ) {}

  /** The page shows the same message in both cases. Only the email that is sent differs. */
  async register(email: string, password: string): Promise<'send verification' | 'send already registered'> {
    const passwordHash = await this.security.hash(password);
    const created = await this.users.insert({ id: this.security.newId(), email: clean(email), passwordHash });
    return created ? 'send verification' : 'send already registered';
  }

  /** The token, or undefined. The caller doesn't learn if the email or the password was wrong. */
  async login(email: string, password: string): Promise<string | undefined> {
    const user = await this.users.byEmail(clean(email));
    // Check a hash even for an unknown email, so both cases take about the same time.
    const matches = await this.security.matches(password, user?.passwordHash ?? this.dummyHash);
    if (!user || !matches) return undefined;
    const token = this.security.newId();
    await this.sessions.save({ tokenHash: this.security.digest(token), userId: user.id, expiresAt: this.now() + SESSION_MS });
    return token;
  }
}
```

**Trade-offs to say aloud:**
- **Password hash:** use argon2id or bcrypt. They are slow on purpose, so a stolen table is expensive to guess. SHA-256 is far too fast for passwords.
- **Token hash:** SHA-256 is fine here, because the token is long and random. Nobody can guess it, so slowness adds nothing.
- **Session or JWT:** a session in the database can be ended at once, and it costs one read for each request. A JWT (a signed token that carries the user's data) needs no read, but it stays valid until it expires. For a normal web app, start with sessions.
- **Cookie:** `HttpOnly` so scripts can't read it, `Secure`, and `SameSite=Lax` to reduce cross-site requests.

**What breaks:**
- **Two sign-ups with one email at the same time.** Both could pass a "does it exist?" check. The unique index lets only one through.
- **Password guessing.** Limit tries for each account and for each IP address. Don't lock an account forever, because then anyone can lock out another user.
- **Password reset.** Send a random token that works once and ends after a short time. Store only its hash, and end all other sessions after the change.

**At a larger scale:** hashing is heavy work for the processor, so login servers become slow first. Logins are few compared with session checks. Keep sessions in Redis for speed, and accept that ending a session must also delete the copy there.

## Design a live assessment session {advanced}

Also asked: Design a live quiz where the teacher sees the results as students answer.

**In one line:** a session is a small state machine on the server. Each student has one answer for each question, the counts are updated as answers arrive, and the teacher's screen gets the counts, not every answer.

**Ask first:** can a student change an answer? Who moves to the next question? What happens when the connection drops? How many students and sessions at once?

**Tables:** `sessions` (test, teacher, state, current question), `participants` (session, student), `answers` with a **unique key on (session, question, student)**. That key makes a repeated request harmless.

```ts
type Submit = { ok: true } | { ok: false; reason: 'closed' | 'not joined' };
type Counts = Record<string, number>;

class LiveSession {
  private students = new Set<string>();
  private question?: { id: string; endsAt: number };
  private answers = new Map<string, Map<string, string>>(); // question → student → choice
  private counts = new Map<string, Counts>();

  constructor(
    private onChange: (questionId: string, counts: Counts) => void,
    private graceMs = 1500,
    private now: () => number = () => Date.now(),
  ) {}

  join(student: string) { this.students.add(student); }

  open(questionId: string, seconds: number) {
    this.question = { id: questionId, endsAt: this.now() + seconds * 1000 };
  }

  submit(student: string, questionId: string, choice: string): Submit {
    if (!this.students.has(student)) return { ok: false, reason: 'not joined' };
    const open = this.question;
    // The server's clock decides. The grace time covers a slow network.
    if (open?.id !== questionId || this.now() > open.endsAt + this.graceMs) return { ok: false, reason: 'closed' };

    const byStudent = this.answers.get(questionId) ?? new Map<string, string>();
    const before = byStudent.get(student);
    if (before === choice) return { ok: true }; // the phone sent it twice
    byStudent.set(student, choice);
    this.answers.set(questionId, byStudent);

    const counts = { ...this.counts.get(questionId) };
    if (before !== undefined) counts[before]--;
    counts[choice] = (counts[choice] ?? 0) + 1;
    this.counts.set(questionId, counts);
    this.onChange(questionId, counts);
    return { ok: true };
  }

  /** What a phone needs after it reconnects: the full picture, not the messages it missed. */
  stateFor(student: string) {
    const q = this.question;
    return q && { questionId: q.id, endsAt: q.endsAt, myChoice: this.answers.get(q.id)?.get(student) };
  }
}
```

**Trade-offs to say aloud:**
- **WebSocket or polling:** students send little, and the teacher needs updates at once. Use a WebSocket for the teacher's screen. Students can send answers with a normal HTTP request, which is easy to retry.
- **Counts or raw answers:** sending counts keeps each message small. The list of who answered what loads only when the teacher opens it.
- **The students' screens don't get the counts** before the question closes. Otherwise they copy the most popular answer.

**What breaks:**
- **The phone goes offline.** It keeps the answer and sends it again. The unique key makes this safe, and `stateFor` brings the screen up to date.
- **Everyone answers in the same second.** Group the teacher's updates, for example two each second. Nobody can read faster than that.
- **A server restarts.** Save the answer in the database before saying "ok". The counts can be calculated again from the answers.

**At the scale of a school district:** 30 students are easy. 10,000 classes together are 300,000 open connections if students use WebSockets too. Any server can accept an answer: it saves the row and publishes "this session changed" through Redis publish and subscribe. The server that holds the teacher's connection sends the new counts. Split the data by session id, because one session never needs another.

## Design roles and permissions {intermediate}

Also asked: Design role-based access control.

**In one line:** code asks "may this user do this action on this thing?", never "is this user an admin?". Roles only group permissions, and the default answer is no.

**Ask first:** can a user have different roles in different teams? Are there rules about owning a thing? Can customers create their own roles?

```ts
type Action = 'post.read' | 'post.edit' | 'post.delete' | 'member.invite';
interface Actor { id: string; roles: Record<string, string> } // team → role
interface Resource { teamId: string; ownerId?: string }
type Rule = (actor: Actor, action: Action, resource: Resource) => boolean;

const PERMISSIONS: Record<string, Action[]> = {
  viewer: ['post.read'],
  editor: ['post.read', 'post.edit'],
  admin: ['post.read', 'post.edit', 'post.delete', 'member.invite'],
};

const byRole: Rule = (actor, action, resource) => PERMISSIONS[actor.roles[resource.teamId]]?.includes(action) ?? false;
/** Members can delete what they wrote, whatever their role is. */
const byOwner: Rule = (actor, action, resource) =>
  action === 'post.delete' && resource.ownerId === actor.id && resource.teamId in actor.roles;

class AccessPolicy {
  constructor(private rules: Rule[]) {}
  can(actor: Actor, action: Action, resource: Resource) {
    return this.rules.some((rule) => rule(actor, action, resource));
  }
}
```

**Why ask for an action and not a role:** when a new "moderator" role arrives, you add one line to the table. With `if (user.role === 'admin')` in 40 places, you change 40 places and miss one.

**Role-based (RBAC) or attribute-based (ABAC):** RBAC answers with roles only, and it is easy to show and to audit. ABAC also uses facts about the thing, such as its owner or status. Most products need roles plus a few such rules, which is what this list of rules does.

**What breaks:**
- **A check only in the user interface.** Hiding a button protects nothing. Check on the server for every request.
- **Lists.** Don't load 1,000 rows and filter them in code. Put the team condition into the SQL query.
- **An old role in a token.** If the role is inside a JWT, removing someone takes effect only when the token expires. Keep tokens short, or read the role on each request.

**They will change it:** "Customers want their own roles." `PERMISSIONS` moves to tables (`roles`, `role_permissions`), but the calls to `can` stay the same.

## Design a shopping cart with discounts {intermediate}

**In one line:** each discount is a small rule that looks at the cart and returns an amount. The cart adds the rules up in a fixed order and never goes below zero.

**Ask first:** can discounts be combined? Which comes first? Are they for one item or for the whole cart?

```ts
interface Line { sku: string; price: number; quantity: number }
interface Discount {
  name: string;
  /** Can be used together with other discounts. */
  stacks: boolean;
  amount(lines: Line[], subtotal: number): number;
}

const percentOff = (percent: number, minimum = 0): Discount => ({
  name: `${percent}% off`,
  stacks: true,
  amount: (_, subtotal) => (subtotal >= minimum ? Math.floor((subtotal * percent) / 100) : 0),
});
const buyTwoGetOne = (sku: string): Discount => ({
  name: `Buy 2 get 1: ${sku}`,
  stacks: false,
  amount: (lines) => lines.filter((l) => l.sku === sku).reduce((sum, l) => sum + Math.floor(l.quantity / 3) * l.price, 0),
});

function checkout(lines: Line[], discounts: Discount[]) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const offers = discounts.map((d) => ({ name: d.name, stacks: d.stacks, amount: d.amount(lines, subtotal) })).filter((o) => o.amount > 0);
  // All that can be combined, or the best single one that can't: whichever saves more.
  const combined = offers.filter((o) => o.stacks);
  const single = offers.filter((o) => !o.stacks).sort((a, b) => b.amount - a.amount).slice(0, 1);
  const saved = (list: typeof offers) => list.reduce((sum, o) => sum + o.amount, 0);
  const applied = saved(single) > saved(combined) ? single : combined;
  return { subtotal, applied, total: Math.max(0, subtotal - saved(applied)) };
}
```

**Why this shape:**
- **A new offer is a new object** (Strategy), and `checkout` stays the same.
- **`checkout` is a pure function.** The same cart gives the same total, so it is easy to test and to explain to a customer.
- **The result keeps the names** of the discounts, so the receipt can show why the price is what it is.

**What breaks:**
- **The price changes while the item is in the cart.** Calculate again at checkout, and tell the person if the total changed. Never trust a total that comes from the browser.
- **A coupon that works once.** Two orders can use it together. Claim it in the same transaction as the order, with a unique key on (coupon, user).
- **After the order is placed,** save the final prices and discounts in the order. A later price change must not rewrite history.

**They will change it:** "Marketing wants to add offers without a release." Store the type and its settings in a table, such as `{ type: 'percent', percent: 10, minimum: 5000 }`, and build the rule from it. Don't invent your own language for rules until the simple types are not enough.

## Design a meeting room booking system {intermediate}

**In one line:** a booking is a room and a time range. Two ranges overlap when each one starts before the other ends, and the database must refuse an overlap.

**Ask first:** can a booking repeat every week? Do people search by size and equipment? Which time zones?

```ts
interface Room { id: string; seats: number }
interface Range { from: number; to: number }
interface Booking extends Range { id: number; roomId: string; by: string }

/** 10–11 and 11–12 don't overlap: the end is not part of the range. */
const overlaps = (a: Range, b: Range) => a.from < b.to && b.from < a.to;

class RoomBooking {
  private bookings: Booking[] = [];
  private nextId = 1;

  constructor(private rooms: Room[]) {}

  /** The smallest room that is large enough, so large rooms stay free for large groups. */
  findRoom(people: number, range: Range): Room | undefined {
    return this.rooms
      .filter((r) => r.seats >= people && this.isFree(r.id, range))
      .sort((a, b) => a.seats - b.seats)[0];
  }

  book(roomId: string, by: string, range: Range): Booking | undefined {
    if (range.from >= range.to) throw new Error('The end must be after the start');
    if (!this.isFree(roomId, range)) return undefined;
    const booking = { ...range, id: this.nextId++, roomId, by };
    this.bookings.push(booking);
    return booking;
  }

  /** Only the person who booked can cancel. */
  cancel(id: number, by: string): boolean {
    const index = this.bookings.findIndex((b) => b.id === id && b.by === by);
    if (index >= 0) this.bookings.splice(index, 1);
    return index >= 0;
  }

  private isFree(roomId: string, range: Range) {
    return !this.bookings.some((b) => b.roomId === roomId && overlaps(b, range));
  }
}
```

**Two people, one room, two servers:** a check in code is not enough, and a normal unique key can't compare ranges. PostgreSQL has a constraint for exactly this:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE bookings ADD CONSTRAINT no_overlap
  EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at) WITH &&);
```

The second insert fails, and the code turns that error into "someone booked it first".

**Repeating meetings, the usual follow-up:**
- **Store one row for each date** (up to a limit, such as a year). Overlap checks stay simple, and one date can be moved. The cost is more rows.
- **Store only the rule** ("every Monday at 10"). It is small, but every check must first work out the dates.
- For room booking, choose rows, because finding a clash matters more than saving space. Keep a series id, so that "cancel all" still works.

**Time zones:** store the moment in UTC (the world's standard time) to compare bookings. For a repeating meeting, also store the time zone. "10:00 in Berlin" must stay 10:00 when the clocks change, and its UTC time moves.
