import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "word-search",
  pattern: "Grid DFS backtracking: mark, explore 4 directions, unmark",
  topics: ["Array", "String", "Backtracking", "Depth-First Search", "Matrix"],
  companies: ["Amazon", "Meta", "Microsoft", "Google", "Bloomberg", "Apple", "Uber", "Snap"],
  gist: "Start a DFS from every cell matching the first letter; mark cells on the current path so they aren't reused, and unmark on the way back.",
  statement: `Can you spell \`word\` on a grid of letters? Start on any cell and keep stepping **up, down, left or right**, without using a cell **twice**. Return \`true\` or \`false\`.`,
  constraints: ["m == board.length", "n == board[i].length", "1 ≤ m, n ≤ 6", "1 ≤ word.length ≤ 15", "board and word consist of only lowercase and uppercase English letters"],
  examples: [
    { input: 'board = [["A","B","C","E"],["S","F","C","S"],["A","D","E","E"]], word = "ABCCED"', output: "true", explain: "A(0,0) → B(0,1) → C(0,2) → C(1,2) → E(2,2) → D(2,1)." },
    { input: 'same board, word = "ABCB"', output: "false", explain: "The only B is already used by the time the second B is needed." },
  ],
  predict: [
    { input: 'same board, word = "SEE"', output: "true", why: "S(1,3) → E(2,3) → E(2,2)." },
    { input: 'board = [["a","a"]], word = "aaa"', output: "false", why: "Only two cells; a cell can't be reused." },
    { input: 'board = [["a"]], word = "a"', output: "true", why: "A one-letter word matches a one-cell board." },
  ],
  edgeCases: ["Word longer than the number of cells → false", "Cell reuse (must be blocked)", "Single-cell board", "Restoring the board after marking (the caller may reuse it)"],
  hints: [
    "Any cell that equals word[0] could be the start. From there, which neighbours are allowed next?",
    "DFS(r, c, i): does word[i..] start at (r, c)? Fail if out of bounds or board[r][c] ≠ word[i]. Succeed when i reaches the last letter.",
    "Before exploring neighbours, overwrite board[r][c] with a marker like '#' so the path can't revisit it; restore the letter after the four recursive calls.",
  ],
  approaches: [
    {
      name: "DFS with a visited Set",
      idea: "Try every cell as a start. DFS matches word[i] at (r, c), adds \"r,c\" to a visited Set, recurses into the four neighbours for word[i + 1], and removes the key when backing out. Correct; the string keys and Set lookups add overhead.",
      complexity: { time: "O(m · n · 4 · 3^(L−1))", space: "O(L)", why: "Each of m·n starts explores up to 4 directions first and 3 after (it can't go back). L is the word length; the Set and recursion hold at most L cells." },
      code: `function exist(board: string[][], word: string): boolean {
  const m = board.length;
  const n = board[0].length;
  const visited = new Set<string>();
  function dfs(r: number, c: number, i: number): boolean {
    if (r < 0 || c < 0 || r >= m || c >= n) return false;
    const key = r + "," + c;
    if (visited.has(key) || board[r][c] !== word[i]) return false;
    if (i === word.length - 1) return true;
    visited.add(key);
    const found = dfs(r + 1, c, i + 1) || dfs(r - 1, c, i + 1) || dfs(r, c + 1, i + 1) || dfs(r, c - 1, i + 1);
    visited.delete(key);
    return found;
  }
  for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) if (dfs(r, c, 0)) return true;
  return false;
}`,
    },
    {
      name: "In-place marking with letter-count pruning",
      idea: "Mark the current cell by overwriting it with '#', which no letter matches, and restore it after exploring. Before searching at all, count letters: if the board has fewer of some letter than the word needs, return false. If the word's last letter is rarer on the board than its first, search the reversed word so the DFS fails sooner.",
      complexity: { time: "O(m · n · 4 · 3^(L−1))", space: "O(L)", why: "Same worst-case bound; no Set or string keys, and the pruning removes hopeless inputs in O(m · n + L). Recursion depth is L." },
      code: `function exist(board: string[][], word: string): boolean {
  const m = board.length;
  const n = board[0].length;
  if (word.length > m * n) return false;
  const count = new Map<string, number>();
  for (const row of board) for (const ch of row) count.set(ch, (count.get(ch) ?? 0) + 1);
  const need = new Map<string, number>();
  for (const ch of word) need.set(ch, (need.get(ch) ?? 0) + 1);
  for (const [ch, k] of need) if ((count.get(ch) ?? 0) < k) return false;
  const target = (count.get(word[0]) ?? 0) > (count.get(word[word.length - 1]) ?? 0) ? [...word].reverse().join("") : word;

  function dfs(r: number, c: number, i: number): boolean {
    if (r < 0 || c < 0 || r >= m || c >= n || board[r][c] !== target[i]) return false;
    if (i === target.length - 1) return true;
    const saved = board[r][c];
    board[r][c] = "#";
    const found = dfs(r + 1, c, i + 1) || dfs(r - 1, c, i + 1) || dfs(r, c + 1, i + 1) || dfs(r, c - 1, i + 1);
    board[r][c] = saved;
    return found;
  }
  for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) if (dfs(r, c, 0)) return true;
  return false;
}`,
    },
  ],
  complexityTalk: `From each of the m·n starting cells the DFS branches 4 ways at the first step and at most 3 after that (it can't step back onto the path), for L letters: **O(m · n · 3^L)**. That's exponential in the word length, which is why L ≤ 15 and the board is at most 6 × 6.

The interviewer is looking for three things: the **mark/unmark** step (the backtracking part — without the unmark, a failed path poisons later searches), **short-circuiting** with \`||\` so the search stops at the first success, and some **pruning** (letter counts, reversing the word). Those don't change the worst case but they're what LeetCode's follow-up question asks about.`,
  interview: {
    script: `"I'll try every cell as a starting point and run a DFS that matches the word one letter at a time. The DFS fails if it's out of bounds or the cell doesn't match word[i], and succeeds when it matches the last letter. To stop the path reusing a cell, I temporarily overwrite the cell with a marker, explore the four neighbours with short-circuiting ORs, then restore the letter — that restore is the backtracking step. Before searching, I check the board has enough of each letter, and if the last letter is rarer than the first I search the reversed word so it fails faster. Time is O(m times n times 3 to the L), and space is O(L) for the recursion."`,
    keywords: [
      { term: "Grid DFS", meaning: "Recursive search over 4 neighbours." },
      { term: "Mark and restore", meaning: "Overwrite with '#' on entry, put the letter back on exit." },
      { term: "Short-circuit", meaning: "a || b || c || d stops at the first success." },
      { term: "3^L branching", meaning: "After the first step only 3 directions are new." },
    ],
    bonus: ["Restore the board so the function has no visible side effects.", "Mention the frequency pre-check and the reverse-the-word trick.", "Mention Word Search II (many words) uses a trie."],
    mistakes: ["Not restoring the cell (later starts fail)", "Checking the bounds after reading board[r][c]", "Using a global visited that isn't cleared between start cells", "Returning true at i === word.length but only after reading out of bounds"],
    followUps: [
      { q: "Many words at once (Word Search II)?", a: "Build a trie of the words and run one DFS per cell walking the trie; record words at terminal nodes and prune trie branches once found." },
      { q: "Diagonal moves allowed?", a: "Use 8 directions; the bound becomes O(m · n · 7^L)." },
    ],
  },
  starter: `function exist(board: string[][], word: string): boolean {

}`,
  tests: [
    { args: [[["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "ABCCED"], expected: true },
    { args: [[["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "SEE"], expected: true },
    { args: [[["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "ABCB"], expected: false, label: "Cell reuse" },
    { args: [[["a"]], "a"], expected: true, label: "Single cell" },
    { args: [[["a", "a"]], "aaa"], expected: false, label: "Word longer than board" },
    { args: [[["C", "A", "A"], ["A", "A", "A"], ["B", "C", "D"]], "AAB"], expected: true, label: "Turn a corner" },
  ],
};

export default note;
