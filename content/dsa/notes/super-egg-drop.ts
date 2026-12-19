import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "super-egg-drop",
  pattern: "DP with a flipped state (moves → floors covered)",
  topics: ["Math", "Dynamic Programming", "Binary Search"],
  companies: ["Google", "Amazon", "Microsoft", "Goldman Sachs", "Adobe", "Uber"],
  gist: "Instead of 'fewest drops for n floors', ask 'how many floors can m drops and k eggs cover?': f(m, k) = f(m − 1, k − 1) + f(m − 1, k) + 1. Find the first m that covers n.",
  statement: `You have \`k\` eggs and a building with \`n\` floors. Up to some unknown floor \`f\` (possibly 0) a dropped egg survives; from any higher floor it breaks. An egg that survives can be dropped again.

How many drops do you need, **at worst**, to be sure of \`f\` when you play it as well as possible?`,
  constraints: ["1 ≤ k ≤ 100", "1 ≤ n ≤ 10⁴"],
  examples: [
    { input: "k = 1, n = 2", output: "2", explain: "With one egg you must test floor 1, then floor 2 — no skipping." },
    { input: "k = 2, n = 6", output: "3" },
    { input: "k = 3, n = 14", output: "4" },
  ],
  predict: [
    { input: "k = 1, n = 10", output: "10", why: "One egg forces a linear scan from the bottom." },
    { input: "k = 2, n = 100", output: "14", why: "With 14 drops and 2 eggs you cover 14 + 13 + … + 1 = 105 ≥ 100 floors; 13 drops cover only 91." },
    { input: "k = 10, n = 1", output: "1", why: "One floor still needs one drop to learn whether f is 0 or 1." },
  ],
  edgeCases: ["k = 1 → n (linear scan)", "n = 1 → 1", "k ≥ log₂(n + 1) → binary search depth", "Large n with few eggs (O(k · n²) DP is too slow)"],
  hints: [
    "Drop from floor x. If it breaks, the answer is below with k − 1 eggs; if not, above with k eggs. You must plan for the worse of the two, and pick x to make that worst case smallest.",
    "dp(k, n) = 1 + min over x of max(dp(k − 1, x − 1), dp(k, n − x)). The first term rises with x and the second falls, so binary search for where they cross.",
    "Flip it: f(m, k) = the most floors m drops and k eggs can handle. One drop splits the building into 'below' (f(m − 1, k − 1) floors), the floor itself, and 'above' (f(m − 1, k)). Increase m until f(m, k) ≥ n.",
  ],
  approaches: [
    {
      name: "Memoized recursion, try every floor",
      idea: "dp(k, n) = 1 + min over x in 1..n of max(dp(k − 1, x − 1), dp(k, n − x)), with dp(1, n) = n and dp(k, 0) = 0. Without the memo it is exponential; with it there are k · n states, each trying n floors.",
      complexity: { time: "O(k · n²)", space: "O(k · n)", why: "k · n states × n choices of floor." },
      code: `function superEggDrop(k: number, n: number): number {
  const memo = new Map<number, number>();
  const dp = (eggs: number, floors: number): number => {
    if (floors <= 1 || eggs === 1) return floors;
    const key = eggs * 10001 + floors;
    if (memo.has(key)) return memo.get(key)!;
    let best = Infinity;
    for (let x = 1; x <= floors; x++) {
      best = Math.min(best, 1 + Math.max(dp(eggs - 1, x - 1), dp(eggs, floors - x)));
    }
    memo.set(key, best);
    return best;
  };
  return dp(k, n);
}`,
    },
    {
      name: "Memoization + binary search on the floor",
      idea: "broken = dp(k − 1, x − 1) grows with x; intact = dp(k, n − x) shrinks with x. The max of the two is smallest where they cross, so binary-search x instead of scanning.",
      complexity: { time: "O(k · n log n)", space: "O(k · n)", why: "k · n states × log n binary-search steps." },
      code: `function superEggDrop(k: number, n: number): number {
  const memo = new Map<number, number>();
  const dp = (eggs: number, floors: number): number => {
    if (floors <= 1 || eggs === 1) return floors;
    const key = eggs * 10001 + floors;
    if (memo.has(key)) return memo.get(key)!;
    let lo = 1;
    let hi = floors;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      const broken = dp(eggs - 1, mid - 1);
      const intact = dp(eggs, floors - mid);
      if (broken < intact) lo = mid;
      else if (broken > intact) hi = mid;
      else lo = hi = mid;
    }
    let best = Infinity;
    for (const x of [lo, hi]) best = Math.min(best, 1 + Math.max(dp(eggs - 1, x - 1), dp(eggs, floors - x)));
    memo.set(key, best);
    return best;
  };
  return dp(k, n);
}`,
    },
    {
      name: "Floors covered by m moves",
      idea: "Let f[e] be the most floors that the current number of moves can fully resolve with e eggs. One drop: if it breaks, the floors below must be solvable with one less move and egg, f(m − 1, e − 1); if not, the floors above with one less move, f(m − 1, e); plus the floor dropped from. So f(m, e) = f(m − 1, e − 1) + f(m − 1, e) + 1. Update e from k down to 1 so f[e − 1] still holds the previous move's value, and stop at the first m with f[k] ≥ n.",
      complexity: { time: "O(k · m) ≤ O(k · log n) for large k, O(k · n) worst case", space: "O(k)", why: "m grows until f[k] ≥ n; m is at most n (one egg) and about log₂ n with many eggs. Each move updates k cells." },
      code: `function superEggDrop(k: number, n: number): number {
  const f = new Array<number>(k + 1).fill(0);
  let moves = 0;
  while (f[k] < n) {
    moves++;
    for (let e = k; e >= 1; e--) f[e] = f[e - 1] + f[e] + 1;
  }
  return moves;
}`,
    },
  ],
  complexityTalk: `The direct DP is O(k · n²): with k = 100 and n = 10⁴, that's 10¹⁰ — far too slow. Binary search on the drop floor works because one side is **monotone increasing** in x and the other **decreasing**, so their max is a valley: O(k · n log n) ≈ 1.3 × 10⁷.

The flipped DP is the real answer. **Changing what the state measures** — from "drops needed for n floors" to "floors covered by m drops" — turns a min-max over x into a plain sum, because the best drop floor is exactly f(m − 1, k − 1) + 1 and needs no search. It runs until f ≥ n, which takes at most n moves and about log₂ n when eggs are plentiful. Related identity: f(m, k) = Σ_{i=1..k} C(m, i).`,
  interview: {
    script: `"The direct DP is: drop from floor x; if the egg breaks I search below with one fewer egg, otherwise above with the same eggs. I take the worse case and minimise over x — O(k · n²), too slow. Binary search on x helps because one side increases and the other decreases. The cleaner idea is to flip the state: f(m, k) is the most floors I can resolve with m moves and k eggs. One drop covers that floor, plus f(m − 1, k − 1) floors below if it breaks, plus f(m − 1, k) above if it doesn't. So f(m, k) = f(m − 1, k − 1) + f(m − 1, k) + 1. I increase m until f(m, k) ≥ n, keeping one array of size k updated from high eggs down. O(k · m) time, O(k) space."`,
    keywords: [
      { term: "Minimax DP", meaning: "Minimise over choices the worst outcome." },
      { term: "Monotone crossing", meaning: "One side rises, one falls; binary-search the crossing." },
      { term: "State inversion", meaning: "Compute floors covered per move count instead of moves per floor count." },
      { term: "f(m, k) = f(m−1, k−1) + f(m−1, k) + 1", meaning: "Below + the floor + above." },
    ],
    bonus: ["Explain the 2-egg, 100-floor puzzle: drops at 14, 27, 39, … give 14.", "Name the binomial form Σ C(m, i).", "Note that with k ≥ log₂(n + 1) the answer is plain binary search depth."],
    mistakes: ["Taking the min (best case) instead of the max (worst case) of the two outcomes", "Base case dp(k, 0) = 1 (zero floors need zero drops)", "Updating f[e] in increasing e, so f[e − 1] is already the new value", "Binary search on n treating the answer as monotone in x"],
    followUps: [
      { q: "Two eggs, 100 floors, by hand?", a: "Find the smallest m with m(m + 1)/2 ≥ 100: m = 14. First drop at 14, then 27, 39, 50, … each step one smaller, so a break always leaves a linear scan that fits the remaining drops." },
      { q: "Why does the flipped DP need no search?", a: "With m drops left, the best first drop is exactly f(m − 1, k − 1) + 1 floors up: any higher and a break leaves too many floors below, any lower wastes coverage. So the coverage is a sum, not a min-max." },
    ],
  },
  starter: `function superEggDrop(k: number, n: number): number {

}`,
  tests: [
    { args: [1, 2], expected: 2, label: "One egg" },
    { args: [2, 6], expected: 3 },
    { args: [3, 14], expected: 4 },
    { args: [10, 1], expected: 1, label: "One floor" },
    { args: [2, 100], expected: 14, label: "Classic 2 eggs, 100 floors" },
    { args: [4, 2000], expected: 16 },
  ],
};

export default note;
