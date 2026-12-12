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
  formatBannerMonth,
  groupBannersByMonth,
  todayIso,
} from '@/features/wiki/banners/utils';
import { useBanners, useWyrmspells } from '@/features/wiki/hooks/use-wiki-data';
import { matchesLoreSearch } from '@/features/wiki/lore/utils';
import { useSearchParamText } from '@/hooks/use-search-param-filter';
import { getLatestTimestamp } from '@/utils';
import {
  SCHEDULE_STATUSES,
  SCHEDULE_STATUS_LABEL,
  type ScheduleStatus,
} from '@/utils/schedule-status';
import {
  Container,
  Group,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useMemo, useState } from 'react';
import { IoSearch } from 'react-icons/io5';

const ALL = 'all';

export default function BannersPage() {
  const { data: banners, loading, error, retry } = useBanners();
  const { data: characters } = useCharacters();
  const { data: wyrmspells } = useWyrmspells();
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<BannerKind | typeof ALL>(ALL);
  const [status, setStatus] = useState<ScheduleStatus | typeof ALL>(ALL);
  useSearchParamText(setSearch);
  const today = todayIso();

  const months = useMemo(() => {
    const characterByIdentity = buildCharacterByIdentityMap(characters);
    const wyrmspellNames = new Map(
      wyrmspells.map((wyrmspell) => [wyrmspell.slug, wyrmspell.name]),
    );
    return groupBannersByMonth(
      banners.filter(
        (banner) =>
          (kind === ALL || banner.kind === kind) &&
          (status === ALL || bannerStatus(banner, today) === status) &&
          matchesLoreSearch(
            search,
            banner.name,
            banner.character_slug &&
              characterByIdentity.get(banner.character_slug)?.name,
            ...(banner.wyrmspells ?? []).map((slug) =>
              wyrmspellNames.get(slug),
            ),
          ),
      ),
    );
  }, [banners, characters, wyrmspells, kind, status, search, today]);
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
          description="Every dated Limited Summon, Featured Return and wyrmspell banner, including those the game has already scheduled."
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
          <Stack gap="lg">
            <Group gap="sm" wrap="wrap">
              <TextInput
                placeholder="Search banners, characters and wyrmspells..."
                leftSection={<IoSearch />}
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                style={{ flex: 1, minWidth: 220 }}
              />
              <SegmentedControl
                value={kind}
                onChange={(value) => setKind(value as BannerKind | typeof ALL)}
                data={[
                  { value: ALL, label: 'All' },
                  ...BANNER_KIND_ORDER.map((value) => ({
                    value,
                    label: BANNER_KIND_LABEL[value],
                  })),
                ]}
              />
              <SegmentedControl
                value={status}
                onChange={(value) =>
                  setStatus(value as ScheduleStatus | typeof ALL)
                }
                data={[
                  { value: ALL, label: 'Any time' },
                  ...SCHEDULE_STATUSES.map((value) => ({
                    value,
                    label: SCHEDULE_STATUS_LABEL[value],
                  })),
                ]}
              />
            </Group>
            {months.length === 0 && (
              <Text c="dimmed" ta="center" py="xl">
                No banners match.
              </Text>
            )}
            {months.map(({ month, banners: monthBanners }) => (
              <Stack key={month} gap="sm">
                <Title order={2} size="h3">
                  {formatBannerMonth(month)}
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
          </Stack>
        </ListPageShell>
      </Stack>
    </Container>
  );
}
