import { Badge, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core';
import { StaticSurface } from '@/components/ui/Surface';
import type { OracleScroll } from '@/features/wiki/relics/types';
import { formatStars } from '@/features/wiki/relics/utils';

const NO_WRAP = { whiteSpace: 'nowrap' } as const;

export function OracleScrollQuests({ scroll }: { scroll: OracleScroll }) {
  if (scroll.quests.length === 0) return null;
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Title order={2} size="h3">
          Elegance Quests
        </Title>
        <Text size="sm" c="dimmed">
          Developing the scroll's relics unlocks outfits and poses for its
          goddess.
        </Text>
        <Table.ScrollContainer minWidth={700}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Unlock</Table.Th>
                <Table.Th>Requirement</Table.Th>
                <Table.Th>Interaction</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {scroll.quests.map((quest, index) => (
                <Table.Tr key={index}>
                  <Table.Td style={NO_WRAP}>
                    <Badge variant="light" size="sm">
                      {quest.name}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{quest.requirement}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" c="dimmed">
                      {quest.unlock}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
    </StaticSurface>
  );
}

function ProgressionTable({
  title,
  description,
  headers,
  rows,
}: {
  title: string;
  description: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <StaticSurface p="md">
      <Stack gap="xs">
        <Title order={3} size="h4">
          {title}
        </Title>
        <Text size="xs" c="dimmed">
          {description}
        </Text>
        <Table.ScrollContainer minWidth={0} mah={420}>
          <Table striped verticalSpacing={4} stickyHeader>
            <Table.Thead>
              <Table.Tr>
                {headers.map((header) => (
                  <Table.Th key={header} style={NO_WRAP}>
                    {header}
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row, index) => (
                <Table.Tr key={index}>
                  {row.map((cell, column) => (
                    <Table.Td key={column} style={NO_WRAP}>
                      {cell}
                    </Table.Td>
                  ))}
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
    </StaticSurface>
  );
}

/** The star, category level and Time Rift tables every scroll shares. */
export function OracleScrollProgression({ scroll }: { scroll: OracleScroll }) {
  return (
    <Stack gap="sm">
      <Title order={2} size="h3">
        Progression
      </Title>
      <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
        <ProgressionTable
          title="Star upgrades"
          description="Placing a scroll's exclusive relic in its slot unlocks star upgrades, which multiply the relic's stats."
          headers={['Stars', 'Stats', 'Copies to next', 'Rift points']}
          rows={scroll.star_levels.map((level) => [
            formatStars(level.stars, level.red),
            `×${level.stat_multiplier}`,
            level.copies_to_next ?? '—',
            level.rift_points,
          ])}
        />
        <ProgressionTable
          title="Category levels"
          description="Once every slot of a category is filled, consuming relics for exp levels it up, raising the stats of its relics."
          headers={['Level', 'Exp to next']}
          rows={scroll.category_levels.map((level) => [
            level.level,
            level.exp_to_next?.toLocaleString('en-US') ?? 'Max',
          ])}
        />
        <ProgressionTable
          title="Time Rift bonus"
          description="Relics in the current scroll score rift points, which raise the Chrono Relic bonus in the Temporal Rift."
          headers={['Score', 'Chrono Relic bonus']}
          rows={scroll.rift_bonus.map((row) => [row.score, row.bonus])}
        />
      </SimpleGrid>
    </Stack>
  );
}
