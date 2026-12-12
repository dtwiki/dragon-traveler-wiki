import RichText from '@/components/common/RichText';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { getArtifactIcon } from '@/assets';
import { IMAGE_SIZE } from '@/constants/ui';
import type { Artifact } from '@/features/wiki/artifacts/types';
import type { StatusEffect } from '@/features/wiki/status-effects/types';
import type { WyrmBond } from '@/features/wiki/wyrms/types';
import { Anchor, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { useMemo } from 'react';
import { Link } from 'react-router';

export default function BondsSection({
  bonds,
  artifacts,
  statusEffects,
  id,
}: {
  bonds: WyrmBond[];
  artifacts: Artifact[];
  statusEffects: StatusEffect[];
  id?: string;
}) {
  const artifactNames = useMemo(
    () => new Map(artifacts.map((artifact) => [artifact.slug, artifact.name])),
    [artifacts],
  );

  if (bonds.length === 0) return null;
  return (
    <Stack gap="md" id={id}>
      <Title order={2} size="h3">
        Bonds
      </Title>
      <Text size="sm" c="dimmed">
        Each bond's effect needs the artifacts shown on it.
      </Text>
      <SimpleGrid cols={{ base: 1, lg: 3 }} spacing="md">
        {bonds.map((bond, index) => (
          <StaticSurface key={`${bond.name}-${index}`} p="md">
            <Stack gap="sm">
              <Text fw={700} size="lg" style={{ lineHeight: 1.3 }}>
                {bond.name}
              </Text>
              <Stack gap={6}>
                {bond.artifacts.map((slug) => {
                  const name = artifactNames.get(slug) ?? slug;
                  return (
                    <Anchor
                      key={slug}
                      component={Link}
                      to={`/artifacts/${slug}`}
                      size="sm"
                    >
                      <Group gap="xs" wrap="nowrap">
                        <SafeImage
                          src={getArtifactIcon(slug)}
                          alt=""
                          w={IMAGE_SIZE.PORTRAIT_SM}
                          h={IMAGE_SIZE.PORTRAIT_SM}
                          fit="contain"
                          radius="sm"
                        />
                        {name}
                      </Group>
                    </Anchor>
                  );
                })}
              </Stack>
              <RichText text={bond.effect} statusEffects={statusEffects} />
            </Stack>
          </StaticSurface>
        ))}
      </SimpleGrid>
    </Stack>
  );
}
