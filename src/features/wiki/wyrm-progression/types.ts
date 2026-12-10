import type { FactionSlug } from '@/types/faction';

interface ProgressionEntryBase {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
}

export interface ProgressionStat {
  stat: string;
  value: number;
  percent: boolean;
}

export interface ProgressionResource {
  resource_slug: string;
  quantity: number;
}

/** Resources a rank gives once `exp` of its EXP is filled. */
export interface StellarReward {
  exp: number;
  resources: ProgressionResource[];
}

/** One stat track of a rank: `levels` levels, each adding `stats` for `cost`. */
export interface StellarUpgrade {
  name: string;
  levels: number;
  stats: ProgressionStat[];
  cost: ProgressionResource[];
}

/** `stats` is the running bonus that advancing to the rank grants. */
export interface StellarRank {
  rank: number;
  required_stars: number;
  exp: number;
  stats: ProgressionStat[];
  rewards: StellarReward[];
  upgrades: StellarUpgrade[];
}

export interface StellarTier extends ProgressionEntryBase {
  tier: number;
  ranks: StellarRank[];
}

/**
 * `cost` is what reaching the level costs. Core levels set `faction_level_cap`;
 * faction levels need the core at `core_level` and the track's Wyrm at
 * `wyrm_star` (counted across all phases, like Wyrm star upgrades).
 */
export interface CrownLevel {
  level: number;
  stats: ProgressionStat[];
  cost?: ProgressionResource[];
  faction_level_cap?: number;
  core_level?: number;
  wyrm_star?: number;
}

/** A faction skill; it unlocks at the first of `levels` and levels up at the rest. */
export interface CrownSkill {
  name: string;
  description: string;
  levels: number[];
}

/** The Dragon Crown core (`dragon_crown`) or one faction's track. */
export interface CrownTrack extends ProgressionEntryBase {
  faction_slug?: FactionSlug;
  wyrm_slug?: string;
  substitutes?: string[];
  levels: CrownLevel[];
  skills?: CrownSkill[];
}
