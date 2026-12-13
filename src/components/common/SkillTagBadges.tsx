import { Badge, Group } from '@mantine/core';
import type { SkillTag, SkillTagColor } from '@/features/characters/types';

const SKILL_TAG_COLORS: Record<SkillTagColor, string> = {
  red: 'red',
  blue: 'blue',
  green: 'green',
  orange: 'orange',
  purple: 'violet',
};

/** Keyword labels the game shows on a skill, in the game's label colours. */
export default function SkillTagBadges({ tags }: { tags?: SkillTag[] }) {
  if (!tags || tags.length === 0) return null;

  return (
    <Group gap={6} wrap="wrap" role="list" aria-label="Skill tags">
      {tags.map((tag) => (
        <Badge
          key={`${tag.name}-${tag.color}`}
          role="listitem"
          size="sm"
          variant="filled"
          color={SKILL_TAG_COLORS[tag.color]}
          tt="none"
        >
          {tag.name}
        </Badge>
      ))}
    </Group>
  );
}
