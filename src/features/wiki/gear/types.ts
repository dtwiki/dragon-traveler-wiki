import type { Quality } from '@/types/quality';

export type GearType =
  'Headgear' | 'Chestplate' | 'Bracers' | 'Boots' | 'Weapon' | 'Accessory';

export interface GearSetBonus {
  quantity: number;
  description: string;
  /** The bonus as attribute ids (a.db `Attr`) and values. */
  attrs?: { attr: number; value: number }[];
}

export interface GearSet {
  slug: string;
  name: string;
  set_bonus?: GearSetBonus;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated?: number;
}

export interface Gear {
  slug: string;
  name: string;
  /** Slug in gear-sets.json; null for plain gear, which belongs to no set. */
  set: string | null;
  type: GearType;
  quality: Quality;
  lore: string;
  stats: Record<string, string | number>;
  set_bonus?: GearSetBonus;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated?: number;
  /** Slugs in `item-sources.json` naming where this item comes from. */
  sources?: string[];
}

/** Mirrors data/<lang>/gear-resonance.json from dragon-traveler-data. */
export interface GearResonanceLevel {
  slug: string;
  name: string;
  level: number;
  /** The gear tier every equipped piece must reach to activate this level. */
  requirement: string;
  /** Tier badge, named by this field under `gear_resonance/`. */
  icon?: string;
  /** Flat stats the level gives, keyed by canonical stat key (ATK, HP, PDEF, MDEF). */
  stats: Record<string, number>;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated?: number;
}
