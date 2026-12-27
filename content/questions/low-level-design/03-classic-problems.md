---
title: Classic problems
summary: The object design questions that come up most, each with its scope, code, trade-offs and the change the interviewer asks for next.
---

## Design a parking lot {basic}

**In one line:** the lot finds the smallest free spot that fits, gives a ticket, and asks a pricing rule for the fee at the exit.

**Ask first:** which vehicle sizes? Can a small vehicle use a large spot? How is the fee calculated?

**Parts:** `Spot` knows its size. `Ticket` connects a vehicle, a spot and an entry time. `ParkingLot` runs the two actions. `Pricing` is passed in.

```ts
const SIZES = ['bike', 'car', 'truck'] as const;
type Size = (typeof SIZES)[number];
type Pricing = (size: Size, minutes: number) => number;

interface Spot { id: string; size: Size }
interface Ticket { id: number; plate: string; size: Size; spot: Spot; enteredAt: number }

class ParkingLot {
  private free: Record<Size, Spot[]> = { bike: [], car: [], truck: [] };
  private open = new Map<number, Ticket>();
  private nextId = 1;

  constructor(spots: Spot[], private price: Pricing, private now: () => number = () => Date.now()) {
    for (const spot of spots) this.free[spot.size].push(spot);
  }

  /** Undefined means full. That is a normal answer, not an error. */
  enter(plate: string, size: Size): Ticket | undefined {
    const fitting = SIZES.slice(SIZES.indexOf(size)); // its own size first, then larger
    const spot = fitting.map((s) => this.free[s]).find((list) => list.length)?.pop();
    if (!spot) return undefined;
    const ticket = { id: this.nextId++, plate, size, spot, enteredAt: this.now() };
    this.open.set(ticket.id, ticket);
    return ticket;
  }

  exit(ticketId: number): number {
    const ticket = this.open.get(ticketId);
    if (!ticket) throw new Error('Unknown or already used ticket');
    this.open.delete(ticketId);
    this.free[ticket.spot.size].push(ticket.spot);
    return this.price(ticket.size, (this.now() - ticket.enteredAt) / 60_000);
  }
}
```

**Why this shape:**
- **A free list for each size** makes entering fast. Searching every spot would be slow in a large lot.
- **No `Vehicle` classes.** A bike and a truck differ only in size here. A class for each would add names and no behaviour.
- **The fee uses the vehicle's size,** so a bike in a truck spot still pays the bike price.

**They will change it:**
- **"Weekend prices."** A new `Pricing` function. It needs the entry time too, so pass it the ticket.
- **"Several gates at once."** In one process this is safe, because there is no `await` inside `enter`. With a server for each gate, claim the spot in the database: `UPDATE spots SET taken = true WHERE id = $1 AND taken = false`.
- **"The payment fails at the exit."** Split `exit` into "calculate the fee" and "leave", and free the spot only after the payment.

## Design an elevator system {advanced}

**In one line:** each elevator keeps moving in one direction while there are stops ahead, and only then turns around. A dispatcher chooses which elevator answers a call.

**Ask first:** how many elevators and floors? What matters more: a short wait or less movement?

**Picture it:** a bus that finishes its route before it turns back. It doesn't turn around for every new passenger.

