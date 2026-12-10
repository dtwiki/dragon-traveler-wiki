/**
 * Enemy lineups shared by the battle files of dragon-traveler-data
 * (heart-trial-battles, main-story and trial-battles).
 */

/** An enemy in formation slot `position` (1-9): a character or a named monster. */
export interface BattleEnemy {
  position: number;
  character_slug?: string;
  /** Set instead of `character_slug` for monsters such as goblins. */
  name?: string;
  /** A monster's portrait sprite, under `monster/<battle file>/`. */
  icon?: string;
  level?: number;
  /** `post_level` counts within this post grade, so they come together. */
  post_grade?: number;
  /** Set past level 100. */
  post_level?: number;
  power: number;
}

/** The enemy wyrm; `wyrm_slug` is set when wyrms.json publishes it. */
export interface BattleWyrm {
  name: string;
  wyrm_slug?: string;
  level: number;
  power: number;
}
