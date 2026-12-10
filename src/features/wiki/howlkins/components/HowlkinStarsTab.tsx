import ListPageShell from '@/components/layout/ListPageShell';
import { ListPageLoading } from '@/components/layout/PageLoadingSkeleton';
import ResourceBadge from '@/components/ui/ResourceBadge';
import { StaticSurface } from '@/components/ui/Surface';
import { QUALITY_ORDER } from '@/constants/quality';
import type { Howlkin, HowlkinStarTable } from '@/features/wiki/howlkins/types';
import { useTabParam } from '@/hooks/use-tab-param';
import {
  Group,
  ScrollArea,
  SegmentedControl,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { useMemo } from 'react';

const NO_WRAP = { whiteSpace: 'nowrap' } as const;

interface HowlkinStarsTabProps {
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  tables: HowlkinStarTable[];
  howlkins: Howlkin[];
}

function formatBonus(bonus: number): string {
  return `+${Math.round(bonus * 100)}%`;
}

function StarTable({ table }: { table: HowlkinStarTable }) {
  return (
    <Table.ScrollContainer minWidth={640}>
      <Table striped verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Star</Table.Th>
            <Table.Th>Passive effects</Table.Th>
            <Table.Th>Shards to next star</Table.Th>
            <Table.Th>Resources to next star</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {table.stars.map((star) => (
            <Table.Tr key={star.star}>
              <Table.Td>
                <Text size="sm" fw={600} style={NO_WRAP}>
                  {star.star}★
                </Text>
              </Table.Td>
              <Table.Td>
                <Text size="sm">{formatBonus(star.passive_bonus)}</Text>
              </Table.Td>
              <Table.Td>
                <Text size="sm">
                  {star.upgrade
                    ? star.upgrade.shards
                      ? star.upgrade.shards.toLocaleString()
                      : '—'
                    : 'Max'}
                </Text>
              </Table.Td>
              <Table.Td>
                {star.upgrade?.resources.length ? (
                  <Group gap={4}>
                    {star.upgrade.resources.map((resource) => (
                      <ResourceBadge
                        key={resource.resource_slug}
                        slug={resource.resource_slug}
                        quantity={resource.quantity}
                        size="xs"
                      />
                    ))}
                  </Group>
                ) : (
                  '—'
                )}
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

export default function HowlkinStarsTab({
  loading,
  error,
  onRetry,
  tables,
  howlkins,
}: HowlkinStarsTabProps) {
  // Only qualities that have howlkins: the game also defines an unused N table.
  const shownTables = useMemo(() => {
    const qualities = new Set(howlkins.map((howlkin) => howlkin.quality));
    return tables
      .filter((table) => qualities.has(table.quality))
      .sort(
        (a, b) =>
          QUALITY_ORDER.indexOf(a.quality) - QUALITY_ORDER.indexOf(b.quality),
      );
  }, [tables, howlkins]);
  const slugs = useMemo(
    () => shownTables.map((table) => table.slug),
    [shownTables],
  );
  const [activeQuality, setActiveQuality] = useTabParam(
    'quality',
    slugs[0] ?? '',
    slugs,
  );
  const table =
    shownTables.find((entry) => entry.slug === activeQuality) ?? shownTables[0];

  return (
    <ListPageShell
      loading={loading}
      error={error}
      onRetry={onRetry}
      errorTitle="Could not load howlkin stars"
      hasData={shownTables.length > 0}
      emptyMessage="No howlkin star data available yet."
      loadingFallback={<ListPageLoading />}
    >
      <Stack gap="md">
        <ScrollArea type="auto" offsetScrollbars>
          <SegmentedControl
            value={table?.slug ?? ''}
            onChange={setActiveQuality}
            data={shownTables.map((entry) => ({
              value: entry.slug,
              label: entry.name,
            }))}
          />
        </ScrollArea>
        {table && (
          <StaticSurface p={{ base: 'md', sm: 'lg' }}>
            <Stack gap="sm">
              <Text size="sm" c="dimmed">
                Every {table.quality} howlkin shares these stars. Each star
                raises the howlkin&apos;s passive effects; a row&apos;s cost
                buys the next star.
              </Text>
              <StarTable table={table} />
            </Stack>
          </StaticSurface>
        )}
      </Stack>
    </ListPageShell>
  );
}
