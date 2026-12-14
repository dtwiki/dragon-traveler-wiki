import DataTable from '@/components/ui/DataTable';
import FactionTag from '@/components/ui/FactionTag';
import ResourceBadge from '@/components/ui/ResourceBadge';
import { isFavouriteGift } from '@/features/calculators/affection/affection-model';
import type { AffectionGift } from '@/features/wiki/affection/types';
import type { FactionSlug } from '@/types/faction';
import { parseNumberInput } from '@/utils';
import { Badge, Group, NumberInput, Stack, Table, Text } from '@mantine/core';

interface AffectionGiftInputTableProps {
  gifts: AffectionGift[];
  counts: Readonly<Record<string, number>>;
  onCountChange: (slug: string, count: number) => void;
  favouriteFactions: readonly FactionSlug[];
  /** Phones fold points and faction under the gift name to keep one row per gift. */
  compact: boolean;
}

function FactionCell({ gift }: { gift: AffectionGift }) {
  return gift.faction_slug ? (
    <FactionTag faction={gift.faction_slug} size="xs" />
  ) : (
    <Text size="sm" c="dimmed">
      —
    </Text>
  );
}

export default function AffectionGiftInputTable({
  gifts,
  counts,
  onCountChange,
  favouriteFactions,
  compact,
}: AffectionGiftInputTableProps) {
  return (
    <DataTable
      minWidth={compact ? undefined : 560}
      // Phones: tighter cells so the longest gift name, the count and its total fit.
      horizontalSpacing={compact ? 6 : undefined}
      aria-label="Gifts you own"
    >
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Gift</Table.Th>
          {!compact && <Table.Th>Points</Table.Th>}
          {!compact && <Table.Th>Favoured by</Table.Th>}
          <Table.Th w={compact ? 88 : 130}>Owned</Table.Th>
          <Table.Th>Total</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {gifts.map((gift) => {
          const count = counts[gift.slug] ?? 0;
          const favourite = isFavouriteGift(gift, favouriteFactions);
          const badges = (
            <Group gap="xs" wrap={compact ? 'wrap' : 'nowrap'}>
              <ResourceBadge
                slug={gift.resource_slug}
                displayName={gift.name}
              />
              {favourite && (
                <Badge size="xs" variant="light" color="pink">
                  Favourite
                </Badge>
              )}
            </Group>
          );
          return (
            <Table.Tr key={gift.slug}>
              <Table.Td>
                {compact ? (
                  <Stack gap={4}>
                    {badges}
                    <Group gap={6} wrap="wrap">
                      <Text size="xs" c="dimmed">
                        {gift.points.toLocaleString()} points
                      </Text>
                      {gift.faction_slug && <FactionCell gift={gift} />}
                    </Group>
                  </Stack>
                ) : (
                  badges
                )}
              </Table.Td>
              {!compact && <Table.Td>{gift.points.toLocaleString()}</Table.Td>}
              {!compact && (
                <Table.Td>
                  <FactionCell gift={gift} />
                </Table.Td>
              )}
              <Table.Td>
                <NumberInput
                  size="xs"
                  hideControls={compact}
                  aria-label={`${gift.name} owned`}
                  value={count || ''}
                  placeholder="0"
                  onChange={(value) =>
                    onCountChange(gift.slug, parseNumberInput(value) ?? 0)
                  }
                  min={0}
                  step={1}
                  allowNegative={false}
                  allowDecimal={false}
                  thousandSeparator=","
                />
              </Table.Td>
              <Table.Td>
                <Text size="sm" fw={count > 0 ? 600 : undefined}>
                  {(gift.points * count).toLocaleString()}
                </Text>
              </Table.Td>
            </Table.Tr>
          );
        })}
      </Table.Tbody>
    </DataTable>
  );
}
