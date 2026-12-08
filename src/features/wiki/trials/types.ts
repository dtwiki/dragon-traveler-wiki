import type { FactionSlug } from '@/types/faction';

export type Weekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

/** A modifier of a trial area: a faction lock on the team, or a battle modifier. */
export interface TrialFate {
  name?: string;
  kind: 'faction_lock' | 'modifier';
  effect: string;
  faction_slug?: FactionSlug;
  icon?: string;
}

export interface TrialArea {
  name: string;
  description?: string;
  fates?: TrialFate[];
}

/** Wyrmbone Ruins (`ruins`) or a faction Trial (`trial`). */
export interface Trial {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  kind: 'ruins' | 'trial';
  faction_slug?: FactionSlug;
  /** Weekdays a Trial opens; Wyrmbone Ruins has none and is always open. */
  open_days?: Weekday[];
  icon?: string;
  areas: TrialArea[];
  last_updated?: number;
}

export interface RiftWeather {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  effect: string;
  /** The faction the weather boosts; none for a weather without effect. */
  faction_slug?: FactionSlug;
  icon?: string;
  last_updated?: number;
}

export interface RiftSeason {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  season: number;
  start_date: string;
  end_date: string;
  last_updated?: number;
}
