import { getSubclassIcon, getTalentNodeIcon } from '@/assets';
import type {
  TalentNode,
  TalentNodeKind,
  TalentTree,
} from '@/features/wiki/talent-trees/types';

/** How each node kind is drawn: stats round, subclasses square, skills diamond. */
export const NODE_KIND_STYLE: Record<
  TalentNodeKind,
  { label: string; color: string }
> = {
  stat: { label: 'Stat', color: 'gray' },
  subclass: { label: 'Subclass', color: 'yellow' },
  skill: { label: 'Skill', color: 'grape' },
};

export function nodeIcon(
  node: TalentNode,
  tree: TalentTree,
): string | undefined {
  if (node.subclass_slug) return getSubclassIcon(node.subclass_slug, tree.slug);
  return node.icon ? getTalentNodeIcon(node.icon) : undefined;
}
