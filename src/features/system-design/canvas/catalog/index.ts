import { computeComponents } from './groups/compute';
import { dataComponents } from './groups/data';
import { edgeComponents } from './groups/edge';
import { messagingComponents } from './groups/messaging';
import { platformComponents } from './groups/platform';
import type { Catalog, CatalogItem } from './types';

export type { CatalogItem, CatalogGroup } from './types';

/** Registry of every placeable component. Add a kind by adding it to one of the group files. */
export const catalog: Catalog = {
  ...edgeComponents,
  ...computeComponents,
  ...dataComponents,
  ...messagingComponents,
  ...platformComponents,
};

const fallback: CatalogItem = {
  label: 'Unknown',
  icon: 'cube',
  group: 'Compute',
  blurb: 'Unknown component kind — add it to src/features/canvas/catalog/groups.',
  useWhen: [],
  watchOut: [],
};

export const getCatalogItem = (kind: string): CatalogItem => catalog[kind] ?? fallback;

export interface CatalogEntry {
  kind: string;
  item: CatalogItem;
}

/** Catalog grouped for the library panel, in a stable order. */
export const catalogByGroup: [string, CatalogEntry[]][] = (() => {
  const groups = new Map<string, CatalogEntry[]>();
  for (const [kind, item] of Object.entries(catalog)) {
    groups.set(item.group, [...(groups.get(item.group) ?? []), { kind, item }]);
  }
  return [...groups];
})();
