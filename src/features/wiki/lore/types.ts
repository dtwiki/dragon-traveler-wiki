/** Mirrors data/<lang>/lore-*.json from dragon-traveler-data. */

interface LoreEntryBase {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
}

export interface LoreStage {
  name: string;
  slug: string;
  description: string;
  /** Slug of the stage's lore-scripts.json entry, when it has dialogue. */
  script?: string;
}

export interface LoreIllustration {
  name: string;
  slug: string;
  quote: string;
}

export type LoreChapterKind = 'main' | 'side';

export interface LoreChapter extends LoreEntryBase {
  number: string;
  kind: LoreChapterKind;
  release_date?: string | null;
  /** ISO date a TW-only chapter was released in the TW client. */
  tw_release_date?: string | null;
  stages: LoreStage[];
  illustrations: LoreIllustration[];
}

export type LoreGlossaryCategory = 'lore' | 'item' | 'ring';

export interface LoreGlossaryEntry extends LoreEntryBase {
  category: LoreGlossaryCategory;
  description: string;
  effect?: string;
  /** Slug of the story stage that unlocks the entry. */
  stage?: string;
}

export interface LoreDate extends LoreEntryBase {
  /** 1 to 3; tier 3 is the special date, the only one with cover art. */
  tier: number;
  character_slug?: string;
  location?: string;
  script?: string;
}

export interface LoreLetter extends LoreEntryBase {
  /** `{0}` stands for the player's name. */
  text: string;
  stage?: string;
}

export interface ScriptChoice {
  text: string;
  lines?: ScriptLine[];
}

/**
 * A spoken line, or a choice. A line without a speaker is narration, or the
 * player's own line when `player` is set.
 */
export interface ScriptLine {
  speaker?: string;
  text?: string;
  player?: boolean;
  choices?: ScriptChoice[];
}

export interface LoreScript extends LoreEntryBase {
  kind: 'story' | 'date';
  lines: ScriptLine[];
}

export type LoreTabId = 'story' | 'glossary' | 'dates' | 'letters';

export interface LoreSearchItem {
  tab: LoreTabId;
  slug: string;
  name: string;
  description: string;
  is_global?: boolean;
}
