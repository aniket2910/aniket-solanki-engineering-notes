import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "best-time-to-buy-and-sell-stock-ii",
  pattern: "Greedy: collect every upward step",
  topics: ["Array", "Dynamic Programming", "Greedy"],
  companies: ["Amazon", "Microsoft", "Google", "Meta", "Bloomberg", "Apple", "Goldman Sachs"],
  gist: "With unlimited trades, any rise from one day to the next is profit you can take. Sum all positive day-to-day differences.",
  statement: `\`prices[i]\` is what one share costs on day \`i\`. Trade as often as you like, but never own **more than one share** at a time. Selling and buying again on the same day is allowed.

What is the **most profit** you can end with?`,
  constraints: ["1 ≤ prices.length ≤ 3 · 10⁴", "0 ≤ prices[i] ≤ 10⁴"],
  examples: [
    { input: "prices = [7, 1, 5, 3, 6, 4]", output: "7", explain: "Buy at 1, sell at 5 (+4); buy at 3, sell at 6 (+3)." },
    { input: "prices = [1, 2, 3, 4, 5]", output: "4", explain: "Buy at 1 and sell at 5 — the same as taking +1 four days in a row." },
  ],
  predict: [
    { input: "prices = [7, 6, 4, 3, 1]", output: "0", why: "No day is higher than the day before." },
    { input: "prices = [2, 1, 2, 0, 1]", output: "2", why: "Two separate +1 rises." },
    { input: "prices = [5]", output: "0", why: "A single day can't make a trade." },
  ],
  edgeCases: ["Single day", "Strictly falling prices", "Flat prices", "Long climbs (one long trade = sum of the small steps)"],
  hints: [
    "Draw the price chart. A trade from a valley to the next peak earns peak − valley.",
    "A long climb from 1 to 5 earns the same as four one-day trades: (2−1) + (3−2) + (4−3) + (5−4).",
    "Answer = Σ max(0, prices[i] − prices[i − 1]).",
  ],
  approaches: [
    {
      name: "DP: holding or not holding",
      idea: "Track two values day by day: `cash`, the best profit with no share in hand, and `hold`, the best profit while holding a share. Each day: cash = max(cash, hold + price), hold = max(hold, cash − price). The answer is cash at the end. This generalises to fees and cooldowns.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass with two state variables." },
      code: `function maxProfit(prices: number[]): number {
  let cash = 0;
  let hold = -Infinity;
  for (const price of prices) {
    const prevCash = cash;
    cash = Math.max(cash, hold + price);
    hold = Math.max(hold, prevCash - price);
  }
  return cash;
}`,
    },
    {
      name: "Greedy: sum the positive differences",
      idea: "Any profitable trade from day i to day j equals the sum of the daily differences between them. Taking only the positive daily differences gets every rise and skips every fall, which is the most any sequence of trades can earn.",
      complexity: { time: "O(n)", space: "O(1)", why: "One pass over adjacent pairs." },
      code: `function maxProfit(prices: number[]): number {
  let profit = 0;
  for (let i = 1; i < prices.length; i++) {
    if (prices[i] > prices[i - 1]) profit += prices[i] - prices[i - 1];
  }
  return profit;
}`,
    },
  ],
  complexityTalk: `Both versions are O(n) and O(1), so the discussion is about **why the greedy is correct** and **which version to bring to the follow-ups**.

The proof: profit of any trade (buy day i, sell day j) telescopes into the sum of daily changes from i to j. Since trades can't overlap, any strategy's profit is a sum of some daily changes, each used at most once. The greedy takes every positive one, so nothing can beat it.

The DP version is what survives the variations: transaction fee (subtract it on sell), cooldown (a third state), at most k trades (k pairs of states). Interviewers often ask the greedy first, then add a fee to see if you can switch to states.`,
  interview: {
    script: `"Because trades are unlimited and can happen on consecutive days, any profitable trade from day i to day j is just the sum of the daily price changes in between. So the best I can do is take every positive daily change and skip every negative one: sum max of 0 and prices[i] minus prices[i minus 1]. One pass, O(n) time, O(1) space. If the interviewer adds a fee or a cooldown, I'd switch to a two-state DP — best cash when not holding and best value when holding — which handles those with a small change."`,
    keywords: [
      { term: "Telescoping sum", meaning: "p[j] − p[i] = Σ daily differences from i to j." },
      { term: "Valley to peak", meaning: "The trades the greedy implicitly makes." },
      { term: "State machine DP", meaning: "cash / hold states — the version that extends to fees, cooldown, k trades." },
    ],
    bonus: ["Prove the greedy with the telescoping argument.", "Give the state DP and mention the fee and cooldown variants.", "Link to Stock I (one trade: running minimum)."],
    mistakes: ["Trying to find peaks and valleys with fragile index logic when the sum of differences is enough", "Counting negative differences", "Applying this formula to the one-trade problem"],
    followUps: [
      { q: "Each sale costs a fee?", a: "cash = max(cash, hold + price − fee); hold = max(hold, cash − price). The greedy sum no longer works." },
      { q: "One-day cooldown after selling?", a: "Three states: hold, sold (just sold today), rest. hold uses rest from the previous day, not sold." },
      { q: "At most k transactions?", a: "DP with k buy and k sell states, O(n · k). If k ≥ n/2 it's this problem." },
    ],
  },
  starter: `function maxProfit(prices: number[]): number {

}`,
  tests: [
    { args: [[7, 1, 5, 3, 6, 4]], expected: 7 },
    { args: [[1, 2, 3, 4, 5]], expected: 4, label: "Steady climb" },
    { args: [[7, 6, 4, 3, 1]], expected: 0, label: "Falling prices" },
    { args: [[5]], expected: 0, label: "Single day" },
    { args: [[2, 1, 2, 0, 1]], expected: 2 },
    { args: [[3, 3, 3]], expected: 0, label: "Flat prices" },
  ],
};

export default note;
