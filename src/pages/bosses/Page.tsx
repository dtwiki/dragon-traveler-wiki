import { getBossPortrait } from '@/assets';
import EntitySummaryCard from '@/components/common/EntitySummaryCard';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import FactionTag from '@/components/ui/FactionTag';
import RegionBadges from '@/components/ui/RegionBadges';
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
import { useSearchParamText } from '@/hooks/use-search-param-filter';
import { useRegionFiltered } from '@/hooks/use-region-filter';
import RegionNote from '@/components/common/RegionNote';
import { getLatestTimestamp } from '@/utils';
import {
  Badge,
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
          {boss.upcoming && (
            <Badge variant="light" color="blue" size="sm">
              Upcoming
            </Badge>
          )}
          {isFactionSlug(boss.faction_slug) && (
            <FactionTag faction={boss.faction_slug} size="xs" />
          )}
          {lastRun && (
            <Badge variant="light" color="gray" size="sm">
              {runs.length > 1 ? `Last run ${lastRun.start}` : lastRun.start}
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
  const [mode, setMode] = useState<BossMode | typeof ALL>(ALL);
  useSearchParamText(setSearch);
  const listedBosses = useRegionFiltered(bosses);

  const groups = useMemo(() => {
    const matches = listedBosses.filter(
      (boss) =>
        (mode === ALL || boss.mode === mode) && matchesBossSearch(boss, search),
    );
    return BOSS_MODE_ORDER.map((value) => ({
      mode: value,
      bosses: matches.filter((boss) => boss.mode === value),
    })).filter((group) => group.bosses.length > 0);
  }, [listedBosses, mode, search]);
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
          <Stack gap="lg">
            <RegionNote items={bosses} noun="bosses" />
            <Group gap="sm" wrap="wrap">
              <TextInput
                placeholder="Search bosses, skills and events..."
                leftSection={<IoSearch />}
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                style={{ flex: 1, minWidth: 220 }}
              />
              <SegmentedControl
                value={mode}
                onChange={(value) => setMode(value as BossMode | typeof ALL)}
                data={[
                  { value: ALL, label: 'All' },
                  ...BOSS_MODE_ORDER.map((value) => ({
                    value,
                    label: BOSS_MODE_LABEL[value],
                  })),
                ]}
              />
            </Group>
            {groups.length === 0 && (
              <Text c="dimmed" ta="center" py="xl">
                No bosses match.
              </Text>
            )}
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
          </Stack>
        </ListPageShell>
      </Stack>
    </Container>
  );
}
