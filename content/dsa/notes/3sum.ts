import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "3sum",
  pattern: "Sort + fix one + two pointers",
  topics: ["Array", "Two Pointers", "Sorting"],
  companies: ["Amazon", "Meta", "Google", "Microsoft", "Apple", "Bloomberg", "Adobe", "Uber", "Goldman Sachs"],
  gist: "Sort, fix the smallest number, and run Two Sum II on the rest. The hard part is skipping duplicates in exactly the right places.",
  statement: `Find every set of three values in \`nums\`, taken from three different positions, that adds up to \`0\`.

Report each set of values **once**, even if several positions can form it. The order of the sets, and of the values inside them, is up to you.`,
  constraints: ["3 ≤ nums.length ≤ 3000", "-10⁵ ≤ nums[i] ≤ 10⁵"],
  examples: [
    { input: "nums = [-1, 0, 1, 2, -1, -4]", output: "[[-1, -1, 2], [-1, 0, 1]]", explain: "[-1, 0, 1] can be built from either -1, but appears once." },
    { input: "nums = [0, 1, 1]", output: "[]" },
  ],
  predict: [
    { input: "nums = [0, 0, 0, 0]", output: "[[0, 0, 0]]", why: "Many index triples, one value triplet." },
    { input: "nums = [-2, 0, 1, 1, 2]", output: "[[-2, 0, 2], [-2, 1, 1]]", why: "The pair 1, 1 uses two different indices." },
    { input: "nums = [1, 2, 3]", output: "[]", why: "After sorting, the smallest is positive: no triplet can reach 0." },
  ],
  edgeCases: ["All zeros", "No triplet", "Many duplicates of the fixed value", "Duplicates inside the pair", "Smallest value already positive (break early)"],
  hints: [
    "If you fix one number a, what problem is left for the other two?",
    "Sorting makes the leftover problem Two Sum II and also puts equal values next to each other, which makes skipping duplicates easy.",
    "Sort. For each i (skip if nums[i] equals nums[i − 1]), run l = i + 1, r = n − 1. On a hit, record it, then move l past equal values and r past equal values. Break if nums[i] > 0.",
  ],
  approaches: [
    {
      name: "Three loops + a set of keys",
      idea: "Try every i < j < k. Sort each hit triplet and store it as a string key in a Set to remove duplicates. Correct, but cubic: 4.5 × 10⁹ triples at n = 3000.",
      complexity: { time: "O(n³)", space: "O(answer)", why: "Three nested loops; the Set holds the distinct triplets." },
      code: `function threeSum(nums: number[]): number[][] {
  const seen = new Set<string>();
  const out: number[][] = [];
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++)
      for (let k = j + 1; k < nums.length; k++)
        if (nums[i] + nums[j] + nums[k] === 0) {
          const t = [nums[i], nums[j], nums[k]].sort((a, b) => a - b);
          const key = t.join(",");
          if (!seen.has(key)) {
            seen.add(key);
            out.push(t);
          }
        }
  return out;
}`,
    },
    {
      name: "Fix one, hash set for the pair",
      idea: "For each i, run hash-map Two Sum on the rest for target −nums[i]. Duplicates still need a Set of sorted keys. O(n²) time, but the dedup is messy and the set costs memory.",
      complexity: { time: "O(n²)", space: "O(n)", why: "n outer iterations, each an O(n) Two Sum with a set." },
      code: `function threeSum(nums: number[]): number[][] {
  const keys = new Set<string>();
  const out: number[][] = [];
  for (let i = 0; i < nums.length; i++) {
    const seen = new Set<number>();
    for (let j = i + 1; j < nums.length; j++) {
      const need = -nums[i] - nums[j];
      if (seen.has(need)) {
        const t = [nums[i], nums[j], need].sort((a, b) => a - b);
        const key = t.join(",");
        if (!keys.has(key)) {
          keys.add(key);
          out.push(t);
        }
      }
      seen.add(nums[j]);
    }
  }
  return out;
}`,
    },
    {
      name: "Sort + two pointers",
      idea: "Sort. Fix nums[i] as the smallest of the triplet and run opposite-end pointers on nums[i+1..] for sum −nums[i]. Duplicates are skipped structurally: skip i when it equals the previous i, and after a hit move l and r past every copy of their values.",
      complexity: { time: "O(n²)", space: "O(1) extra (sort aside)", why: "Sort O(n log n), then n iterations of an O(n) two-pointer scan." },
      code: `function threeSum(nums: number[]): number[][] {
  nums.sort((a, b) => a - b);
  const out: number[][] = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (nums[i] > 0) break;
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let l = i + 1;
    let r = nums.length - 1;
    while (l < r) {
      const sum = nums[i] + nums[l] + nums[r];
      if (sum < 0) l++;
      else if (sum > 0) r--;
      else {
        out.push([nums[i], nums[l], nums[r]]);
        while (l < r && nums[l] === nums[l + 1]) l++;
        while (l < r && nums[r] === nums[r - 1]) r--;
        l++;
        r--;
      }
    }
  }
  return out;
}`,
    },
  ],
  complexityTalk: `O(n²) is the target, and it's believed optimal for 3Sum in general (the "3SUM-hard" class). At n = 3000 that's ~4.5 × 10⁶ steps.

Sorting is O(n log n) and is dominated. What makes the sort+pointer version better than the hash version is **dedup without extra memory**: equal values sit together, so skipping is a pointer move instead of a Set of string keys.

The early \`break\` when nums[i] > 0 is a constant-factor win and shows understanding: the three smallest-remaining values are all positive.`,
  interview: {
    script: `"I sort the array first. Then I fix each index i as the smallest number of the triplet, and the problem becomes Two Sum II on the part to its right with target minus nums[i], which I solve with two pointers from both ends. Duplicates are the tricky part. I skip i if it has the same value as the previous i, and after I record a triplet I move l and r past every copy of their current values. I can stop as soon as nums[i] is positive, because nothing to its right can bring the sum back to zero. Sorting is n log n, the loops are n squared, so O(n²) overall with O(1) extra space besides the output."`,
    keywords: [
      { term: "Reduce to Two Sum II", meaning: "Fix one number, two-pointer the rest." },
      { term: "Skip duplicates in sorted order", meaning: "Equal values are adjacent, so dedup is a pointer move." },
      { term: "Early termination", meaning: "nums[i] > 0 means no more triplets." },
    ],
    bonus: ["Explain each of the three duplicate skips.", "Generalise to kSum: recurse down to the two-pointer base case, O(n^(k−1)).", "Mention why dedup by Set of strings is the weaker answer."],
    mistakes: ["Skipping i with nums[i] === nums[i + 1] (drops [-1, -1, 2])", "Forgetting to move l and r after a hit (infinite loop)", "Deduping only the outer index", "Returning indices instead of values"],
    followUps: [
      { q: "3Sum Closest?", a: "Same loop; track the sum with the smallest |sum − target| and move pointers by comparing sum with target. No dedup needed." },
      { q: "4Sum / kSum?", a: "Sort, then recursively fix one number and solve (k−1)Sum, bottoming out at two pointers. O(n^(k−1))." },
      { q: "Count triplets with sum < target?", a: "When the sum is below target, every r' in (l, r] works with l: add r − l and move l." },
    ],
  },
  starter: `function threeSum(nums: number[]): number[][] {

}`,
  tests: [
    { args: [[-1, 0, 1, 2, -1, -4]], expected: [[-1, -1, 2], [-1, 0, 1]] },
    { args: [[0, 1, 1]], expected: [], label: "No triplet" },
    { args: [[0, 0, 0, 0]], expected: [[0, 0, 0]], label: "All zeros" },
    { args: [[-2, 0, 1, 1, 2]], expected: [[-2, 0, 2], [-2, 1, 1]], label: "Duplicate in the pair" },
    { args: [[-1, -1, -1, 2, 2, 2]], expected: [[-1, -1, 2]], label: "Many duplicates" },
  ],
};

export default note;
