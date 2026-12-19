import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "n-queens",
  pattern: "Row-by-row backtracking with column and diagonal sets",
  topics: ["Array", "Backtracking"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Apple", "Bloomberg", "Adobe"],
  gist: "One queen per row; for each row try each column that no earlier queen attacks. Three sets — columns, r − c, r + c — make the attack check O(1).",
  statement: `Set \`n\` queens on an \`n × n\` chessboard so that none can capture another: no shared row, column or diagonal.

Return every possible board, in any order. Write a board as a list of strings, with \`Q\` for a queen and \`.\` for a free square.`,
  constraints: ["1 ≤ n ≤ 9"],
  examples: [
    { input: "n = 4", output: '[[".Q..","...Q","Q...","..Q."],["..Q.","Q...","...Q",".Q.."]]', explain: "Exactly two ways to place four non-attacking queens; they are mirror images." },
    { input: "n = 1", output: '[["Q"]]' },
  ],
  predict: [
    { input: "n = 2", output: "[]", why: "Any two squares in a 2 × 2 board share a row, column or diagonal." },
    { input: "n = 3", output: "[]", why: "The middle square of row 1 is attacked by both corners of row 0, and the edges leave no room." },
    { input: "n = 8 — how many solutions?", output: "92", why: "The classic eight-queens count." },
  ],
  edgeCases: ["n = 1 → one board", "n = 2 and n = 3 → no solutions", "Board rows must be strings, not char arrays", "Forgetting to remove a queen from all three sets"],
  hints: [
    "Two queens can never share a row, so place exactly one queen per row, top to bottom.",
    "Every square on the same ↘ diagonal has the same r − c; every square on the same ↙ diagonal has the same r + c.",
    "Keep sets `cols`, `diag` (r − c) and `anti` (r + c). In row r, try each c not in any set: add to all three, place the queen, recurse to r + 1, then remove from all three.",
  ],
  approaches: [
    {
      name: "Backtracking with a board scan",
      idea: "Place one queen per row. Before placing at (r, c), scan upward: the same column, the up-left diagonal and the up-right diagonal. Only rows above r have queens, so those three scans are enough. O(n) per safety check.",
      complexity: { time: "O(n! · n)", space: "O(n²)", why: "Roughly n! placements survive the column constraint, each check costs O(n). The board is n × n." },
      code: `function solveNQueens(n: number): string[][] {
  const board: string[][] = Array.from({ length: n }, () => new Array<string>(n).fill("."));
  const result: string[][] = [];
  function safe(r: number, c: number): boolean {
    for (let i = r - 1; i >= 0; i--) if (board[i][c] === "Q") return false;
    for (let i = r - 1, j = c - 1; i >= 0 && j >= 0; i--, j--) if (board[i][j] === "Q") return false;
    for (let i = r - 1, j = c + 1; i >= 0 && j < n; i--, j++) if (board[i][j] === "Q") return false;
    return true;
  }
  function place(r: number): void {
    if (r === n) {
      result.push(board.map((row) => row.join("")));
      return;
    }
    for (let c = 0; c < n; c++) {
      if (!safe(r, c)) continue;
      board[r][c] = "Q";
      place(r + 1);
      board[r][c] = ".";
    }
  }
  place(0);
  return result;
}`,
    },
    {
      name: "Backtracking with column and diagonal sets",
      idea: "Same row-by-row search, but record which columns and diagonals are taken. A ↘ diagonal is identified by r − c, a ↙ diagonal by r + c. A square is safe when its column, r − c and r + c are all free: three O(1) lookups. Add all three on choose, remove all three on unchoose.",
      complexity: { time: "O(n!)", space: "O(n)", why: "The search tree is bounded by n · (n − 1) · … ≈ n!, now with O(1) checks. Sets and recursion are O(n); building each answer board costs O(n²)." },
      code: `function solveNQueens(n: number): string[][] {
  const result: string[][] = [];
  const queens: number[] = [];
  const cols = new Set<number>();
  const diag = new Set<number>();
  const anti = new Set<number>();
  function place(r: number): void {
    if (r === n) {
      result.push(queens.map((c) => ".".repeat(c) + "Q" + ".".repeat(n - c - 1)));
      return;
    }
    for (let c = 0; c < n; c++) {
      if (cols.has(c) || diag.has(r - c) || anti.has(r + c)) continue;
      cols.add(c);
      diag.add(r - c);
      anti.add(r + c);
      queens.push(c);
      place(r + 1);
      queens.pop();
      cols.delete(c);
      diag.delete(r - c);
      anti.delete(r + c);
    }
  }
  place(0);
  return result;
}`,
    },
  ],
  complexityTalk: `Placing one queen per row with distinct columns gives at most n! arrangements, and diagonal pruning cuts that sharply (n = 8 visits about 2,000 nodes to find 92 solutions). The usual answer is **O(n!)** time.

What separates candidates is the **diagonal identity**: on a ↘ diagonal r − c is constant, on a ↙ diagonal r + c is constant. That turns an O(n) scan into an O(1) set lookup. The strongest answer also mentions **bitmasks**: three integers for columns and the two diagonals, shifted by one each row, with \`available = ~(cols | d1 | d2) & ((1 << n) − 1)\` and \`lowest = available & −available\` to iterate free squares. Same O(n!), much smaller constant.`,
  interview: {
    script: `"Queens can't share a row, so I place exactly one per row, top to bottom, and backtrack. For row r I try each column c. A square is attacked if its column is taken, or its down-right diagonal, identified by r minus c, or its down-left diagonal, identified by r plus c. I keep three sets for those, so the check is O(1). If the square is free I add c, r minus c and r plus c to the sets, record the column, recurse to r plus 1, then remove all three. When r reaches n I build the board strings. The time is bounded by O(n factorial), and the extra space is O(n). A bitmask version does the same with three integers."`,
    keywords: [
      { term: "One queen per row", meaning: "Rows are the recursion levels — the row constraint is free." },
      { term: "r − c / r + c", meaning: "Constant along ↘ and ↙ diagonals respectively." },
      { term: "Constraint sets", meaning: "O(1) attack checks instead of scanning the board." },
      { term: "Bitmask N-Queens", meaning: "Three ints, lowest-bit iteration — the fastest known simple solver." },
    ],
    bonus: ["Explain why r − c can be negative and why that's fine in a Set (offset by n − 1 for an array).", "Mention the bitmask version.", "Mention symmetry: search half the first row and mirror (careful with odd n)."],
    mistakes: ["Removing from only some of the three sets on backtrack", "Mixing up r − c and r + c", "Returning char arrays instead of strings", "Checking rows below r (they're empty, wasted work)"],
    followUps: [
      { q: "Only count the solutions (N-Queens II)?", a: "Same search, increment a counter at r === n instead of building boards. The bitmask version is the standard fast answer." },
      { q: "Sudoku solver?", a: "Same pattern: pick an empty cell, try digits not in its row/column/box sets, recurse, undo. Choosing the cell with the fewest options first prunes hard." },
    ],
  },
  starter: `function solveNQueens(n: number): string[][] {

}`,
  tests: [
    { args: [4], expected: [[".Q..", "...Q", "Q...", "..Q."], ["..Q.", "Q...", "...Q", ".Q.."]] },
    { args: [1], expected: [["Q"]], label: "n = 1" },
    { args: [2], expected: [], label: "n = 2 has no solution" },
    { args: [3], expected: [], label: "n = 3 has no solution" },
    {
      args: [6],
      expected: [
        [".Q....", "...Q..", ".....Q", "Q.....", "..Q...", "....Q."],
        ["..Q...", ".....Q", ".Q....", "....Q.", "Q.....", "...Q.."],
        ["...Q..", "Q.....", "....Q.", ".Q....", ".....Q", "..Q..."],
        ["....Q.", "..Q...", "Q.....", ".....Q", "...Q..", ".Q...."],
      ],
    },
  ],
};

export default note;
