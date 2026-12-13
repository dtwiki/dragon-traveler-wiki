/** A quest's name, the condition it asks for and the progress goal the game counts to. */
export interface AwakeningQuest {
  name: string;
  requirement: string;
  target: number;
}

export interface AwakeningReward {
  resource_slug: string;
  quantity: number;
}

/** One character's Divine Awakening; `slug` is the character slug. */
export interface CharacterAwakening {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  /** Revival countdown before the awakening, in minutes. */
  wait_minutes: number;
  /** The max-star roster the awakening asks for besides its quests. */
  prerequisite?: AwakeningQuest;
  quests: AwakeningQuest[];
  rewards: AwakeningReward[];
  last_updated: number;
}
