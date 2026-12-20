import type { Quality } from '@/types/quality';
import type { FactionSlug } from '@/types/faction';
import type { Stat } from '@/types/stat';
import type { BattleEnemy, BattleWyrm } from '../battles/types.ts';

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
  /** The faction that favours this gift; absent when no faction favours it. */
  faction_slug?: FactionSlug;
}

/** `points` is the cumulative affection needed to reach `level`. */
export interface AffectionLevel extends AffectionEntryBase {
  level: number;
  points: number;
}

/** A total-affection level; `points` is the cumulative total affection needed. */
export interface AffectionBonus extends AffectionLevel {
  stats: Stat[];
}

export interface HeartTrialItem {
  resource_slug: string;
  quantity: number;
}

/** Shards a repeat clear or sweep drops; the chance rises to `boosted_chance` at high affection. */
export interface HeartTrialShards {
  quantity: number;
  chance: number;
  boosted_chance: number;
}

/** A difficulty's level and rewards for characters of one quality. */
export interface HeartTrialQuality {
  quality: Quality;
  sweepable: boolean;
  recommended_level?: number;
  first_clear_items?: HeartTrialItem[];
  /** A count of the character's own shards. */
  first_clear_shards?: number;
  repeat_items?: HeartTrialItem[];
  repeat_shards?: HeartTrialShards;
}

export interface HeartTrial extends AffectionEntryBase {
  difficulty: number;
  /** The character affection level that unlocks this difficulty. */
  unlock_level: number;
  /** Affection points the first clear gives. */
  affection_points: number;
  qualities: HeartTrialQuality[];
  /** Slugs of the characters with a battle at this difficulty. */
  characters: string[];
}

export interface HeartTrialBattle {
  difficulty: number;
  /** Its game battle (`battle/copy.json` id); TW-only entries have none. */
  battle_id?: number;
  enemies: BattleEnemy[];
  wyrm?: BattleWyrm;
}

/** One character's Heart Trial battles; `slug` is the character slug. */
export interface HeartTrialBattleSet extends AffectionEntryBase {
  battles: HeartTrialBattle[];
}
