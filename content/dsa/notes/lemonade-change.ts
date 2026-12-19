import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "lemonade-change",
  pattern: "Greedy: give change with the biggest bill first",
  topics: ["Array", "Greedy"],
  companies: ["Amazon", "Google", "Microsoft", "Apple", "Adobe"],
  gist: "Only $5s and $10s matter as change. For a $20, give a $10 + $5 if possible, because $5s are the more flexible bill.",
  statement: `At a lemonade stand each lemonade costs \`$5\`. Customers pay one at a time, in order, with a single \`$5\`, \`$10\` or \`$20\` bill. You start with no change.

Return \`true\` if you can give every customer correct change, otherwise \`false\`.`,
  constraints: ["1 ≤ bills.length ≤ 10⁵", "bills[i] is either 5, 10 or 20"],
  examples: [
    { input: "bills = [5, 5, 5, 10, 20]", output: "true", explain: "Three $5s; the $10 gets a $5 back; the $20 gets $10 + $5 back." },
    { input: "bills = [5, 5, 10, 10, 20]", output: "false", explain: "After the two $10s, only one $5 and two $10s are left; $15 change for the $20 is impossible." },
  ],
  predict: [
    { input: "bills = [10]", output: "false", why: "No change at all for the first customer." },
    { input: "bills = [5, 5, 5, 5, 20, 20]", output: "false", why: "First $20 takes three $5s, leaving one $5 — not enough for the second $20." },
    { input: "bills = [5, 10, 5, 20]", output: "true", why: "$10 → $5 back; then $20 → $10 + $5 back." },
  ],
  edgeCases: ["First customer pays with $10 or $20", "Only $5 bills", "$20 when holding three $5s but no $10", "$20s are never useful as change"],
  hints: [
    "Which bills can you ever give back as change?",
    "For a $20 you owe $15: either $10 + $5 or $5 + $5 + $5. Which choice keeps more options open?",
    "Track `five` and `ten`. $5: five++. $10: need a five. $20: prefer ten && five, else three fives, else false.",
  ],
  approaches: [
    {
      name: "Try both ways of changing a $20",
      idea: "Search every choice: for each $20 that can be changed both ways, recurse into both and succeed if either branch finishes. Correct without needing to know which choice is better, but exponential in the number of $20s.",
      complexity: { time: "O(2^k · n)", space: "O(n)", why: "k = number of $20s with two options; each branch replays the rest of the queue. Recursion depth n." },
      code: `function lemonadeChange(bills: number[]): boolean {
  function go(i: number, five: number, ten: number): boolean {
    if (i === bills.length) return true;
    const bill = bills[i];
    if (bill === 5) return go(i + 1, five + 1, ten);
    if (bill === 10) return five > 0 && go(i + 1, five - 1, ten + 1);
    if (ten > 0 && five > 0 && go(i + 1, five - 1, ten - 1)) return true;
    return five >= 3 && go(i + 1, five - 3, ten);
  }
  return go(0, 0, 0);
}`,
    },
    {
      name: "Greedy with two counters",
      idea: "Keep counts of $5 and $10 bills. A $5 adds a five. A $10 needs one five back. A $20 needs $15: give a ten and a five if possible, otherwise three fives. Giving the $10 first is always at least as good, because a $5 can make change for both $10 and $20 customers while a $10 can only help with a $20.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass, two counters." },
      code: `function lemonadeChange(bills: number[]): boolean {
  let five = 0;
  let ten = 0;
  for (const bill of bills) {
    if (bill === 5) {
      five++;
    } else if (bill === 10) {
      if (five === 0) return false;
      five--;
      ten++;
    } else if (ten > 0 && five > 0) {
      ten--;
      five--;
    } else if (five >= 3) {
      five -= 3;
    } else {
      return false;
    }
  }
  return true;
}`,
    },
  ],
  complexityTalk: `The greedy is O(n) time, O(1) space, and can't be beaten — every bill must be read.

The only interesting part is the **choice for a $20**, and the interviewer wants the reason: a $5 is strictly more useful than a $10 (it can change a $10 or a $20; a $10 can only change a $20). So when both options work, spend the less useful bill. That's the general greedy rule of **preserving flexibility**, and it's the same reason the coin-change greedy works for canonical coin systems like 1/5/10/25.`,
  interview: {
    script: `"Only fives and tens can ever be given as change, so I keep two counters. A five just increments the five count. A ten needs one five back, otherwise I return false. A twenty needs fifteen: I prefer a ten plus a five, and fall back to three fives. Preferring the ten is the greedy choice — a five can make change for both tens and twenties, while a ten only helps with twenties, so I keep the more flexible bill. One pass, O(n) time and O(1) space."`,
    keywords: [
      { term: "State as counts", meaning: "Only the number of $5 and $10 bills matters." },
      { term: "Preserve flexibility", meaning: "Spend the less useful bill first." },
      { term: "Online decision", meaning: "Each customer is handled immediately, in order." },
    ],
    bonus: ["Justify the $10-first choice explicitly.", "Point out that $20s are never kept as change.", "Mention the exhaustive search as the safe fallback that proves greedy wasn't needed blindly."],
    mistakes: ["Giving three $5s first for a $20", "Counting $20 bills as usable change", "Forgetting to decrement both counters for $10 + $5"],
    followUps: [
      { q: "Prices and bill types are arbitrary?", a: "Greedy can fail for non-canonical denominations; track counts and search, or use DP over reachable change states." },
      { q: "Customers can be served in any order?", a: "Serve all $5s first, then $10s, then $20s — that's the order with the most change available; then run the same check." },
    ],
  },
  starter: `function lemonadeChange(bills: number[]): boolean {

}`,
  tests: [
    { args: [[5, 5, 5, 10, 20]], expected: true },
    { args: [[5, 5, 10, 10, 20]], expected: false },
    { args: [[10]], expected: false, label: "No change at the start" },
    { args: [[5, 5, 5, 5, 20, 20]], expected: false, label: "Fives run out" },
    { args: [[5, 10, 5, 20]], expected: true, label: "Ten plus five for a twenty" },
    { args: [[5, 5, 10, 20, 5, 5, 5, 5, 5, 5, 5, 5, 5, 10, 5, 5, 20, 5, 20, 5]], expected: true },
  ],
};

export default note;
