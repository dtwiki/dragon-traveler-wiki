import LastUpdated from '@/components/common/LastUpdated';
import AuthorLink from '@/features/community/AuthorLink';
import { getDisplayAuthor } from '@/features/community/display-author';
import CollapsibleSectionCard from '@/components/ui/CollapsibleSectionCard';
import {
  getContentTypeColor,
  normalizeContentType,
} from '@/constants/content-types';
import { StaticSurface } from '@/components/ui/Surface';
import { useGradientAccent } from '@/hooks';
import { getTierColor, TIER_ORDER } from '@/constants/tier-colors';
import { BUILDER_GRID_COLS, CHARACTER_GRID_SPACING } from '@/constants/ui';
import TierListEntityCard from '@/features/tier-list/components/TierListEntityCard';
import {
  getTierEntrySlug,
  getTierListEntityType,
  type TierListRankableEntity,
  type TierList as TierListType,
} from '@/features/tier-list/types';
import { Badge, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';

interface TierListContentProps {
  tierList: TierListType;
  resolveTierEntryEntity: (
    entry: TierListType['entries'][number],
  ) => TierListRankableEntity | undefined;
  /** Upvote/report controls shown beside the byline on public detail pages. */
  bylineActions?: ReactNode;
  exportRefCallback?: (node: HTMLDivElement | null) => void;
  disableNameClamp?: boolean;
}

export default function TierListContent({
  tierList,
  resolveTierEntryEntity,
  bylineActions,
  exportRefCallback,
  disableNameClamp = false,
}: TierListContentProps) {
  const { accent } = useGradientAccent();
  const displayAuthor = getDisplayAuthor(tierList);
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
    <Stack gap="md">
      <Stack gap={6}>
        <Group gap="sm" align="center" wrap="wrap">
          {displayAuthor && (
            <Text size="sm" c="dimmed">
              by{' '}
              <AuthorLink
                author={tierList.community?.author}
                fallback={tierList.author}
              />
            </Text>
          )}
          <LastUpdated timestamp={tierList.last_updated} />
          {bylineActions}
        </Group>
        <Group gap="sm" mt={4}>
          <Badge
            size="lg"
            variant="outline"
            color={getContentTypeColor(tierList.content_type, 'All')}
          >
            {normalizeContentType(tierList.content_type, 'All')}
          </Badge>
          <Badge size="lg" variant="outline" color={accent.primary}>
            {getTierListEntityType(tierList) === 'noble_phantasm'
              ? 'Noble Phantasms'
              : 'Characters'}
          </Badge>
        </Group>
      </Stack>

      {tierList.description && (
        <StaticSurface p="md">
          <Text size="sm" lh={1.6}>
            {tierList.description}
          </Text>
        </StaticSurface>
      )}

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
    </Stack>
  );
}