```ts
type Direction = 'up' | 'down' | 'idle';

class Elevator {
  direction: Direction = 'idle';
  private stops = new Set<number>();

  constructor(readonly id: string, public floor = 0) {}

  addStop(floor: number) { this.stops.add(floor); }

  /** One tick of time: open the door here, or move one floor. */
  step(): 'open' | 'moved' | 'idle' {
    if (this.stops.delete(this.floor)) return 'open';
    if (!this.stops.size) {
      this.direction = 'idle';
      return 'idle';
    }
    const above = [...this.stops].some((f) => f > this.floor);
    const below = [...this.stops].some((f) => f < this.floor);
    const keepGoing = (this.direction === 'up' && above) || (this.direction === 'down' && below);
    if (!keepGoing) this.direction = above ? 'up' : 'down';
    this.floor += this.direction === 'up' ? 1 : -1;
    return 'moved';
  }

  isMovingAwayFrom(floor: number) {
    return (this.direction === 'up' && floor < this.floor) || (this.direction === 'down' && floor > this.floor);
  }
}

type Dispatch = (elevators: Elevator[], floor: number) => Elevator;

/** The nearest one that isn't moving away. If all are moving away, the nearest one. */
const nearest: Dispatch = (elevators, floor) => {
  const cost = (e: Elevator) => Math.abs(e.floor - floor) + (e.isMovingAwayFrom(floor) ? 1000 : 0);
  return [...elevators].sort((a, b) => cost(a) - cost(b))[0];
};

class ElevatorSystem {
  constructor(readonly elevators: Elevator[], private dispatch: Dispatch = nearest) {}

  call(floor: number): Elevator {
    const elevator = this.dispatch(this.elevators, floor);
    elevator.addStop(floor);
    return elevator;
  }

  step() { this.elevators.forEach((e) => e.step()); }
}
```

**Why this shape:** movement and choice are two different problems. `Elevator` knows how to serve its stops. `Dispatch` is a strategy, so a new rule doesn't touch the movement.

**Why not "first come, first served":** the elevator would run between floor 1 and floor 20 for every new call, passing people on the way.

**Say what you left out:** this version stops for any call on its way, even if the person wants the other direction. To fix it, keep separate stops for "up" and "down" calls.

**They will change it:**
- **"One elevator is broken."** Give it an out-of-service state, remove it before `dispatch`, and give its hall calls to the others.
- **"Everyone arrives at 9 in the morning."** A new dispatch rule sends free elevators back to the ground floor.

## Design a vending machine {intermediate}

**In one line:** the machine holds a balance, sells only when it has the item, the money and the change, and gives everything back on cancel.

**Ask first:** coins only? What if it can't give change? One item for each sale?

```ts
type Sale = { ok: true; change: number[] } | { ok: false; reason: 'empty' | 'more money' | 'no change' };

class VendingMachine {
  private balance = 0;

  constructor(
    private stock: Map<string, { price: number; count: number }>,
    private coins: Map<number, number>, // coin value → how many are inside
  ) {}

  insert(coin: number) {
    if (!this.coins.has(coin)) throw new Error('Unknown coin');
    this.coins.set(coin, this.coins.get(coin)! + 1);
    this.balance += coin;
  }

  buy(code: string): Sale {
    const item = this.stock.get(code);
    if (!item?.count) return { ok: false, reason: 'empty' };
    if (this.balance < item.price) return { ok: false, reason: 'more money' };
    const change = this.changeFor(this.balance - item.price);
    if (!change) return { ok: false, reason: 'no change' };
    // Every check passed, so from here nothing can fail half way.
    item.count--;
    this.payOut(change);
    return { ok: true, change };
  }

  cancel(): number[] {
    const back = this.changeFor(this.balance) ?? [];
    this.payOut(back);
    return back;
  }

  private changeFor(amount: number): number[] | undefined {
    const out: number[] = [];
    for (const [value, count] of [...this.coins].sort(([a], [b]) => b - a)) {
      for (let left = count; left > 0 && amount >= value; left--) {
        out.push(value);
        amount -= value;
      }
    }
    return amount === 0 ? out : undefined;
  }

  private payOut(coins: number[]) {
    for (const c of coins) this.coins.set(c, this.coins.get(c)! - 1);
    this.balance = 0;
  }
}
```

**Do you need the State pattern?** Many people start with classes such as `IdleState` and `HasMoneyState`. Here, one number tells you the state: the balance is zero or it isn't. Say when you would switch: "If each state allows different actions, for example a card payment that is waiting, I would use a class for each state."

