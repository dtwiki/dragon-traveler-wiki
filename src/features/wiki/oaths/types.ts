import type { CharacterClass } from '@/features/characters/types';
import type { FactionSlug } from '@/types/faction';

interface OathEntryBase {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
}

export interface OathStat {
  stat: string;
  value: number;
  percent: boolean;
}

/** A class or faction Oath. */
export interface Oath extends OathEntryBase {
  kind: 'class' | 'faction';
  class_slug?: CharacterClass;
  faction_slug?: FactionSlug;
  icon?: string;
  /** The resource that levels this Oath up. */
  rune_slug?: string;
  unlock?: string;
  /** Flat stats granted per point of Oath Value. */
  value_stats: OathStat[];
  /** Fraction of `value_stats` that Luminaries outside the class or faction get. */
  others_share: number;
}

/** An Oath rating, reached at `min_value` Oath Value; `max_value` is exclusive. */
export interface OathRating extends OathEntryBase {
  min_value: number;
  max_value?: number;
  description: string;
  stats: OathStat[];
  icon?: string;
}

/** An Oath level shared by every Oath; the costs are to level up from it. */
export interface OathLevel extends OathEntryBase {
  level: number;
  slots: number;
  /** A fraction. */
  value_bonus: number;
  runes: number;
  gold: number;
}

export interface OathAdvancementExp {
  flat?: number;
  percent?: number;
}

/** An Oath Advanced stat level: every stat's total and the EXP to advance past it. */
export interface OathAdvancement extends OathEntryBase {
  level: number;
  min_other_stat_level: number;
  stats: OathStat[];
  class_exp: OathAdvancementExp;
  faction_exp: OathAdvancementExp;
}

export interface OathValue {
  /** The game's star level: 1 to 6, then Purple 1 to 6, Red 1 to 6 and Legendary. */
  stars: number;
  /** Divine Awakening level. */
  awakening?: number;
  value: number;
}

/** The Oath Values of one Luminary quality; `name` is the quality. */
export interface OathValueTable extends OathEntryBase {
  values: OathValue[];
}
