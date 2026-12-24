import { getTreasureIcon } from '@/assets';
import { IMAGE_SIZE, POPOVER_BADGE_WIDTH } from '@/constants/ui';
import { useArtifacts } from '@/features/wiki/hooks/use-wiki-data';
import type { MantineSize } from '@mantine/core';
import { Anchor, Group, Stack, Text } from '@mantine/core';
import { Link } from 'react-router';
import IconBadge from './IconBadge';
import SafeImage from './SafeImage';

export interface TreasureBadgeProps {
  /** Slug of the artifact the treasure belongs to; treasure slugs repeat across artifacts. */
  artifactSlug: string;
  treasureSlug: string;
  quantity?: number;
  size?: MantineSize;
}

export default function TreasureBadge({
  artifactSlug,
  treasureSlug,
  quantity,
  size = 'sm',
}: TreasureBadgeProps) {
  const { data: artifacts } = useArtifacts();
  const artifact = artifacts.find((entry) => entry.slug === artifactSlug);
  const treasure = artifact?.treasures.find(
    (entry) => entry.slug === treasureSlug,
  );
  const iconSrc = getTreasureIcon(artifactSlug, { slug: treasureSlug });
  const name = treasure?.name ?? treasureSlug;
  const label = `${name}${quantity != null ? ` x${quantity.toLocaleString()}` : ''}`;

  return (
    <IconBadge
      label={label}
      color="grape"
      size={size}
      iconSrc={iconSrc}
      iconSize={size === 'xs' ? IMAGE_SIZE.ICON_XS : IMAGE_SIZE.ICON_SM}
      popoverContent={
        artifact && treasure ? (
          <Stack gap="xs" maw={POPOVER_BADGE_WIDTH}>
            <Group gap="xs" wrap="nowrap">
              {iconSrc && (
                <SafeImage
                  src={iconSrc}
                  alt={treasure.name}
                  w={IMAGE_SIZE.ICON_LG}
                  h={IMAGE_SIZE.ICON_LG}
                />
              )}
              <Stack gap={2}>
                <Text fw={600} size="sm">
                  {treasure.name}
                </Text>
                <Text size="xs" c="dimmed">
                  Treasure of {artifact.name}
                </Text>
              </Stack>
            </Group>
            <Anchor
              component={Link}
              to={`/artifacts/${artifactSlug}`}
              size="xs"
            >
              View artifact →
            </Anchor>
          </Stack>
        ) : undefined
      }
    />
  );
}