**Limits to say aloud:**
- **Money is a whole number** in the smallest unit. Decimals such as 0.1 + 0.2 don't add up exactly.
- **Largest coin first can miss an answer** when coins are few. To give 6 from one 5 and three 2s, it takes the 5 and gets stuck. A small dynamic programming search fixes it.
- **On cancel, return the coins the person put in.** They are still inside, so remembering them is the safest version. This code finds an equal amount instead, and it has the same limit.

**They will change it:** "Add card payments." Put a `Payment` interface with `authorise`, `capture` and `release` in front. Authorise first, drop the item, then capture. If the item gets stuck, release the money.

## Design a movie ticket booking system {advanced}

Also asked: Design seat booking so that two people can't get the same seat.

**In one line:** hold the seats for a few minutes, take the payment, then confirm. The hold expires by itself if the person leaves.

**Ask first:** how long is a hold? All seats or nothing? One cinema or many?

```ts
type Hold = { user: string; until: number };

class Show {
  private holds = new Map<string, Hold>();
  private booked = new Map<string, string>(); // seat → user

  constructor(private seats: Set<string>, private holdMs: number, private now: () => number = () => Date.now()) {}

  /** All or nothing: a family of four doesn't want three seats. */
  hold(user: string, wanted: string[]): boolean {
    if (!wanted.length || !wanted.every((s) => this.isFreeFor(user, s))) return false;
    for (const seat of wanted) this.holds.set(seat, { user, until: this.now() + this.holdMs });
    return true;
  }

  /** Called after the payment. False means the hold ran out, so the money must go back. */
  confirm(user: string, wanted: string[]): boolean {
    if (wanted.every((s) => this.booked.get(s) === user)) return true; // the same call again
    if (!wanted.every((s) => this.activeHold(s)?.user === user)) return false;
    for (const seat of wanted) {
      this.holds.delete(seat);
      this.booked.set(seat, user);
    }
    return true;
  }

  private activeHold(seat: string) {
    const hold = this.holds.get(seat);
    return hold && hold.until > this.now() ? hold : undefined;
  }

  private isFreeFor(user: string, seat: string) {
    const hold = this.activeHold(seat);
    return this.seats.has(seat) && !this.booked.has(seat) && (!hold || hold.user === user);
  }
}
```

**Why a hold and not a lock:** a payment can take minutes. You can't keep a database transaction open for that long. A hold is data with an end time, so a closed browser frees the seat without any clean-up job.

**With many servers:** one row for each show and seat, and one update that both checks and claims:

```sql
UPDATE show_seats
SET held_by = $1, held_until = now() + interval '8 minutes'
WHERE show_id = $2 AND seat = ANY($3) AND booked_by IS NULL
  AND (held_until IS NULL OR held_until < now() OR held_by = $1);
-- Fewer rows than seats? Roll back: someone else has one of them.
```

Two people who ask for the same seats in a different order can block each other (a deadlock). Lock the rows in seat order first, or retry the transaction that the database stops.

**They will ask:** "The payment succeeds one second after the hold ends." `confirm` returns false, so refund the money. You can also make the hold a little longer than the payment page allows.

## Design an app to split expenses {intermediate}

Also asked: Design Splitwise.

**In one line:** each expense becomes "who paid" and "who owes how much". Balances come from adding these up, and settling matches the people who owe with the people who are owed.

**Ask first:** which ways to split? One currency? Should it reduce the number of payments?

