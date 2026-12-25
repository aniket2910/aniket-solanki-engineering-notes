import type { ProblemNote } from "../../types.ts";

const note: ProblemNote = {
  slug: "flood-fill",
  pattern: "Grid BFS/DFS from one cell over same-colour 4-neighbours",
  topics: ["Array", "Depth-First Search", "Breadth-First Search", "Matrix"],
  companies: ["Amazon", "Google", "Microsoft", "Meta", "Bloomberg"],
  gist: "The paint-bucket tool: starting at one pixel, recolour every pixel connected to it (up/down/left/right) that has the same original colour. It is the entry point to every grid BFS/DFS problem.",
  statement: `Think of the paint-bucket tool. \`image\` is a grid of colour numbers, and you click the pixel at row \`sr\`, column \`sc\` with the colour \`color\`.

The clicked pixel is repainted, together with every pixel you can reach from it through **up, down, left and right** steps that stay on its **original colour**. Return the grid afterwards.`,
  constraints: ["m == image.length, n == image[i].length", "1 ≤ m, n ≤ 50", "0 ≤ image[i][j], color < 2¹⁶", "0 ≤ sr < m, 0 ≤ sc < n"],
  examples: [
    {
      input: "image = [[1,1,1],[1,1,0],[1,0,1]], sr = 1, sc = 1, color = 2",
      output: "[[2,2,2],[2,2,0],[2,0,1]]",
      explain: "All 1s connected to the centre turn into 2. The bottom-right 1 is only connected diagonally, so it stays.",
    },
    {
      input: "image = [[0,0,0],[0,0,0]], sr = 0, sc = 0, color = 0",
      output: "[[0,0,0],[0,0,0]]",
      explain: "The start pixel already has the new colour, so nothing changes.",
    },
  ],
  predict: [
    { input: "image = [[5]], sr = 0, sc = 0, color = 9", output: "[[9]]", why: "A single pixel just gets the new colour." },
    { input: "image = [[1,0],[0,1]], sr = 0, sc = 0, color = 3", output: "[[3,0],[0,1]]", why: "The other 1 touches only diagonally, which does not count." },
    { input: "image = [[2,2],[2,2]], sr = 1, sc = 0, color = 2", output: "[[2,2],[2,2]]", why: "Old colour equals new colour: return right away. Without that check, a visited-less DFS loops forever." },
  ],
  edgeCases: [
    "New colour equals the original colour (must return early, or recursion never stops)",
    "1 x 1 image",
    "Diagonal neighbours do not count",
    "Region touches the image border (bounds checks)",
    "The whole image is one colour (recursion depth up to m · n = 2500)",
  ],
  hints: [
    "Think of each pixel as a node and each up/down/left/right pair as an edge. What graph walk visits everything connected to the start?",
    "You need the start pixel's original colour before you change anything. And how will you avoid revisiting a pixel you already painted?",
    "Save `old = image[sr][sc]`. If `old === color`, return. Otherwise DFS (or BFS): paint the cell, then visit the 4 neighbours that are in bounds and still equal `old`. Painting the cell is what marks it visited.",
  ],
  approaches: [
    {
      name: "DFS (recursive)",
      idea: "Remember the original colour. If it already equals the new colour, return the image unchanged. Otherwise recurse: if a cell is out of bounds or not the original colour, stop; else paint it and recurse into its 4 neighbours. Painting doubles as the visited mark, because a painted cell no longer matches the original colour.",
      complexity: {
        time: "O(m · n)",
        space: "O(m · n)",
        why: "Each pixel is painted at most once and checks 4 neighbours. The recursion stack can hold every pixel when the whole image is one region.",
      },
      code: `function floodFill(image: number[][], sr: number, sc: number, color: number): number[][] {
  const old = image[sr][sc];
  if (old === color) return image; // otherwise we would revisit forever
  const m = image.length;
  const n = image[0].length;

  const dfs = (r: number, c: number): void => {
    if (r < 0 || r >= m || c < 0 || c >= n) return;
    if (image[r][c] !== old) return;
    image[r][c] = color; // paint = mark visited
    dfs(r + 1, c);
    dfs(r - 1, c);
    dfs(r, c + 1);
    dfs(r, c - 1);
  };

  dfs(sr, sc);
  return image;
}`,
    },
    {
      name: "BFS (iterative queue)",
      idea: "Same idea without recursion. Paint the start cell and queue it. Pop cells one by one; for each in-bounds neighbour that still has the original colour, paint it when you push it (so it is never queued twice). Use a head index instead of shift() so popping stays O(1).",
      complexity: {
        time: "O(m · n)",
        space: "O(m · n)",
        why: "Each pixel enters the queue at most once. In the worst case the queue holds a large share of the grid.",
      },
      code: `function floodFill(image: number[][], sr: number, sc: number, color: number): number[][] {
  const old = image[sr][sc];
  if (old === color) return image;
  const m = image.length;
  const n = image[0].length;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  const queue: [number, number][] = [[sr, sc]];
  image[sr][sc] = color;
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < m && nc >= 0 && nc < n && image[nr][nc] === old) {
        image[nr][nc] = color; // paint on push
        queue.push([nr, nc]);
      }
    }
  }
  return image;
}`,
    },
  ],
  complexityTalk: `Every pixel is touched at most once and looks at 4 neighbours, so the time is **O(m · n)**. You can't do better, because in the worst case every pixel has to change.

The space is the walk's bookkeeping. **Recursive DFS** uses the call stack, which can be m · n deep when the image is one big region. At 50 x 50 = 2500 that is fine in JavaScript. On a bigger grid (say 10⁶ pixels), recursion would overflow the stack, so you'd switch to **BFS or an explicit stack**.

No separate visited array is needed: painting a pixel changes its colour away from \`old\`, so it can never match again. That trick only works because of the **early return when old === color**. Without it, a painted pixel still matches, and the walk never ends.`,
  interview: {
    script: `"I'll treat the grid as a graph where each pixel connects to its 4 neighbours. First I save the starting pixel's original colour. If it already equals the new colour, I return the image as is. Otherwise the recursion would never stop, because painted pixels would still match. Then I DFS from the start: if the cell is out of bounds or not the original colour, stop; otherwise paint it and recurse in 4 directions. Painting doubles as my visited mark, so I don't need an extra array. Time is O(m · n), because each pixel is painted once. Space is O(m · n) for the recursion stack in the worst case. For a much larger image I'd use BFS with a queue to avoid stack overflow."`,
    keywords: [
      { term: "Implicit graph", meaning: "The grid is the graph. Neighbours are computed from (r, c), never stored." },
      { term: "4-directional connectivity", meaning: "Up, down, left, right only. Diagonals need 8 directions." },
      { term: "In-place visited marking", meaning: "Changing the cell's value marks it visited, so no extra visited set is needed." },
      { term: "Connected component", meaning: "The region being filled: every cell reachable from the start through same-colour cells." },
    ],
    bonus: [
      "Point out the old === color early return before the interviewer asks.",
      "Offer both DFS and BFS, and say when recursion depth becomes a risk.",
      "Use a `dirs` array so the 4-direction logic is written once.",
      "Mention this is the same template as Number of Islands, Max Area of Island and Rotting Oranges.",
    ],
    mistakes: [
      "Missing the old === color check (infinite recursion / stack overflow)",
      "Reading the original colour after painting the start cell",
      "Checking bounds after indexing image[r][c] (reads undefined on row -1)",
      "Including diagonal neighbours",
      "Using queue.shift() in BFS (O(n) per pop)",
    ],
    followUps: [
      { q: "Don't modify the input?", a: "Copy the image first (image.map(row => [...row])) and fill the copy. Same complexity, plus O(m · n) for the copy." },
      { q: "Fill 8-directionally?", a: "Add the 4 diagonal offsets to dirs. Nothing else changes." },
      { q: "How many separate regions does the image have?", a: "Loop over every cell; each time you find an unfilled one, flood fill from it and count +1. That is Number of Islands." },
      { q: "The image is huge (10⁶+ pixels)?", a: "Use iterative BFS or an explicit stack instead of recursion to avoid stack overflow; scanline fill can cut overhead further." },
    ],
  },
  starter: `function floodFill(image: number[][], sr: number, sc: number, color: number): number[][] {

}`,
  tests: [
    { args: [[[1, 1, 1], [1, 1, 0], [1, 0, 1]], 1, 1, 2], expected: [[2, 2, 2], [2, 2, 0], [2, 0, 1]] },
    { args: [[[0, 0, 0], [0, 0, 0]], 0, 0, 0], expected: [[0, 0, 0], [0, 0, 0]], label: "Same colour, no change" },
    { args: [[[5]], 0, 0, 9], expected: [[9]], label: "Single pixel" },
    { args: [[[1, 0], [0, 1]], 0, 0, 3], expected: [[3, 0], [0, 1]], label: "Diagonals don't count" },
    { args: [[[0, 0, 0], [0, 1, 1]], 1, 1, 1], expected: [[0, 0, 0], [0, 1, 1]], label: "Start already the new colour" },
    { args: [[[0, 0, 0], [0, 1, 0], [0, 0, 0]], 0, 0, 7], expected: [[7, 7, 7], [7, 1, 7], [7, 7, 7]], label: "Fill around an island" },
  ],
};

export default note;
