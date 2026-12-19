import { isDue } from './progress/actions';
import type { ItemProgress } from './progress/types';

export type PageStatus = { key: 'due' | 'revised' | 'solved' | 'new'; label: string };

export function statusOf(p: ItemProgress | undefined): PageStatus {
  if (isDue(p)) return { key: 'due', label: 'Due' };
  if (p?.reviews) return { key: 'revised', label: 'Revised' };
  if (p?.solved) return { key: 'solved', label: 'Solved' };
  return { key: 'new', label: '' };
}
