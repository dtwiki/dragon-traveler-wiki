import ListPageShell from '@/components/layout/ListPageShell';
import { ListPageLoading } from '@/components/layout/PageLoadingSkeleton';
import ResourceBadge from '@/components/ui/ResourceBadge';
import { StaticSurface } from '@/components/ui/Surface';
import { QUALITY_ORDER } from '@/constants/quality';
import type {
  Howlkin,
  HowlkinLevel,
  HowlkinResourceCost,
  HowlkinStarTable,
} from '@/features/wiki/howlkins/types';
import { useTabParam } from '@/hooks/use-tab-param';
import {
  Group,
  ScrollArea,
  SegmentedControl,
  Stack,
  Table,
  Text,
  Title,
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

function sumResources(
  costs: (HowlkinResourceCost[] | undefined)[],
): HowlkinResourceCost[] {
  const totals = new Map<string, number>();
  for (const resources of costs) {
    for (const { resource_slug, quantity } of resources ?? []) {
      totals.set(resource_slug, (totals.get(resource_slug) ?? 0) + quantity);
    }
  }
  return [...totals].map(([resource_slug, quantity]) => ({
    resource_slug,
    quantity,
  }));
}

function ResourceList({ resources }: { resources?: HowlkinResourceCost[] }) {
  if (!resources?.length) return <>—</>;
  return (
    <Group gap={4}>
      {resources.map((resource) => (
        <ResourceBadge
          key={resource.resource_slug}
          slug={resource.resource_slug}
          quantity={resource.quantity}
          size="xs"
        />
      ))}
    </Group>
  );
}

function StarTable({ table }: { table: HowlkinStarTable }) {
  const hasDragonNest = table.stars.some((star) => star.dragon_nest_area);
  const totalShards = table.stars.reduce(
    (sum, star) => sum + (star.upgrade?.shards ?? 0),
    0,
  );
  const totalResources = sumResources(
    table.stars.map((star) => star.upgrade?.resources),
  );

  return (
    <Table.ScrollContainer minWidth={hasDragonNest ? 760 : 640}>
      <Table striped verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Star</Table.Th>
            <Table.Th>Passive effects</Table.Th>
            {hasDragonNest && <Table.Th>Dragon Nest</Table.Th>}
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
              {hasDragonNest && (
                <Table.Td>
                  <Text size="sm" style={NO_WRAP}>
                    {star.dragon_nest_area
                      ? `Opens area ${star.dragon_nest_area}`
                      : '—'}
                  </Text>
                </Table.Td>
              )}
              <Table.Td>
                <Text size="sm">
                  {star.upgrade
                    ? star.upgrade.shards
                      ? star.upgrade.shards.toLocaleString()
                      : 'None'
                    : 'Max'}
                </Text>
              </Table.Td>
              <Table.Td>
                <ResourceList resources={star.upgrade?.resources} />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
        <Table.Tfoot>
          <Table.Tr>
            <Table.Th colSpan={hasDragonNest ? 3 : 2}>
              Total to max star
            </Table.Th>
            <Table.Td>
              <Text size="sm" fw={600}>
                {totalShards ? totalShards.toLocaleString() : 'None'}
              </Text>
            </Table.Td>
            <Table.Td>
              <ResourceList resources={totalResources} />
            </Table.Td>
          </Table.Tr>
        </Table.Tfoot>
      </Table>
    </Table.ScrollContainer>
  );
}

function LevelTable({ levels }: { levels: HowlkinLevel[] }) {
  const totalResources = sumResources(
    levels.map((level) => level.upgrade?.resources),
  );

  return (
    <Table.ScrollContainer minWidth={480}>
      <Table striped verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Level</Table.Th>
            <Table.Th>Resources to next level</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {levels.map((level) => (
            <Table.Tr key={level.level}>
              <Table.Td>
                <Text size="sm" fw={600} style={NO_WRAP}>
                  Lv {level.level}
                </Text>
              </Table.Td>
              <Table.Td>
                {level.upgrade ? (
                  <ResourceList resources={level.upgrade.resources} />
                ) : (
                  <Text size="sm">Max</Text>
                )}
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
        <Table.Tfoot>
          <Table.Tr>
            <Table.Th>Total to max level</Table.Th>
            <Table.Td>
              <ResourceList resources={totalResources} />
            </Table.Td>
          </Table.Tr>
        </Table.Tfoot>
      </Table>
    </Table.ScrollContainer>
  );
}

function ShardRules({ table }: { table: HowlkinStarTable }) {
  const conversion = table.shard_conversion;
  if (table.shards_to_summon == null && !conversion) return null;

  return (
    <Stack gap={4}>
      {table.shards_to_summon != null && (
        <Text size="sm">
          <b>{table.shards_to_summon.toLocaleString()}</b> shards summon a{' '}
          {table.quality} howlkin
          {table.duplicate_shards != null && (
            <>
              ; a duplicate converts into{' '}
              <b>{table.duplicate_shards.toLocaleString()}</b> shards
            </>
          )}
          .
        </Text>
      )}
      {conversion && (
        <Group gap={6} wrap="wrap">
          <Text size="sm">
            Shard Conversion: from {conversion.from_star}★, each shard can be
            dismantled into
          </Text>
          <ResourceBadge
            slug={conversion.resource_slug}
            quantity={conversion.quantity}
            size="xs"
          />
        </Group>
      )}
    </Stack>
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
  const hasDragonNest = table?.stars.some((star) => star.dragon_nest_area);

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
            <Stack gap="lg">
              <Stack gap="sm">
                <Text size="sm" c="dimmed">
                  Every {table.quality} howlkin shares these stars and levels.
                  Each star raises the howlkin&apos;s passive effects; a
                  row&apos;s cost buys the next star or level.
                </Text>
                <ShardRules table={table} />
              </Stack>
              <Stack gap="sm">
                <Title order={3} size="h4">
                  Stars
                </Title>
                {hasDragonNest && (
                  <Text size="sm" c="dimmed">
                    The marked stars open another Dragon Nest area for the wyrms
                    of UR+ howlkins that unlock extra areas. Shards are only
                    spent on the star-ups that reach a marked star; the others
                    cost resources alone.
                  </Text>
                )}
                <StarTable table={table} />
              </Stack>
              {table.levels?.length ? (
                <Stack gap="sm">
                  <Title order={3} size="h4">
                    Levels
                  </Title>
                  <LevelTable levels={table.levels} />
                </Stack>
              ) : null}
            </Stack>
          </StaticSurface>
        )}
      </Stack>
    </ListPageShell>
  );
}
