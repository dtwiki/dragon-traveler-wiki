import { toDropRates, type DropRate } from './drop-rates.ts';
import type {
  MythicalSummon,
  MythicalSummonMilestone,
} from '@/features/wiki/banners/types';

export const WISHING_LILY = 'wishing_lily';
export const SUBSTITUTE_DOLL_FRAGMENT = '6_star_substitute_doll_fragment';
export const DIAMOND = 'diamond';

// The game states this in its UI text (txt_ShenhuaGacha_UI7); the config
// tables do not carry it.
export const WISHING_LILY_BONUS_MIN = 5;
export const WISHING_LILY_BONUS_MAX = 9;
export const GUARANTEED_WISHING_LILIES_PER_SUMMON =
  (WISHING_LILY_BONUS_MIN + WISHING_LILY_BONUS_MAX) / 2;

/** The game text says every 5 summons guarantee shards. */
export const GUARANTEE_INTERVAL = 5;

export interface MythicSummonRates {
  shardRates: DropRate[];
  guaranteedShardRates: DropRate[];
  /** Item drop rates by resource slug, in the game's order. */
  itemRates: Map<string, DropRate[]>;
  milestones: MythicalSummonMilestone[];
}

export function buildMythicSummonRates(
  summon: MythicalSummon,
): MythicSummonRates {
  const itemRates = new Map<string, DropRate[]>();
  for (const drop of summon.item_drops) {
    const rates = itemRates.get(drop.resource_slug) ?? [];
    rates.push(...toDropRates([drop]));
    itemRates.set(drop.resource_slug, rates);
  }
  return {
    shardRates: toDropRates(summon.shard_drops),
    guaranteedShardRates: toDropRates(summon.guaranteed_shard_drops),
    itemRates,
    milestones: [...summon.milestones].sort((a, b) => a.summons - b.summons),
  };
}

export function itemRatesFor(rates: MythicSummonRates, slug: string) {
  return rates.itemRates.get(slug) ?? [];
}
