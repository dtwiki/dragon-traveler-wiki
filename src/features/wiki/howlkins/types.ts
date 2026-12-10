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

/** Mirrors data/<lang>/howlkin-stars.json from dragon-traveler-data. */
export interface HowlkinStar {
  star: number;
  /** How much this star raises the howlkin's passive effects, a fraction (0.1 is 10%). */
  passive_bonus: number;
  description: string;
  /** What the next star costs; absent on the last star. */
  upgrade?: {
    /** Shards of the howlkin itself. */
    shards: number;
    resources: { resource_slug: string; quantity: number }[];
  };
}

/** The star table every howlkin of one quality shares. */
export interface HowlkinStarTable {
  slug: string;
  name: string;
  quality: Quality;
  stars: HowlkinStar[];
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
