/** Mirrors data/<lang>/banners.json from dragon-traveler-data. */

export type BannerKind =
  'limited' | 'featured_return' | 'wyrmspell' | 'mythical';

export interface Banner {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  kind: BannerKind;
  /** Server days, YYYY-MM-DD; a banner ends on the morning of `end_date`. */
  start_date: string;
  end_date: string;
  /** Featured character of a limited or featured return banner. */
  character_slug?: string;
  /** Featured wyrmspells of a wyrmspell banner, one per type. */
  wyrmspells?: string[];
  /** SSR EX characters a Mythical Summon banner lets the player choose from. */
  characters?: string[];
  /** Poster image name; reruns share a poster. */
  poster?: string;
  last_updated: number;
}

/** A drop of the chosen character's shards; `chance` is percent. */
export interface MythicalSummonShardDrop {
  quantity: number;
  chance: number;
}

export interface MythicalSummonItemDrop extends MythicalSummonShardDrop {
  resource_slug: string;
}

export interface MythicalSummonMilestone {
  /** Summons in one event that earn the reward. */
  summons: number;
  /** Shards of the chosen character. */
  shards: number;
}

/**
 * Mirrors data/<lang>/mythical-summon.json: the drop tables every Mythical
 * Summon banner uses. A summon drops one of `shard_drops` or `item_drops`; every
 * 5th summon draws from `guaranteed_shard_drops` instead.
 */
export interface MythicalSummon {
  name: string;
  slug: string;
  cost?: { resource_slug: string; quantity: number };
  shard_drops: MythicalSummonShardDrop[];
  item_drops: MythicalSummonItemDrop[];
  guaranteed_shard_drops: MythicalSummonShardDrop[];
  milestones: MythicalSummonMilestone[];
  last_updated: number;
}
