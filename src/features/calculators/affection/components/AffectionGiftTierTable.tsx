import DataTable from '@/components/ui/DataTable';
import ResourceBadge from '@/components/ui/ResourceBadge';
import {
  isFavouriteGift,
  type GiftTier,
} from '@/features/calculators/affection/affection-model';
import type { FactionSlug } from '@/types/faction';
import { Group, Table, Text } from '@mantine/core';

interface AffectionGiftTierTableProps {
  tiers: GiftTier[];
  /** With a character picked, each tier lists only its favourite and general gifts. */
  favouriteFactions: readonly FactionSlug[] | null;
}

export default function AffectionGiftTierTable({
  tiers,
  favouriteFactions,
}: AffectionGiftTierTableProps) {
  return (
    <DataTable stackOnMobile minWidth={480} aria-label="Gifts to close the gap">
      <Table.Thead>
        <Table.Tr>
          <Table.Th ta="right">Points each</Table.Th>
          <Table.Th ta="right">Gifts needed</Table.Th>
          <Table.Th>Gifts</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {tiers.map((tier) => {
          const shown = favouriteFactions
            ? tier.gifts.filter(
                (gift) =>
                  !gift.faction_slug ||
                  isFavouriteGift(gift, favouriteFactions),
              )
            : tier.gifts;
          const otherCount = tier.gifts.length - shown.length;
          return (
            <Table.Tr key={tier.points}>
              <Table.Td ta="right">
                <Text size="sm" fw={600}>
                  {tier.points.toLocaleString()} points
                </Text>
              </Table.Td>
              <Table.Td data-label="Gifts needed" ta="right">
                {tier.needed.toLocaleString()}
              </Table.Td>
              <Table.Td data-label="Gifts">
                <Group gap={6} wrap="wrap">
                  {shown.map((gift) => (
                    <ResourceBadge
                      key={gift.slug}
                      slug={gift.resource_slug}
                      displayName={gift.name}
                      size="xs"
                    />
                  ))}
                  {otherCount > 0 && (
                    <Text size="xs" c="dimmed">
                      {shown.length > 0 ? 'or ' : ''}
                      {otherCount} other {otherCount === 1 ? 'gift' : 'gifts'}
                    </Text>
                  )}
                </Group>
              </Table.Td>
            </Table.Tr>
          );
        })}
      </Table.Tbody>
    </DataTable>
  );
}
