import type { FactionSlug } from '@/types/faction';
import type { Quality } from '@/types/quality';

export type WyrmspellType = 'Breach' | 'Refuge' | 'Wildcry' | "Dragon's Call";

export interface WyrmspellQuality {
  quality: Quality;
  effect: string;
  child_effect?: string | null;
}

export interface Wyrmspell {
  slug: string;
  name: string;
  type: WyrmspellType;
  qualities: WyrmspellQuality[];
  exclusive_faction: FactionSlug | null;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
  /** Slugs in `item-sources.json` naming where this item comes from. */
  sources?: string[];
}

/** Returns the highest quality entry (last in the array, which is ordered weakest→strongest). */
export function getMaxQuality(wyrmspell: Wyrmspell): WyrmspellQuality | null {
  return wyrmspell.qualities.length > 0
    ? wyrmspell.qualities[wyrmspell.qualities.length - 1]
    : null;
}

/** Mirrors data/<lang>/star-charts.json from dragon-traveler-data. */
export interface StarChartWyrmspell {
  /** Slot 1–12 around the chart. */
  position: number;
  /** Null while the slot's wyrmspell is unreleased; the game shows it locked. */
  wyrmspell_slug?: string | null;
}

export interface StarChartStat {
  stat: string;
  value: number;
  percent: boolean;
}

/** Reached when the chart's Fringe Magic total `stars`; `stats` are the tier's totals. */
export interface FringeResonanceTier {
  stars: number;
  requirement: string;
  stats: StarChartStat[];
  /** Fraction by which the tier raises the Master Magic's base 25% inlay effect. */
  master_inlay_bonus?: number | null;
}

/** Reached when the chart's Master Magic has `stars` stars. */
export interface MasterResonanceTier {
  stars: number;
  requirement: string;
  /** Fraction by which the tier raises the chart's Fringe Magic resonance effects. */
  fringe_resonance_bonus: number;
}

/** A Magical Star Chart. The game names no chart, so every `name` is the feature's. */
export interface StarChart {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  /** The chart's background tint. */
  color?: string | null;
  fringe_wyrmspells: StarChartWyrmspell[];
  master_wyrmspell?: string | null;
  fringe_resonance: FringeResonanceTier[];
  master_resonance?: MasterResonanceTier[];
  last_updated: number;
}
