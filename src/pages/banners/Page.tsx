import EntityFilter from '@/components/common/EntityFilter';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import { PAGE_WIDTH } from '@/constants/ui';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import { buildCharacterByIdentityMap } from '@/features/characters/utils/character-route';
import BannerCard from '@/features/wiki/banners/components/BannerCard';
import type { BannerKind } from '@/features/wiki/banners/types';
import {
  BANNER_KIND_LABEL,
  BANNER_KIND_ORDER,
  bannerStatus,
  groupBannersByMonth,
} from '@/features/wiki/banners/utils';
import { useBanners, useWyrmspells } from '@/features/wiki/hooks/use-wiki-data';
import { matchesLoreSearch } from '@/features/wiki/lore/utils';
import { useChipFilters } from '@/hooks';
import { useSearchParamText } from '@/hooks/use-search-param-filter';
import { getLatestTimestamp } from '@/utils';
import { matchesChips } from '@/utils/chip-filters';
import {
  SCHEDULE_STATUSES,
  SCHEDULE_STATUS_LABEL,
  type ScheduleStatus,
} from '@/utils/schedule-status';
import { formatIsoMonth, todayIsoDate } from '@/utils/timestamps';
import { Container, Group, SimpleGrid, Stack, Title } from '@mantine/core';
import { useMemo, useState } from 'react';

const FILTER_KEYS = ['kinds', 'statuses'] as const;
const FILTER_GROUPS = [
  {
    key: 'kinds',
    label: 'Banner',
    options: [...BANNER_KIND_ORDER],
    labelFn: (kind: string) => BANNER_KIND_LABEL[kind as BannerKind],
  },
  {
    key: 'statuses',
    label: 'Status',
    options: [...SCHEDULE_STATUSES],
    labelFn: (status: string) =>
      SCHEDULE_STATUS_LABEL[status as ScheduleStatus],
  },
];

export default function BannersPage() {
  const { data: banners, loading, error, retry } = useBanners();
  const { data: characters } = useCharacters();
  const { data: wyrmspells } = useWyrmspells();
  const [search, setSearch] = useState('');
  const filters = useChipFilters(FILTER_KEYS);
  const { kinds, statuses } = filters.selected;
  useSearchParamText(setSearch);
  const today = todayIsoDate();

  const matches = useMemo(() => {
    const characterByIdentity = buildCharacterByIdentityMap(characters);
    const wyrmspellNames = new Map(
      wyrmspells.map((wyrmspell) => [wyrmspell.slug, wyrmspell.name]),
    );
    return banners.filter(
      (banner) =>
        matchesChips(kinds, banner.kind) &&
        matchesChips(statuses, bannerStatus(banner, today)) &&
        matchesLoreSearch(
          search,
          banner.name,
          banner.character_slug &&
            characterByIdentity.get(banner.character_slug)?.name,
          ...(banner.characters ?? []).map(
            (slug) => characterByIdentity.get(slug)?.name,
          ),
          ...(banner.wyrmspells ?? []).map((slug) => wyrmspellNames.get(slug)),
        ),
    );
  }, [banners, characters, wyrmspells, kinds, statuses, search, today]);
  const months = groupBannersByMonth(matches);
  const mostRecentUpdate = useMemo(
    () => getLatestTimestamp(banners),
    [banners],
  );

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Banners"
          timestamp={mostRecentUpdate}
          description="Every dated Limited Summon, Featured Return, wyrmspell and Mythical Summon banner, including those the game has already scheduled."
        >
          <Group gap="xs">
            <ExportButton data={banners} filename="banners.json" />
            <DataCorrectionButton entityType="banner" />
          </Group>
        </ListPageHeader>

        <ListPageShell
          loading={loading}
          error={error}
          onRetry={retry}
          errorTitle="Could not load the banners"
          hasData={banners.length > 0}
          emptyMessage="No banner data available yet."
          loadingFallback={<CardGridLoading cardHeight={140} />}
        >
          <FilteredListShell
            count={matches.length}
            noun="banner"
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search by name or character..."
            filterContent={
              <EntityFilter
                groups={FILTER_GROUPS}
                selected={filters.selected}
                onChange={filters.setGroup}
                onClear={filters.reset}
              />
            }
            filterCount={filters.filterCount}
            filterOpen={filters.filterOpen}
            onFilterToggle={filters.toggleFilter}
            onResetFilters={() => {
              filters.reset();
              setSearch('');
            }}
          >
            {months.map(({ month, banners: monthBanners }) => (
              <Stack key={month} gap="sm">
                <Title order={2} size="h3">
                  {formatIsoMonth(month)}
                </Title>
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
                  {monthBanners.map((banner) => (
                    <BannerCard
                      key={banner.slug}
                      banner={banner}
                      status={bannerStatus(banner, today)}
                    />
                  ))}
                </SimpleGrid>
              </Stack>
            ))}
          </FilteredListShell>
        </ListPageShell>
      </Stack>
    </Container>
  );
}
