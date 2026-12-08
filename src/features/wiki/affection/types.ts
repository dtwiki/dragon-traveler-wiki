import type { FactionSlug } from '@/types/faction';

interface AffectionEntryBase {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
}

export type AffectionRewardKind = 'avatar' | 'date' | 'item' | 'perk';

export interface AffectionReward {
  level: number;
  kind: AffectionRewardKind;
  avatar_slug?: string;
  date_slug?: string;
  resource_slug?: string;
  quantity?: number;
  description?: string;
}

/** One character's affection rewards; `slug` is the character slug. */
export interface AffectionRewardTrack extends AffectionEntryBase {
  rewards: AffectionReward[];
}

export interface AffectionGift extends AffectionEntryBase {
  resource_slug: string;
  points: number;
  /** The faction that favours this gift; absent when every faction does. */
  faction_slug?: FactionSlug;
}

/** `points` is the cumulative affection needed to reach `level`. */
export interface AffectionLevel extends AffectionEntryBase {
  level: number;
  points: number;
}

export interface AffectionBonusStat {
  stat: string;
  value: number;
  percent: boolean;
}

/** A total-affection level; `points` is the cumulative total affection needed. */
export interface AffectionBonus extends AffectionLevel {
  stats: AffectionBonusStat[];
}
