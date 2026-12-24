/** Mirrors data/<lang>/main-story.json from dragon-traveler-data. */

import type { BattleEnemy } from '../battles/types.ts';
import type { BossReward } from '../bosses/types.ts';

/** The battle one player team fights; `enemies` only on stages with lineups. */
export interface StoryTeam {
  /** Its game battle (`battle/copy.json` id); TW-only entries have none. */
  battle_id?: number;
  power: number;
  enemies?: BattleEnemy[];
}

/** A stage reward that is not a resource; a treasure also names its artifact. */
export interface StageItemReward {
  artifact_slug?: string;
  treasure_slug?: string;
  wyrmspell_slug?: string;
  quantity: number;
}

export type StageReward = BossReward | StageItemReward;

export interface StoryStage {
  stage: number;
  required_power: number;
  server_day?: number;
  /** Slug of the lore-chapters.json stage played here. */
  story?: string;
  rewards: StageReward[];
  teams: StoryTeam[];
}

/** Lowest and highest patrol income of one resource over the chapter. */
export interface IdleIncome {
  resource_slug: string;
  min: number;
  max: number;
}

/**
 * A patrol drop pool: one random plain gear piece of `gear_quality` at `star`,
 * or one of `items` by weight. Rates are raw game values of unconfirmed unit.
 */
export interface IdleDrop {
  gear_quality?: string;
  star?: number;
  items?: { resource_slug: string; weight: number }[];
  min_rate: number;
  max_rate: number;
}

export interface IdleRewards {
  resources: IdleIncome[];
  drops: IdleDrop[];
}

export interface MainStoryChapter {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  chapter: number;
  /** Every stage of the chapter, published or not. */
  stage_count: number;
  /** Patrol (idle) income and drops, as ranges over the chapter's stages. */
  idle_rewards?: IdleRewards;
  stages: StoryStage[];
  last_updated: number;
}
