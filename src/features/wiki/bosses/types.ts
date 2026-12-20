/** Mirrors data/<lang>/bosses.json from dragon-traveler-data. */

import type { SkillTag } from '@/features/characters/types';

export type BossMode = 'weekly_battle' | 'guild_boss' | 'boss_challenge';

export interface BossSkill {
  name: string;
  /** Text with status effects referenced as `{slug}`. */
  description: string;
  cooldown: number | string;
  /** Skill icon name under assets/boss/skill/. */
  icon?: string;
  tags?: SkillTag[];
}

export interface BossReward {
  resource_slug: string;
  quantity: number;
}

export interface BossLevel {
  level: number;
  recommended_level?: number;
  first_clear_rewards?: BossReward[];
  /** The boss's power in this level's battle. */
  boss_power?: number;
  /** Its game battle (`battle/copy.json` id); TW-only entries have none. */
  battle_id?: number;
}

/** One run of a Boss Challenge event; recurring runs have no dates. */
export interface BossEvent {
  name: string;
  /** Server days, YYYY-MM-DD; an event ends on the morning of `end_date`. */
  start_date?: string;
  end_date?: string;
  /** Its game battle (`battle/copy.json` id); TW-only entries have none. */
  battle_id?: number;
}

export interface Boss {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  mode: BossMode;
  /** A Weekly Battle slot the game still lists as "Coming Soon". */
  upcoming?: boolean;
  description?: string;
  strategy?: string;
  /** The only faction a Weekly Battle boss accepts. */
  faction_slug?: string;
  /** Factions that deal bonus damage to a Boss Challenge boss. */
  bonus_factions?: string[];
  /** Character and skin a Boss Challenge boss is dressed as. */
  character_slug?: string;
  skin_slug?: string;
  skills: BossSkill[];
  rules?: string[];
  levels?: BossLevel[];
  endless_stage?: boolean;
  events?: BossEvent[];
  /** A Guild Boss's game battle (`battle/copy.json` id). */
  battle_id?: number;
  last_updated: number;
}
