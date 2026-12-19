import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "assign-cookies",
  pattern: "Greedy: sort both, smallest cookie that fits the least greedy child",
  topics: ["Array", "Two Pointers", "Greedy", "Sorting"],
  companies: ["Amazon", "Google", "Microsoft", "Apple", "Adobe"],
  gist: "Serve the easiest child first with the smallest cookie that satisfies them; never waste a big cookie on a small appetite.",
  statement: `You have some cookies and some children. Child \`i\` is happy only with a cookie of size \`g[i]\` or more, and cookie \`j\` has size \`s[j]\`.

A child gets one cookie at most, and a cookie goes to one child. What is the **largest number of happy children** you can reach?`,
  constraints: ["1 ≤ g.length ≤ 3 · 10⁴", "0 ≤ s.length ≤ 3 · 10⁴", "1 ≤ g[i], s[j] ≤ 2³¹ − 1"],
  examples: [
    { input: "g = [1, 2, 3], s = [1, 1]", output: "1", explain: "Both cookies are size 1; only the child with greed 1 can be satisfied." },
    { input: "g = [1, 2], s = [1, 2, 3]", output: "2" },
  ],
  predict: [
    { input: "g = [1, 2, 3], s = []", output: "0", why: "No cookies." },
    { input: "g = [10, 9, 8, 7], s = [5, 6, 7, 8]", output: "2", why: "Sorted: children 7, 8, 9, 10; cookies 5, 6, 7, 8. Cookie 7 → child 7, cookie 8 → child 8." },
    { input: "g = [2], s = [1, 1, 1]", output: "0", why: "Cookies can't be combined; no single one is big enough." },
  ],
  edgeCases: ["No cookies", "Every cookie too small", "More cookies than children", "Unsorted inputs"],
  hints: [
    "Which child is easiest to satisfy? Which cookie is the least valuable?",
    "If the smallest remaining cookie can't satisfy the least greedy remaining child, it can't satisfy anyone.",
    "Sort g and s. Pointer i on children, j on cookies: if s[j] ≥ g[i], i++. Always j++. The answer is i.",
  ],
  approaches: [
    {
      name: "For each child, find the smallest fitting cookie",
      idea: "Sort children by greed. For each child, scan all unused cookies for the smallest one that fits and mark it used. Correct by the same greedy reasoning, but each child scans every cookie.",
      complexity: { time: "O(n · m)", space: "O(m)", why: "n children × m cookies scanned; a used[] array for cookies." },
      code: `function findContentChildren(g: number[], s: number[]): number {
  const kids = [...g].sort((a, b) => a - b);
  const used = new Array<boolean>(s.length).fill(false);
  let content = 0;
  for (const greed of kids) {
    let best = -1;
    for (let j = 0; j < s.length; j++) {
      if (!used[j] && s[j] >= greed && (best === -1 || s[j] < s[best])) best = j;
    }
    if (best !== -1) {
      used[best] = true;
      content++;
    }
  }
  return content;
}`,
    },
    {
      name: "Sort both, two pointers",
      idea: "Sort children and cookies ascending. Walk the cookies; if the current cookie satisfies the current (least greedy unserved) child, serve that child and move to the next one. Either way move to the next cookie: a cookie too small for this child is too small for everyone after.",
      complexity: { time: "O(n log n + m log m)", space: "O(n + m)", why: "Two sorts dominate (copies, so the inputs aren't mutated); the pointer walk is O(n + m)." },
      code: `function findContentChildren(g: number[], s: number[]): number {
  const kids = [...g].sort((a, b) => a - b);
  const cookies = [...s].sort((a, b) => a - b);
  let i = 0;
  for (let j = 0; j < cookies.length && i < kids.length; j++) {
    if (cookies[j] >= kids[i]) i++;
  }
  return i;
}`,
    },
  ],
  complexityTalk: `With 3 × 10⁴ of each, O(n · m) is about 9 × 10⁸ — too slow. Sorting gets it to O(n log n), and after sorting the matching is linear.

The proof is an exchange argument: in any optimal assignment, if the least greedy child got a bigger cookie than necessary, swap it for the smallest cookie that fits; nobody loses. So matching smallest-fit to least greedy is always safe. Interviewers ask for this one-line justification because "sort and match" sounds obvious until you're asked **why** it's optimal.`,
  interview: {
    script: `"I sort both arrays. The least greedy child is the easiest to satisfy, and the smallest cookie is the least useful, so I match them up with two pointers: walk the cookies in increasing size, and whenever the current cookie satisfies the current child, count that child and move to the next one. A cookie too small for the current child is too small for every later child, so I discard it either way. The exchange argument: giving a child a bigger cookie than needed never helps, because the smaller one could be swapped in. Time O(n log n plus m log m) for sorting, the scan is linear."`,
    keywords: [
      { term: "Sort both sides", meaning: "Makes the greedy match a linear two-pointer walk." },
      { term: "Smallest sufficient", meaning: "Give each child the smallest cookie that works." },
      { term: "Exchange argument", meaning: "Swapping in a smaller fitting cookie never hurts." },
    ],
    bonus: ["Explain why an unusable cookie can be discarded permanently.", "Mention that iterating children from the greediest down with the biggest cookie also works.", "Copy before sorting if the caller owns the arrays."],
    mistakes: ["Advancing the child pointer when the cookie doesn't fit", "Forgetting a numeric comparator in sort (JS sorts as strings)", "Matching the greediest child with the smallest cookie"],
    followUps: [
      { q: "A child can eat several cookies until satisfied?", a: "Becomes a bin-covering problem — NP-hard in general; greedy only approximates." },
      { q: "Cookies have different values, maximise total value?", a: "That's an assignment problem: bipartite matching / Hungarian algorithm, not a greedy sort." },
    ],
  },
  starter: `function findContentChildren(g: number[], s: number[]): number {

}`,
  tests: [
    { args: [[1, 2, 3], [1, 1]], expected: 1 },
    { args: [[1, 2], [1, 2, 3]], expected: 2 },
    { args: [[1, 2, 3], []], expected: 0, label: "No cookies" },
    { args: [[10, 9, 8, 7], [5, 6, 7, 8]], expected: 2, label: "Unsorted input" },
    { args: [[2], [1, 1, 1]], expected: 0, label: "Every cookie too small" },
  ],
};

export default note;
