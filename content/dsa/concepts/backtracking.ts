import type { ConceptNote } from "../../types.ts";

const note: ConceptNote = {
  slug: "backtracking",
  title: "Backtracking: choose, explore, unchoose",
  why: "All twelve Backtracking problems are one template with one or two lines changed. Learn the template and the four knobs, and each problem becomes \"which knobs does this one turn?\"",
  minutes: 9,
  sections: [
    {
      heading: "What backtracking is",
      body: `Backtracking is a **depth-first search over a tree of decisions**. Each level of the recursion makes one decision (take this element? which letter? which column?). A path from the root to a node is a partial answer; a leaf (or, for Subsets, every node) is a full answer.

The trick that makes it cheap in memory: there is **one** \`path\` array, shared by the whole search. You add a choice before recursing and remove it after. When the call returns, the path is exactly as it was — so the next sibling starts clean.

\`\`\`ts
function backtrack(state): void {
  if (isComplete(state)) {
    result.push([...path]); // copy! path keeps changing
    return;
  }
  for (const choice of choicesFrom(state)) {
    if (!isValid(choice)) continue;  // prune
    path.push(choice);               // choose
    backtrack(nextState(choice));    // explore
    path.pop();                      // unchoose
  }
}
\`\`\`

**The copy matters.** \`result.push(path)\` stores a reference to the one shared array; by the end it is empty and every entry looks the same.`,
    },
    {
      heading: "The four knobs",
      body: `Every problem in the section is the template with these settings:

| Knob | Options | Problems |
| :--- | :--- | :--- |
| Where the loop starts | \`start\` (combinations: order doesn't matter) vs \`0\` + \`used[]\` (permutations: order matters) | Subsets, Combinations, Combination Sum I–III use \`start\`; Permutations I–II use \`used[]\` |
| What the child call starts from | \`i + 1\` (each element once) vs \`i\` (reuse allowed) | Combination Sum uses \`i\`; everything else \`i + 1\` |
| When to record | every node (Subsets) vs at a fixed depth / target (the rest) | Subsets I–II record on entry |
| What to prune | overshoot (\`break\` when sorted), invalid piece, attacked square, mismatched letter | Combination Sum I–III, Palindrome Partitioning, N-Queens, Word Search |

**Letter Combinations** is the plain cartesian product: one level per digit, no start index, no used set, because each level picks from a different set.`,
    },
    {
      heading: "Skipping duplicates",
      body: `When the input has repeated values (**Subsets II**, **Combination Sum II**, **Permutations II**), plain backtracking produces the same answer once per copy. Filtering with a Set works but still does all the duplicate work. The real fix is to **never start two sibling branches with the same value**.

1. **Sort**, so equal values sit next to each other.
2. **Combinations / subsets** (start-index loop):
\`\`\`ts
if (i > start && nums[i] === nums[i - 1]) continue;
\`\`\`
\`i > start\` (not \`i > 0\`) is the key: a second 2 may still be taken one level **deeper** ([2, 2]), just not as a **sibling** of the first 2.
3. **Permutations** (used[] loop):
\`\`\`ts
if (i > 0 && nums[i] === nums[i - 1] && !used[i - 1]) continue;
\`\`\`
Equal values must be placed in index order: the second copy may be used only once the first copy is already in the path.

Same idea in both: among equal values, fix one canonical order so each distinct answer has exactly one way to be built.`,
    },
    {
      heading: "Pruning",
      body: `Pruning cuts a branch as soon as it **cannot** lead to an answer. It rarely changes the worst-case Big-O, but it is the difference between a search that finishes and one that doesn't, and interviewers ask about it directly.

- **Sorted break:** with sorted candidates, once \`c[i] > remaining\`, every later candidate is bigger too — \`break\`, not \`continue\` (Combination Sum I–III).
- **Not enough left:** Combinations stops the loop at \`n − (k − path.length) + 1\`; past that there aren't enough numbers to finish.
- **Validity check before recursing:** Palindrome Partitioning recurses only on palindromic pieces; N-Queens only on unattacked squares; Word Search only on matching letters.
- **O(1) checks:** precompute or maintain state so each check is constant: a palindrome DP table, sets of columns and diagonals (\`r − c\`, \`r + c\`) for N-Queens.
- **Cheap global checks first:** Word Search can fail instantly if the board lacks enough of some letter.`,
    },
    {
      heading: "Grid backtracking: mark and restore",
      body: `On a grid (**Word Search**), the "path" is the set of cells in use. Mark a cell when you step onto it and restore it when you step back:

\`\`\`ts
const saved = board[r][c];
board[r][c] = "#";             // choose: cell is in the path
const found = dfs(r + 1, c, i + 1) || dfs(r - 1, c, i + 1)
           || dfs(r, c + 1, i + 1) || dfs(r, c - 1, i + 1);
board[r][c] = saved;           // unchoose
return found;
\`\`\`

Forgetting the restore is the classic bug: a failed path leaves cells marked and later starts can't use them.`,
    },
    {
      heading: "Complexity: count the output",
      body: `Backtracking problems are exponential because their **answers** are. Quote the bound from the size of the output:

| Problem | Number of answers | Time |
| :--- | :--- | :--- |
| Subsets | 2ⁿ | O(n · 2ⁿ) |
| Combinations | C(n, k) | O(k · C(n, k)) |
| Permutations | n! | O(n · n!) |
| Letter Combinations | up to 4ⁿ | O(n · 4ⁿ) |
| Palindrome Partitioning | up to 2ⁿ⁻¹ | O(n · 2ⁿ) |
| N-Queens | search bounded by n! | O(n!) |
| Word Search | 3^L paths per start | O(m · n · 3^L) |

The extra factor (n, k, L) is the cost of copying each answer. **Space** is usually the recursion depth plus the path, O(n), not counting the output. Tiny constraints (n ≤ 10, n ≤ 9) are a hint that an exponential answer is expected.`,
    },
  ],
  keywords: [
    { term: "Decision tree", meaning: "Each recursion level is one choice; paths are partial answers." },
    { term: "Choose / explore / unchoose", meaning: "push → recurse → pop. One shared path." },
    { term: "start index vs used[]", meaning: "Combinations (order-free) vs permutations (order matters)." },
    { term: "Sibling duplicate skip", meaning: "Sort, then skip equal values at the same level." },
    { term: "Pruning", meaning: "Cut branches that can't succeed: sorted break, validity checks, counting bounds." },
    { term: "Output-sensitive bound", meaning: "Exponential time is justified by the number of answers." },
  ],
  bonus: [
    "Name the knob that changes between related problems (i vs i + 1, start vs used[]) instead of presenting each as new.",
    "Say \"I push a copy because path is shared\" while coding.",
    "Explain i > start vs i > 0 with the [2, 2] example.",
    "Use break, not continue, on a sorted overshoot and say why.",
    "Justify exponential time from the output size, then mention pruning as the practical speed-up.",
  ],
  questions: [
    { q: "What's the difference between backtracking and plain DFS?", a: "Backtracking is DFS over a tree of partial solutions where each step is undone on return, so one shared state can explore every branch. It also prunes branches that can't lead to an answer." },
    { q: "Why does Combination Sum recurse with i but Combination Sum II with i + 1?", a: "Recursing with i lets the same element be chosen again (unlimited reuse). i + 1 moves past it, so each element is used at most once." },
    { q: "Why does Subsets use a start index but Permutations a used array?", a: "Subsets ignore order, so picking only to the right avoids reordered duplicates. Permutations need every order, so each level loops from 0 and skips elements already in the path." },
    { q: "How do you avoid duplicate answers when the input has duplicates?", a: "Sort, then skip a value equal to its left neighbour at the same level: i > start && a[i] === a[i − 1] for combinations, or !used[i − 1] for permutations." },
    { q: "Why push [...path] instead of path?", a: "path is one array reused for the whole search. Storing it stores a reference that keeps changing; by the end it's empty." },
    { q: "When is backtracking the wrong tool?", a: "When only a count or an optimum is needed and subproblems repeat — then DP (e.g. counting combination sums = Coin Change II) is polynomial." },
  ],
  recap: [
    "Template: base case → loop choices → prune → push → recurse → pop. Push a copy.",
    "start index for combinations, used[] for permutations; recurse i for reuse, i + 1 for once.",
    "Duplicates: sort, skip equal siblings (i > start, or !used[i − 1] for permutations).",
    "Prune early: sorted break, not-enough-left bound, O(1) validity sets/tables.",
    "Time = number of answers × copy cost; space = recursion depth.",
  ],
};

export default note;
