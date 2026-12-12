import EntitySummaryCard from '@/components/common/EntitySummaryCard';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import RegionBadges from '@/components/ui/RegionBadges';
import { PAGE_WIDTH } from '@/constants/ui';
import { useMainStory } from '@/features/wiki/hooks/use-wiki-data';
import type { MainStoryChapter } from '@/features/wiki/main-story/types';
import {
  mainStoryPath,
  matchesChapterSearch,
  peakPower,
} from '@/features/wiki/main-story/utils';
import { useSearchParamText } from '@/hooks/use-search-param-filter';
import { getLatestTimestamp } from '@/utils';
import {
  Badge,
  Container,
  Group,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { useMemo, useState } from 'react';
import { IoSearch } from 'react-icons/io5';
import { useRegionFiltered } from '@/hooks/use-region-filter';

function ChapterCard({ chapter }: { chapter: MainStoryChapter }) {
  const stories = chapter.stages.filter((stage) => stage.story).length;
  return (
    <EntitySummaryCard
      to={mainStoryPath(chapter.slug)}
      title={chapter.name}
      metadata={
        <Group gap={4}>
          <Badge variant="light" color="gray" size="sm">
            Chapter {chapter.chapter}
          </Badge>
          {stories > 0 && (
            <Badge variant="light" color="grape" size="sm">
              {stories} story {stories === 1 ? 'stage' : 'stages'}
            </Badge>
          )}
          <RegionBadges
            isGlobal={chapter.is_global}
            machineTranslated={chapter.machine_translated}
          />
        </Group>
      }
      description={
        <Text size="xs" c="dimmed">
          {chapter.stage_count} stages · Enemy power up to{' '}
          {peakPower(chapter).toLocaleString()}
        </Text>
      }
    />
  );
}

export default function MainStoryPage() {
  const { data: allChapters, loading, error, retry } = useMainStory();
  const chapters = useRegionFiltered(allChapters);
  const [search, setSearch] = useState('');
  useSearchParamText(setSearch);

  const matches = useMemo(
    () => chapters.filter((chapter) => matchesChapterSearch(chapter, search)),
    [chapters, search],
  );
  const mostRecentUpdate = useMemo(
    () => getLatestTimestamp(chapters),
    [chapters],
  );

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Main Story"
          timestamp={mostRecentUpdate}
          description="Every chapter of the main story campaign, with the enemy power, rewards and unlock requirements of its boss stages and the enemy lineups of its final and story stages."
        >
          <Group gap="xs">
            <ExportButton data={chapters} filename="main-story.json" />
            <DataCorrectionButton entityType="main story chapter" />
          </Group>
        </ListPageHeader>

        <ListPageShell
          loading={loading}
          error={error}
          onRetry={retry}
          errorTitle="Could not load the main story"
          hasData={chapters.length > 0}
          emptyMessage="No main story data available yet."
          loadingFallback={<CardGridLoading cardHeight={90} />}
        >
          <Stack gap="lg">
            <TextInput
              placeholder="Search chapters by name or number..."
              leftSection={<IoSearch />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
            />
            {matches.length === 0 ? (
              <Text c="dimmed" ta="center" py="xl">
                No chapters match.
              </Text>
            ) : (
              <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
                {matches.map((chapter) => (
                  <ChapterCard key={chapter.slug} chapter={chapter} />
                ))}
              </SimpleGrid>
            )}
          </Stack>
        </ListPageShell>
      </Stack>
    </Container>
  );
}
