// Where a page sits in the app, worked out from its address. Plain functions, checked by scripts/check-path.ts.

export interface PathNode {
  label: string;
  /** The page of this node. Without it the node is only a name, such as "Study session". */
  to?: string;
  /** Another address that belongs to this node, when its pages do not start with `to`. */
  match?: string;
  /** Heading above this node in a menu. */
  group?: string;
  children?: PathNode[];
}

export interface Crumb {
  node: PathNode;
  /** Every page at the same level, including this one. */
  siblings: PathNode[];
  current: boolean;
}

const under = (path: string, base?: string) => !!base && (path === base || path.startsWith(`${base}/`));
const linked = (nodes: PathNode[] = []) => nodes.filter((n) => n.to);

/** The pages from the top of the app down to `path`. */
export function crumbsOf(path: string, roots: PathNode[]): Crumb[] {
  const out: Crumb[] = [];
  for (let level: PathNode[] | undefined = roots; level; ) {
    const node: PathNode | undefined = level.find((n) => under(path, n.to) || under(path, n.match));
    if (!node) break;
    // The menu already shows the top level, so its crumb needs no list of its own.
    out.push({ node, siblings: level === roots ? [] : linked(level), current: node.to === path });
    level = node.children;
  }
  return out;
}

/** The pages one level below the last crumb, when the path stops there. */
export const nextLevel = (crumbs: Crumb[]) => (crumbs.length > 1 ? linked(crumbs.at(-1)?.node.children) : []);

/** Pages whose name or group has every word that was typed. */
export function filterNodes(nodes: PathNode[], query: string): PathNode[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return nodes.filter((n) => words.every((w) => `${n.label} ${n.group ?? ''}`.toLowerCase().includes(w)));
}

/** Pages below Read and Plan get the bar. Track and Me have their own tabs and links back. */
export const hasPathBar = (path: string) => /^\/(read|plan)\/./.test(path);
