/** Mirrors data/<lang>/talent-trees.json from dragon-traveler-data. */

import type { SkillTag } from '@/features/characters/types';

export type TalentNodeKind = 'stat' | 'subclass' | 'skill';

export interface TalentStat {
  stat: string;
  percent?: boolean;
  /** The stat's total at each node level. */
  values: number[];
}

export interface TalentResource {
  resource_slug: string;
  quantity: number;
}

export interface TalentCost {
  level: number;
  resources: TalentResource[];
}

export interface TalentNode {
  name: string;
  slug: string;
  kind: TalentNodeKind;
  layer: number;
  /** Position on the layer's grid, from 1. */
  row: number;
  column: number;
  max_level: number;
  /** Icon name under assets/talent_tree/; subclass nodes use the subclass icon. */
  icon?: string;
  stats?: TalentStat[];
  subclass_slug?: string;
  skill?: { name: string; description: string; tags?: SkillTag[] };
  /** Nodes of the same tree that must reach `level` first. */
  requires?: { node: string; level: number }[];
  costs?: TalentCost[];
}

export interface TalentTree {
  name: string;
  /** The class slug, as characters and subclasses use it. */
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  nodes: TalentNode[];
  last_updated: number;
}
