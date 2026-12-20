import type { FactionSlug } from '@/types/faction';
import type { BattleEnemy, BattleWyrm } from '../battles/types.ts';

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

/** The battle one player team fights on a boss floor; mirrors data/<lang>/trial-battles.json. */
export interface TrialTeam {
  /** Its game battle (`battle/copy.json` id); TW-only entries have none. */
  battle_id?: number;
  /** Total power of the enemies, without the enemy wyrm. */
  power: number;
  /** Only on the last floor of each area. */
  enemies?: BattleEnemy[];
  wyrm?: BattleWyrm;
}

/** A boss floor, numbered across the whole trial. */
export interface TrialFloor {
  floor: number;
  /** The boss's battle effect. */
  effect?: string;
  teams: TrialTeam[];
}

/** The boss floors of one area, in the order of the trial's `areas`. */
export interface TrialBattleArea {
  name: string;
  floors: TrialFloor[];
}

/** The boss floors of one trial; `slug` is the trial slug. */
export interface TrialBattleSet {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  floor_count: number;
  areas: TrialBattleArea[];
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
