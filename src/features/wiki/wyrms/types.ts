import type { SkillTag } from '@/features/characters/types';
import type { FactionSlug } from '@/types/faction';
import type { Quality } from '@/types/quality';

export type WyrmPhase = 'Juvenile Phase' | 'Growth Phase' | 'Final Phase';

export const WYRM_PHASE_ORDER: WyrmPhase[] = [
  'Juvenile Phase',
  'Growth Phase',
  'Final Phase',
];

export interface WyrmSkill {
  name: string;
  /** Same in every locale (from the English name); names the icon file. */
  slug?: string;
  description: string;
  tags?: SkillTag[];
}

export interface WyrmStarUpgrade {
  star: number;
  description: string;
}

export interface WyrmBond {
  name: string;
  effect: string;
  artifacts: string[];
}

export interface Wyrm {
  slug: string;
  name: string;
  faction: FactionSlug;
  phase: WyrmPhase;
  quality: Quality;
  description: string;
  battle_description: string;
  evolves_from: string | null;
  evolves_to: string | null;
  skills: WyrmSkill[];
  star_upgrades: WyrmStarUpgrade[];
  bonds: WyrmBond[];
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
  /** Slugs in `item-sources.json` naming where this item comes from. */
  sources?: string[];
}
