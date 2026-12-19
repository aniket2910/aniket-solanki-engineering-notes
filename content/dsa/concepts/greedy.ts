import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "greedy",
  title: "Greedy: local choices you can prove",
  why: "Greedy code is short; the interview is about the proof. The twelve Greedy problems use four recurring moves, and each one comes with a one-sentence argument you can say out loud.",
  minutes: 9,
  sections: [
    {
      heading: "What makes an algorithm greedy",
      body: `A greedy algorithm builds the answer one step at a time and, at each step, takes the choice that looks best **right now**, never revisiting it. It works only when the problem has two properties:

- **Greedy-choice property:** some optimal answer starts with the greedy choice.
- **Optimal substructure:** after making that choice, what's left is a smaller instance of the same problem.

If either fails, greedy gives a wrong answer that looks plausible. That's why the interviewer always asks **"why is that optimal?"** — and why a correct greedy without a reason scores lower than a DP with one.`,
    },
    {
      heading: "The exchange argument",
      body: `The standard proof. Take any optimal answer that **differs** from the greedy one. Show that swapping one of its choices for the greedy choice keeps it valid and doesn't make it worse. Repeat until it matches the greedy answer — so the greedy answer is optimal too.

Said in one sentence for each problem:

| Problem | Greedy choice | Why swapping toward it never hurts |
| :--- | :--- | :--- |
| Two City Scheduling | send the n smallest (a − b) to A | if p went to A and q to B with a_p − b_p > a_q − b_q, swapping them lowers the cost |
| Assign Cookies | smallest cookie that fits the least greedy child | a bigger cookie on that child can be swapped for the smallest fit; nobody loses |
| Non-overlapping Intervals | keep the interval that ends first | it ends no later than the optimal set's first interval, so it can replace it |
| Lemonade Change | give $10 + $5 before $5 × 3 | a $5 is useful for more customers than a $10 |

If you can't find the swap, suspect that greedy is wrong and reach for DP.`,
    },
    {
      heading: "Move 1 — Sort, then sweep",
      body: `Many greedy problems become a single pass once the input is sorted by the right key. **The key is the whole decision:**

- **Sort by start, extend the last** — Merge Intervals. After sorting, an interval can only overlap the last merged one.
- **Sort by end, keep the earliest finisher** — Non-overlapping Intervals (activity selection). Sorting by start or by length fails: [1, 100] starts first and blocks everything.
- **Already sorted, three phases** — Insert Interval: copy the ones before, absorb the overlapping block, copy the rest. O(n), no re-sort.
- **Sort by a derived value** — Two City Scheduling sorts by aCost − bCost, the relative saving, not either price on its own.
- **Sort both sides, two pointers** — Assign Cookies.

The overlap test to remember: two intervals overlap when \`a.start ≤ b.end && b.start ≤ a.end\`. Check whether touching endpoints count (they do in Merge Intervals, they don't in Non-overlapping Intervals).`,
    },
    {
      heading: "Move 2 — One pass with running state",
      body: `Some greedies never sort; they scan once and keep a small summary of the past.

- **Best Time to Buy and Sell Stock II:** add every positive day-to-day difference. Any trade's profit telescopes into daily differences, so taking all rises is the maximum.
- **Gas Station:** if total gas ≥ total cost a start exists; whenever the running tank goes negative at i, no station from the current start to i can work, so jump the start to i + 1.
- **Partition Labels:** keep \`end\` = the furthest last-occurrence of any letter in the current part; cut when the index reaches it.
- **Lemonade Change:** keep counts of $5 and $10 bills; spend the less flexible bill first.

Each of these has a lemma that justifies discarding the past (the skip lemma in Gas Station, the telescoping sum in Stock II). Say the lemma, not just the code.`,
    },
    {
      heading: "Move 3 — Counting and events",
      body: `- **Task Scheduler:** the most frequent task (frequency f) builds a frame of (f − 1) blocks of n + 1 slots, plus one last row for every task tied at f. Others fill the idles: answer = max(T, (f − 1)(n + 1) + countMax).
- **Car Pooling:** turn each trip into +p at pickup and −p at drop-off; a running sum over positions (difference array, or sorted events for large coordinates) is the load.

The sweep-line idea — convert intervals into start/end events and scan in order — also solves Meeting Rooms II and range-addition problems.`,
    },
    {
      heading: "Move 4 — Two passes for two-sided constraints",
      body: `When each element has a rule about its left neighbour **and** its right neighbour, solve the two sides separately and combine.

- **Candy:** left-to-right gives each child the minimum for the left rule; right-to-left the minimum for the right rule; each child takes the max. The max satisfies both and is still minimal.

The same shape appears in Trapping Rain Water (max-left and max-right) and Product of Array Except Self (prefix and suffix products).`,
    },
    {
      heading: "When greedy fails",
      body: `Greedy is wrong whenever an early choice can block a better combination later. Know the classic counterexamples:

- **Coin change with coins [1, 3, 4], amount 6:** greedy takes 4 + 1 + 1 (3 coins); the optimum is 3 + 3 (2 coins). Needs DP.
- **0/1 knapsack:** best value-per-weight first can leave capacity unused. Needs DP (fractional knapsack is greedy).
- **Weighted interval scheduling:** earliest end ignores weights. Needs DP + binary search.
- **Two City Scheduling done per person:** "everyone to their cheaper city" breaks the n-per-city rule.
- **Non-overlapping Intervals sorted by start:** keeps a long interval that blocks many short ones.

A good habit in the interview: state the greedy, then spend ten seconds trying to break it with a tiny example. If you can't, give the exchange argument; if you can, switch to DP.`,
    },
  ],
  keywords: [
    { term: "Greedy-choice property", meaning: "Some optimal answer begins with the locally best choice." },
    { term: "Exchange argument", meaning: "Swap an optimal answer's choice for the greedy one without making it worse." },
    { term: "Activity selection", meaning: "Max non-overlapping intervals: sort by end, keep earliest finishers." },
    { term: "Sweep line", meaning: "Process sorted events left to right with a running state." },
    { term: "Difference array", meaning: "+v at start, −v at end, prefix-sum to get the value at each point." },
    { term: "Counterexample check", meaning: "Try to break the greedy with a tiny input before committing." },
  ],
  bonus: [
    "Always follow the greedy with \"here's why it's optimal\" — the exchange argument in one sentence.",
    "Name the sort key and why that key, not another.",
    "Volunteer a counterexample for the tempting wrong greedy (sort by start, per-person cheapest city).",
    "Offer the DP fallback when the proof is shaky (Two City Scheduling, Non-overlapping Intervals both have one).",
    "Copy before sorting so the caller's array isn't reordered.",
  ],
  questions: [
    { q: "How do you know a greedy approach is correct?", a: "Prove the greedy-choice property, usually with an exchange argument: any optimal solution can be transformed, step by step, into the greedy one without getting worse." },
    { q: "Why sort by end time in Non-overlapping Intervals?", a: "The interval that ends first leaves the most room for the rest. Swapping it in for the first interval of any optimal set keeps the set valid and the same size." },
    { q: "Greedy vs DP — how do you choose?", a: "If a local choice can be proven safe, greedy is simpler and faster. If an early choice can block a better combination (coin change with odd denominations, 0/1 knapsack), use DP." },
    { q: "Why does Gas Station only need one pass?", a: "If the tank goes negative at i starting from s, every start between s and i also fails, so they can be skipped. And if total gas ≥ total cost, the last candidate start must work." },
    { q: "Why max and not sum in Candy's second pass?", a: "Each pass gives the minimum needed for one side's rule. The child needs enough for both rules, which is the larger of the two, not their sum." },
    { q: "Give a problem where the obvious greedy fails.", a: "Coin change with coins [1, 3, 4] and amount 6: largest-first gives 3 coins, but 3 + 3 uses 2." },
  ],
  recap: [
    "Greedy = take the locally best choice and never undo it; correct only with a proof.",
    "Proof: exchange argument — swap toward the greedy choice without getting worse.",
    "Intervals: sort by start to merge, sort by end to keep the most.",
    "One-pass greedies rest on a lemma (telescoping sum, skip lemma, last occurrence).",
    "Break it with a tiny example first; if it breaks, use DP.",
  ],
};

export default note;
