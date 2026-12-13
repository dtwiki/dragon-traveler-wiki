import CollapsibleSectionCard from '@/components/ui/CollapsibleSectionCard';
import { getTierColor, TIER_ORDER } from '@/constants/tier-colors';
import { BUILDER_GRID_COLS, CHARACTER_GRID_SPACING } from '@/constants/ui';
import TierListEntityCard from '@/features/tier-list/components/TierListEntityCard';
import {
  getTierEntrySlug,
  type TierListRankableEntity,
  type TierList as TierListType,
} from '@/features/tier-list/types';
import { Badge, SimpleGrid, Stack, Text } from '@mantine/core';

interface TierListContentProps {
  tierList: TierListType;
  resolveTierEntryEntity: (
    entry: TierListType['entries'][number],
  ) => TierListRankableEntity | undefined;
  exportRefCallback?: (node: HTMLDivElement | null) => void;
  disableNameClamp?: boolean;
}

export default function TierListContent({
  tierList,
  resolveTierEntryEntity,
  exportRefCallback,
  disableNameClamp = false,
}: TierListContentProps) {
  const tierOrder = tierList.tiers?.map((tier) => tier.name) ?? TIER_ORDER;
  const definedTierSet = new Set(tierOrder);
  const extraTiers = [
    ...new Set(tierList.entries.map((entry) => entry.tier)),
  ].filter((tier) => !definedTierSet.has(tier));
  const byTier = [...tierOrder, ...extraTiers]
    .map((tier, tierIndex) => ({
      tier,
      tierIndex,
      note: tierList.tiers?.find((definition) => definition.name === tier)
        ?.note,
      entries: tierList.entries.filter((entry) => entry.tier === tier),
    }))
    .filter((group) => group.entries.length > 0);

  return (
    <div ref={exportRefCallback}>
      <Stack gap="md">
        {byTier.map(({ tier, tierIndex, note, entries }) => (
          <CollapsibleSectionCard
            key={tier}
            defaultExpanded
            color={getTierColor(tier, tierIndex)}
            header={
              <Stack gap={4}>
                <Badge
                  variant="filled"
                  color={getTierColor(tier, tierIndex)}
                  size="lg"
                  radius="sm"
                >
                  {tier} Tier
                </Badge>
                {note?.trim() && (
                  <Text size="xs" c="dimmed">
                    {note}
                  </Text>
                )}
              </Stack>
            }
          >
            <SimpleGrid
              cols={BUILDER_GRID_COLS}
              spacing={CHARACTER_GRID_SPACING}
              data-export-cols-desktop="6"
            >
              {entries.map((entry) => (
                <TierListEntityCard
                  key={`${getTierEntrySlug(entry)}-${entry.tier}`}
                  entity={resolveTierEntryEntity(entry)}
                  fallbackName={getTierEntrySlug(entry)}
                  note={entry.note?.trim() || undefined}
                  clampName={!disableNameClamp}
                />
              ))}
            </SimpleGrid>
          </CollapsibleSectionCard>
        ))}
      </Stack>
    </div>
  );
}
