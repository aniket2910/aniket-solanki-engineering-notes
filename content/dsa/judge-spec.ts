// The shape of a DSA problem's judge: how note test cases become real calls.
// The judge that runs them lives in the app (src/features/dsa/runner).

export type ArgKind = "value" | "list" | "tree" | "graph";

/** Turns the parsed test arguments into the real call arguments. */
export type Prepare =
  | "args" // each arg converted by `args[i]`
  | "cycleList" // [values, pos] → head of a list whose tail links back to index pos
  | "intersection" // [intersectVal, listA, listB, skipA, skipB] → [headA, headB]
  | "treeNodes" // [rootArray, pVal, qVal] → [root, nodeP, nodeQ]
  | "spread" // variadic: sum(1, 2, 3)
  | "guessGame" // [n, pick] → [n], with LeetCode's guess(num) API answering for `pick`
  | "badVersion"; // [n, bad] → [n], with isBadVersion(v) true from `bad` on

export type Returns =
  | "value"
  | "list"
  | "tree"
  | "nodeVal" // a node → its val (or null)
  | "nextPointers" // perfect-tree next pointers → [1,#,2,3,#]
  | "graph" // clone graph: adjacency list, checked to be a real copy
  | { inplace: number } // void function: grade the mutated argument
  | { inplacePrefix: number }; // returns k: grade the first k items of the argument

export type Compare =
  | "exact"
  | "unordered" // any order of the outer array
  | "unorderedDeep" // any order inside each inner array too
  | "anyOf" // expected is a list of acceptable answers
  | "topoOrder" // any valid topological order of (n, adj)
  | "reorganized"; // any rearrangement with no two equal neighbours ("" when impossible)

export type Test = { args: unknown[]; expected: unknown; label?: string };

export type JudgeSpec = {
  kind?: "function" | "class";
  entry: string;
  prepare?: Prepare;
  args?: readonly ArgKind[];
  returns?: Returns;
  compare?: Compare;
  /** Tests that replace the ones parsed from the note (for prose-only or design-style tests). */
  tests?: Test[];
};
