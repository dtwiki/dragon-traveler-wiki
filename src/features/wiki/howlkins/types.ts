import type { Quality } from '@/types/quality';

export type HowlkinBasicStats = Record<string, number | string>;

export interface Howlkin {
  slug: string;
  name: string;
  quality: Quality;
  basic_stats: HowlkinBasicStats;
  passive_effects: string[];
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated?: number | null;
  /** Slugs in `item-sources.json` naming where this item comes from. */
  sources?: string[];
}

export interface HowlkinResourceCost {
  resource_slug: string;
  quantity: number;
}

/** Mirrors data/<lang>/howlkin-stars.json from dragon-traveler-data. */
export interface HowlkinStar {
  star: number;
  /** How much this star raises the howlkin's passive effects, a fraction (0.1 is 10%). */
  passive_bonus: number;
  description: string;
  /** The Dragon Nest area (1-9) this UR+ star opens for the howlkin's wyrms. */
  dragon_nest_area?: number;
  /** What the next star costs; absent on the last star. */
  upgrade?: {
    /** Shards of the howlkin itself. */
    shards: number;
    resources: HowlkinResourceCost[];
  };
}

export interface HowlkinLevel {
  level: number;
  /** What the next level costs; absent on the last level. */
  upgrade?: { resources: HowlkinResourceCost[] };
}

/** The stars, levels and shard rules every howlkin of one quality shares. */
export interface HowlkinStarTable {
  slug: string;
  name: string;
  quality: Quality;
  /** Shards that summon the howlkin. */
  shards_to_summon?: number;
  /** Shards a duplicate howlkin converts into. */
  duplicate_shards?: number;
  /** From `from_star` on, each shard can be dismantled into this resource. */
  shard_conversion?: HowlkinResourceCost & { from_star: number };
  stars: HowlkinStar[];
  levels?: HowlkinLevel[];
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated?: number;
}

export interface GoldenAllianceEffect {
  level: number;
  stats: string[];
}

export interface GoldenAlliance {
  slug: string;
  name: string;
  howlkins: string[];
  effects: GoldenAllianceEffect[];
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated?: number;
}
