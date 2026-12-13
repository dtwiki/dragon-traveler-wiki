import { getBossPortrait } from '@/assets';
import EntitySummaryCard from '@/components/common/EntitySummaryCard';
import EntityFilter from '@/components/common/EntityFilter';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import FactionTag from '@/components/ui/FactionTag';
import RegionBadges from '@/components/ui/RegionBadges';
import StatusBadge from '@/components/ui/StatusBadge';
import { PAGE_WIDTH } from '@/constants/ui';
import type { Boss, BossMode } from '@/features/wiki/bosses/types';
import {
  BOSS_MODE_LABEL,
  BOSS_MODE_ORDER,
  bossPath,
  datedRuns,
  isFactionSlug,
  matchesBossSearch,
} from '@/features/wiki/bosses/utils';
import { useBosses } from '@/features/wiki/hooks/use-wiki-data';
import { useChipFilters } from '@/hooks';
import { useSearchParamText } from '@/hooks/use-search-param-filter';
import { useRegionFiltered } from '@/hooks/use-region-filter';
import RegionNote from '@/components/common/RegionNote';
import { getLatestTimestamp } from '@/utils';
import { matchesChips } from '@/utils/chip-filters';
import { formatIsoDate } from '@/utils/timestamps';
import {
  Badge,
  Container,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useMemo, useState } from 'react';

const FILTER_KEYS = ['modes'] as const;
const FILTER_GROUPS = [
  {
    key: 'modes',
    label: 'Mode',
    options: BOSS_MODE_ORDER,
    labelFn: (mode: string) => BOSS_MODE_LABEL[mode as BossMode],
  },
];

function BossCard({ boss }: { boss: Boss }) {
  const runs = datedRuns(boss);
  const lastRun = runs.at(-1);
  return (
    <EntitySummaryCard
      to={bossPath(boss.slug)}
      title={boss.name}
      imageSrc={getBossPortrait(boss.slug)}
      imageAlt=""
      reserveImageSpace
      metadata={
        <Group gap={4}>
          {boss.upcoming && <StatusBadge status="upcoming" />}
          {isFactionSlug(boss.faction_slug) && (
            <FactionTag faction={boss.faction_slug} size="xs" />
          )}
          {lastRun && (
            <Badge variant="light" color="gray" size="sm">
              {runs.length > 1
                ? `Last run ${formatIsoDate(lastRun.start)}`
                : formatIsoDate(lastRun.start)}
            </Badge>
          )}
          <RegionBadges
            isGlobal={boss.is_global}
            machineTranslated={boss.machine_translated}
          />
        </Group>
      }
      description={
        <Text size="xs" c="dimmed">
          {boss.skills.length} {boss.skills.length === 1 ? 'skill' : 'skills'}
          {boss.levels?.length ? ` · ${boss.levels.length} levels` : ''}
        </Text>
      }
    />
  );
}

export default function BossesPage() {
  const { data: bosses, loading, error, retry } = useBosses();
  const [search, setSearch] = useState('');
  const filters = useChipFilters(FILTER_KEYS);
  const { modes } = filters.selected;
  useSearchParamText(setSearch);
  const listedBosses = useRegionFiltered(bosses);

  const matches = useMemo(
    () =>
      listedBosses.filter(
        (boss) =>
          matchesChips(modes, boss.mode) && matchesBossSearch(boss, search),
      ),
    [listedBosses, modes, search],
  );
  const groups = BOSS_MODE_ORDER.map((value) => ({
    mode: value,
    bosses: matches.filter((boss) => boss.mode === value),
  })).filter((group) => group.bosses.length > 0);
  const mostRecentUpdate = useMemo(() => getLatestTimestamp(bosses), [bosses]);

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Bosses"
          timestamp={mostRecentUpdate}
          description="The Weekly Battle bosses, the Guild Boss and every Boss Challenge event boss, with their skills and strategy."
        >
          <Group gap="xs">
            <ExportButton data={bosses} filename="bosses.json" />
            <DataCorrectionButton entityType="boss" />
          </Group>
        </ListPageHeader>

        <ListPageShell
          loading={loading}
          error={error}
          onRetry={retry}
          errorTitle="Could not load the bosses"
          hasData={bosses.length > 0}
          emptyMessage="No boss data available yet."
          loadingFallback={<CardGridLoading cardHeight={110} />}
        >
          <Stack gap="md">
            <RegionNote items={bosses} noun="bosses" />
            <FilteredListShell
              count={matches.length}
              noun="boss"
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search bosses, skills and events..."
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
              {groups.map((group) => (
                <Stack key={group.mode} gap="sm">
                  <Title order={2} size="h3">
                    {BOSS_MODE_LABEL[group.mode]}
                  </Title>
                  <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
                    {group.bosses.map((boss) => (
                      <BossCard key={boss.slug} boss={boss} />
                    ))}
                  </SimpleGrid>
                </Stack>
              ))}
            </FilteredListShell>
          </Stack>
        </ListPageShell>
      </Stack>
    </Container>
  );
}
