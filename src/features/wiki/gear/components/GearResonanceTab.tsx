import { getGearResonanceIcon } from '@/assets';
import ListPageShell from '@/components/layout/ListPageShell';
import { ListPageLoading } from '@/components/layout/PageLoadingSkeleton';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import type { GearResonanceLevel } from '@/features/wiki/gear/types';
import { Group, Stack, Table, Text } from '@mantine/core';
import { useMemo } from 'react';

const ICON_SIZE = 32;
const NO_WRAP = { whiteSpace: 'nowrap' } as const;

interface GearResonanceTabProps {
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  levels: GearResonanceLevel[];
}

export default function GearResonanceTab({
  loading,
  error,
  onRetry,
  levels,
}: GearResonanceTabProps) {
  const statNames = useMemo(
    () => [...new Set(levels.flatMap((level) => Object.keys(level.stats)))],
    [levels],
  );

  return (
    <ListPageShell
      loading={loading}
      error={error}
      onRetry={onRetry}
      errorTitle="Could not load Gear Resonance"
      hasData={levels.length > 0}
      emptyMessage="No Gear Resonance data available yet."
      loadingFallback={<ListPageLoading />}
    >
      <StaticSurface p={{ base: 'md', sm: 'lg' }}>
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            Gear Resonance grants flat stats once all gear reaches the tier a
            level asks for.
          </Text>
          <Table.ScrollContainer minWidth={720}>
            <Table striped verticalSpacing="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Level</Table.Th>
                  <Table.Th>Requirement</Table.Th>
                  {statNames.map((stat) => (
                    <Table.Th key={stat} ta="right">
                      {stat}
                    </Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {levels.map((level) => (
                  <Table.Tr key={level.slug}>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        <SafeImage
                          src={
                            level.icon
                              ? getGearResonanceIcon(level.icon)
                              : undefined
                          }
                          alt=""
                          w={ICON_SIZE}
                          h={ICON_SIZE}
                          fit="contain"
                          loading="lazy"
                        />
                        <Text size="sm" fw={600} style={NO_WRAP}>
                          {level.name}
                        </Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{level.requirement}</Text>
                    </Table.Td>
                    {statNames.map((stat) => (
                      <Table.Td key={stat} ta="right">
                        <Text size="sm" style={NO_WRAP}>
                          {level.stats[stat] != null
                            ? `+${level.stats[stat].toLocaleString()}`
                            : '—'}
                        </Text>
                      </Table.Td>
                    ))}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Stack>
      </StaticSurface>
    </ListPageShell>
  );
}
