import type { Quality } from '@/constants/quality';

/** Mirrors data/<lang>/runestones.json and runestone-summons.json from dragon-traveler-data. */

export interface RunestoneResource {
  resource_slug: string;
  quantity: number;
}

export interface RunestoneAffix {
  stat: string;
  values: { grade: number; value: number }[];
}

export interface RunestoneTier {
  tier: number;
  name: string;
  quality: Quality;
  stars?: number;
  icon?: string;
  /** The tier's worth in tier 1 runestones. */
  value: number;
  /** Flat stats of the Strength, Intellect, Agility and Versatility types. */
  stats?: { stat: string; value: number }[];
  /** Haste and Potent's artifact bonus, a fraction (0.06 is 6%). */
  artifact_bonus?: number;
  /** The "+" forge mutation: the type's artifact bonus instead of the flat stat. */
  mutation?: { name: string; artifact_bonus: number };
  affixes?: RunestoneAffix[];
  /** Forging this tier from the tier below; `consumes` counts the forged one too. */
  forge?: {
    consumes: number;
    slots_required?: number;
    resources?: RunestoneResource[];
  };
  /** Dismantle return; `runestones` are of the tier below. */
  dismantle?: { runestones?: number; resources?: RunestoneResource[] };
}

export interface Runestone {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  icon?: string;
  /** What the type's artifact bonus improves. */
  bonus: string;
  tiers: RunestoneTier[];
  last_updated: number;
  /** Slugs in `item-sources.json` naming where this item comes from. */
  sources?: string[];
}

export interface RunestoneSummonOdds {
  reward: string;
  /** Percent. */
  chance: number;
  runestone_tier?: number;
  resource_slug?: string;
}

export interface RunestoneSummonLevel {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  level: number;
  /** Runestone slots and draws at this level needed to level the pool up. */
  slots_required: number;
  draws_required: number;
  odds: RunestoneSummonOdds[];
  last_updated: number;
}
