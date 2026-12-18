import type { Quality } from '@/types/quality';

export type RelicType =
  | 'Sanctuary Relic'
  | 'Legendary Ritual Vessel'
  | 'Fated Relic'
  | 'Symbol of Theocracy';

export interface OracleScrollRef {
  name: string;
  /** Canonical, locale-invariant identifier for the oracle scroll grouping. */
  slug: string;
}

/** A stat a relic raises: `base` at category level 1, plus `per_level` per level. */
export interface RelicStat {
  stat: string;
  base: number;
  per_level: number;
  percent: boolean;
  /** The attribute id (a.db `Attr`) the stat raises. */
  attr?: number;
}

/** A stat a relic raises for Luminaries of one class. */
export interface RelicClassBonus extends RelicStat {
  character_class: string;
}

export interface Relic {
  slug: string;
  name: string;
  oracle_scroll?: OracleScrollRef | null;
  lore: string;
  /** The enUS type in every locale: the key for icons, colours and filters. */
  type: RelicType;
  /** The type's localized name, for display. */
  type_name?: string;
  quality: Quality;
  /** Scroll slot (1-9) the relic fits. */
  slot?: number;
  /** Category exp the relic gives when consumed. */
  exp?: number;
  stats?: RelicStat[];
  class_bonus?: RelicClassBonus[];
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated?: number;
  /** Slugs in `item-sources.json` naming where this item comes from. */
  sources?: string[];
}

export interface OracleScrollQuest {
  name: string;
  requirement: string;
  unlock: string;
}

export interface OracleScrollStarLevel {
  stars: number;
  /** Red stars follow the six gold ones. */
  red: boolean;
  stat_multiplier: number;
  rift_points: number;
  /** Copies spent to reach the next star; null at the top. */
  copies_to_next?: number | null;
}

export interface OracleScrollCategoryLevel {
  level: number;
  /** Exp to the next level; null at the top. */
  exp_to_next?: number | null;
}

export interface OracleScrollRiftBonus {
  score: number;
  bonus: number;
}

export interface OracleScroll {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  /** The goddess the scroll belongs to. */
  character_slug?: string;
  open_date?: string;
  /** Temporal Rift period the scroll is current in. */
  rift_season?: number;
  quests: OracleScrollQuest[];
  star_levels: OracleScrollStarLevel[];
  category_levels: OracleScrollCategoryLevel[];
  rift_bonus: OracleScrollRiftBonus[];
  last_updated?: number;
}