```ts
type Shares = Record<string, number>;
type Split = (amount: number, people: string[]) => Shares;

/** 100 between 3 people is 34, 33 and 33. The shares must always add up to the amount. */
const equally: Split = (amount, people) => {
  const base = Math.floor(amount / people.length);
  const extra = amount - base * people.length;
  return Object.fromEntries(people.map((p, i) => [p, base + (i < extra ? 1 : 0)]));
};
const exactly = (shares: Shares): Split => (amount) => {
  const total = Object.values(shares).reduce((a, b) => a + b, 0);
  if (total !== amount) throw new Error('Shares must add up to the amount');
  return shares;
};

interface Expense { paidBy: string; amount: number; shares: Shares }

class Group {
  private expenses: Expense[] = [];

  constructor(private people: string[]) {}

  add(paidBy: string, amount: number, split: Split = equally) {
    this.expenses.push({ paidBy, amount, shares: split(amount, this.people) });
  }

  /** Above zero: this person gets money back. */
  balances(): Shares {
    const net: Shares = Object.fromEntries(this.people.map((p) => [p, 0]));
    for (const e of this.expenses) {
      net[e.paidBy] += e.amount;
      for (const [person, share] of Object.entries(e.shares)) net[person] -= share;
    }
    return net;
  }

  settle(): { from: string; to: string; amount: number }[] {
    const net = Object.entries(this.balances());
    const owed = net.filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    const owes = net.filter(([, n]) => n < 0).sort((a, b) => a[1] - b[1]);
    const payments = [];
    while (owed.length && owes.length) {
      const amount = Math.min(owed[0][1], -owes[0][1]);
      payments.push({ from: owes[0][0], to: owed[0][0], amount });
      owed[0][1] -= amount;
      owes[0][1] += amount;
      if (!owed[0][1]) owed.shift();
      if (!owes[0][1]) owes.shift();
    }
    return payments;
  }
}
```

**Why this shape:**
- **Each way to split is one function** (Strategy). Percentages are a third function, and `Group` doesn't change.
- **Balances are computed, not stored.** Editing an old expense can't leave a wrong total behind. If a group gets very large, store the totals and update them in the same transaction.
- **Amounts are whole numbers** in the smallest unit, and the extra units go to the first people. Nothing is lost.

**Be honest about `settle`:** with N people it needs at most N − 1 payments. It doesn't always find the smallest possible number, because that problem is very expensive to solve exactly.

**They will change it:** "Two people add an expense at the same time." Each one adds a new row, so there is no conflict. This is another reason to store expenses and not totals.

## Design tic-tac-toe for any board size {basic}

**In one line:** keep a running score for each row, column and diagonal, so a win is found right after a move, without looking at the whole board.

**Ask first:** always two players? Does a win need a full line? Do we need undo?

```ts
type Player = 'X' | 'O';
type Outcome = 'next' | 'draw' | Player;

class TicTacToe {
  private taken = new Set<string>();
  private scores = new Map<string, number>();
  private turn: Player = 'X';
  private over = false;

  constructor(private size = 3) {}

  play(row: number, col: number): Outcome {
    const inside = [row, col].every((n) => Number.isInteger(n) && n >= 0 && n < this.size);
    if (this.over || !inside || this.taken.has(`${row},${col}`)) throw new Error('Move not allowed');
    this.taken.add(`${row},${col}`);

    const player = this.turn;
    const lines = [`row ${row}`, `col ${col}`];
    if (row === col) lines.push('diagonal');
    if (row + col === this.size - 1) lines.push('other diagonal');
    // X adds one and O takes one away, so a full line of one player reaches the board size.
    const point = player === 'X' ? 1 : -1;
    for (const line of lines) this.scores.set(line, (this.scores.get(line) ?? 0) + point);

    const won = lines.some((line) => Math.abs(this.scores.get(line)!) === this.size);
    const full = this.taken.size === this.size ** 2;
    this.over = won || full;
    this.turn = player === 'X' ? 'O' : 'X';
    return won ? player : full ? 'draw' : 'next';
  }
}
```

**Why scores:** checking every line after each move takes O(n²) time on an n × n board. The scores take O(1), and the code is not longer.

**What was left out on purpose:** `Board`, `Cell` and `Player` classes. None of them would own a rule here. Say it: "I would add a board class when we show it on a screen or save it."

**They will change it:**
- **"Undo the last move."** Keep a list of moves, take the last one, and subtract its point.
- **"Three in a row wins on a 10 × 10 board."** The scores no longer work, because the line isn't full. From the last move, count matching marks in both directions along the four lines.
- **"Add a computer player."** Give both players one interface, `chooseMove(board)`. The game doesn't need to know who is a person.
