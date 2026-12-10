import SafeImage from '@/components/ui/SafeImage';
import RichText from '@/components/common/RichText';
import SkillTagBadges from '@/components/common/SkillTagBadges';
import { StaticSurface } from '@/components/ui/Surface';
import { IMAGE_SIZE } from '@/constants/ui';
import { getWyrmSkillIcon } from '@/assets';
import type { Wyrm } from '@/features/wiki/wyrms/types';
import type { StatusEffect } from '@/features/wiki/status-effects/types';
import { Group, Stack, Text } from '@mantine/core';

export default function SkillCard({
  wyrm,
  skill,
  statusEffects,
}: {
  wyrm: Wyrm;
  skill: Wyrm['skills'][number];
  statusEffects: StatusEffect[];
}) {
  const iconSrc = getWyrmSkillIcon(wyrm.slug, skill.name);

  return (
    <StaticSurface p="md">
      <Stack gap="md">
        <Group gap="md" wrap="nowrap" align="flex-start">
          {iconSrc && (
            <SafeImage
              src={iconSrc}
              alt={skill.name}
              w={IMAGE_SIZE.CARD_ICON_SM}
              h={IMAGE_SIZE.CARD_ICON_SM}
              fit="contain"
              radius="sm"
              style={{ flexShrink: 0 }}
            />
          )}
          <Stack gap={6}>
            <Text fw={700} size="lg" style={{ lineHeight: 1.3 }}>
              {skill.name}
            </Text>
            <SkillTagBadges tags={skill.tags} />
          </Stack>
        </Group>
        <RichText text={skill.description} statusEffects={statusEffects} />
      </Stack>
    </StaticSurface>
  );
}
