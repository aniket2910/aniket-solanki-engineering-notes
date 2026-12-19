import type { IconName } from '@/design-system/icons';

export type CatalogGroup = 'Clients & edge' | 'Compute' | 'Data' | 'Messaging' | 'Platform' | 'External';

/** A component you can place on the board. Doubles as a revision card in the inspector. */
export interface CatalogItem {
  label: string;
  icon: IconName;
  group: CatalogGroup;
  blurb: string;
  useWhen: string[];
  watchOut: string[];
}

export type Catalog = Record<string, CatalogItem>;
