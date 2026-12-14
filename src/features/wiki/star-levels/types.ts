export type StarTier = 'base' | 'purple' | 'red' | 'rainbow' | 'divinity';

export interface StarLevelEntry {
  stars: number;
  copies: number;
  fodder: number;
  divine_crystals: number;
}

export interface StarTierData {
  name: string;
  levels: StarLevelEntry[];
  last_updated: number;
}

export interface StarLevel {
  label: string;
  stars: number;
  value: string;
  copies: number;
  fodder: number;
  divineCrystals: number;
  tier: StarTier;
}
