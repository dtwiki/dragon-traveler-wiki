import { Alert, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core';
import DataTable from '@/components/ui/DataTable';
import ResourceBadge from '@/components/ui/ResourceBadge';
import { StaticSurface } from '@/components/ui/Surface';
import {
  calculateExpectedValue,
  type DropRate,
} from '@/features/calculators/mythic-summon/drop-rates';
import {
  GUARANTEE_INTERVAL,
  WISHING_LILY,
  WISHING_LILY_BONUS_MAX,
  WISHING_LILY_BONUS_MIN,
  type MythicSummonRates,
} from '@/features/calculators/mythic-summon/mythic-summon-data';

const SHARD_SLUG = 'mythic_luminary_shard';
const REGULAR_PULLS_PER_GROUP = GUARANTEE_INTERVAL - 1;

function formatChance(chance: number): string {
  return `${Number((chance * 100).toFixed(2))}%`;
}

interface DropRateCardProps {
  resourceSlug: string;
  rates: DropRate[];
  expectedPerGroup: number;
  note?: React.ReactNode;
  noteColor?: string;
}

function DropRateCard({
  resourceSlug,
  rates,
  expectedPerGroup,
  note,
  noteColor,
}: DropRateCardProps) {
  return (
    <StaticSurface p="md">
      <Stack gap="xs">
        <Text fw={600}>
          <ResourceBadge slug={resourceSlug} />
        </Text>
        <DataTable minWidth={200}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Amount</Table.Th>
              <Table.Th>Chance</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rates.map((rate) => (
              <Table.Tr key={`${rate.amount}:${rate.chance}`}>
                <Table.Td>{rate.amount.toLocaleString()}</Table.Td>
                <Table.Td>{formatChance(rate.chance)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </DataTable>
        <Text size="xs" c="dimmed">
          Expected per summon:{' '}
          <strong>{calculateExpectedValue(rates).toFixed(2)}</strong>
        </Text>
        <Text size="xs" c="dimmed">
          Expected per {GUARANTEE_INTERVAL} summons:{' '}
          <strong>{expectedPerGroup.toFixed(2)}</strong>
        </Text>
        {note ? (
          <Alert variant="light" color={noteColor} p="xs" mt="xs">
            <Text size="xs">{note}</Text>
          </Alert>
        ) : null}
      </Stack>
    </StaticSurface>
  );
}

export default function MythicSummonReference({
  rates,
  guaranteedWishingLilies,
  totalPulls,
  accentColor,
}: {
  rates: MythicSummonRates;
  guaranteedWishingLilies: number;
  totalPulls: number;
  accentColor: string;
}) {
  const shardExpectedPerGroup =
    REGULAR_PULLS_PER_GROUP * calculateExpectedValue(rates.shardRates) +
    calculateExpectedValue(rates.guaranteedShardRates);

  return (
    <>
      <Title order={2} size="h3">
        Drop Rates Reference
      </Title>
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <DropRateCard
          resourceSlug={SHARD_SLUG}
          rates={rates.shardRates}
          expectedPerGroup={shardExpectedPerGroup}
          noteColor={accentColor}
          note={
            <>
              <strong>Guaranteed:</strong> Every {GUARANTEE_INTERVAL}th summon
              draws shards from its own table instead:{' '}
              {rates.guaranteedShardRates
                .map((rate) => `${rate.amount} (${formatChance(rate.chance)})`)
                .join(', ')}
              .
            </>
          }
        />
        {[...rates.itemRates].map(([slug, itemRates]) => (
          <DropRateCard
            key={slug}
            resourceSlug={slug}
            rates={itemRates}
            expectedPerGroup={
              calculateExpectedValue(itemRates) * REGULAR_PULLS_PER_GROUP
            }
            noteColor="pink"
            note={
              slug === WISHING_LILY ? (
                <>
                  <strong>Bonus:</strong> Each summon also grants{' '}
                  {WISHING_LILY_BONUS_MIN}-{WISHING_LILY_BONUS_MAX} Wishing
                  Lilies (avg. {guaranteedWishingLilies}), as the in-game summon
                  info states.
                </>
              ) : undefined
            }
          />
        ))}
      </SimpleGrid>
      <Title order={2} size="h3">
        Milestone Rewards
      </Title>
      <StaticSurface p="md">
        <Stack gap="xs">
          <Text fw={600}>
            Milestone rewards (<ResourceBadge slug={SHARD_SLUG} />)
          </Text>
          <Text size="xs" c="dimmed">
            Progress resets at the start of each Mythical Summon event.
          </Text>
          <DataTable minWidth={320}>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Summons</Table.Th>
                <Table.Th>Reward</Table.Th>
                <Table.Th>Cumulative</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rates.milestones.map((milestone, index) => {
                const cumulative = rates.milestones
                  .slice(0, index + 1)
                  .reduce((sum, entry) => sum + entry.shards, 0);
                const reached = totalPulls >= milestone.summons;
                return (
                  <Table.Tr
                    key={milestone.summons}
                    style={{
                      opacity: reached ? 1 : 0.5,
                      fontWeight: reached ? 600 : 400,
                    }}
                  >
                    <Table.Td>{milestone.summons}</Table.Td>
                    <Table.Td>{milestone.shards} shards</Table.Td>
                    <Table.Td>{cumulative} total</Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </DataTable>
        </Stack>
      </StaticSurface>
    </>
  );
}
