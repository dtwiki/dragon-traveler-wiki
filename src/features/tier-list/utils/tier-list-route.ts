import { getSavedBuilderItemKey } from '@/features/builders/saved-builder-item';
import { getCommunityRoutePath } from '@/features/community/route';
import type { TierList } from '@/features/tier-list/types';

export function getTierListRoutePath(
  tierList: Pick<TierList, 'name' | 'community'>,
): string {
  return getCommunityRoutePath('/tier-list', tierList);
}

export const SAVED_TIER_LISTS_PATH = '/tier-list?mode=saved';

export function getSavedTierListRoutePath(tierList: Pick<TierList, 'name'>) {
  return `/tier-list/saved/${getSavedBuilderItemKey(tierList.name)}`;
}
