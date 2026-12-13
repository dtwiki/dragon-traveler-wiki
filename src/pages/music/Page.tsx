import { getMusicCover, getMusicTrack } from '@/assets';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import RegionBadges from '@/components/ui/RegionBadges';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import { isUpcoming } from '@/features/wiki/cosmetics/utils';
import { useMusicTracks } from '@/features/wiki/hooks/use-wiki-data';
import {
  matchesMusicSearch,
  pauseOtherAudio,
} from '@/features/wiki/music/utils';
import { useSearchParamText } from '@/hooks/use-search-param-filter';
import { getLatestTimestamp } from '@/utils';
import {
  Badge,
  Container,
  Group,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import { useMemo, useState } from 'react';
import { useRegionFiltered } from '@/hooks/use-region-filter';
import { formatIsoDate } from '@/utils/timestamps';

const COVER_SIZE = 96;

export default function MusicPage() {
  const { data: allTracks, loading, error, retry } = useMusicTracks();
  const tracks = useRegionFiltered(allTracks);
  const [search, setSearch] = useState('');
  useSearchParamText(setSearch);
  const today = new Date().toISOString().slice(0, 10);

  const filtered = useMemo(
    () => tracks.filter((track) => matchesMusicSearch(track, search)),
    [tracks, search],
  );
  const mostRecentUpdate = useMemo(() => getLatestTimestamp(tracks), [tracks]);

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Music"
          timestamp={mostRecentUpdate}
          description="Every track of the in-game music player. Each plays on a seamless loop, as in the game."
        >
          <Group gap="xs">
            <ExportButton data={tracks} filename="music.json" />
            <DataCorrectionButton entityType="music track" />
          </Group>
        </ListPageHeader>

        <ListPageShell
          loading={loading}
          error={error}
          onRetry={retry}
          errorTitle="Could not load the music"
          hasData={tracks.length > 0}
          emptyMessage="No music data available yet."
          loadingFallback={<CardGridLoading cardHeight={140} />}
        >
          <FilteredListShell
            count={filtered.length}
            noun="track"
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search tracks..."
            emptyMessage="No tracks match the search."
            onResetFilters={() => setSearch('')}
            resetLabel="Clear search"
          >
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
              {filtered.map((track) => (
                <StaticSurface key={track.slug} p="sm">
                  <Group gap="sm" wrap="nowrap" align="flex-start">
                    <SafeImage
                      src={getMusicCover(track.slug)}
                      alt=""
                      w={COVER_SIZE}
                      h={COVER_SIZE}
                      radius="sm"
                      fit="cover"
                      loading="lazy"
                    />
                    <Stack gap={6} style={{ flex: 1, minWidth: 0 }}>
                      <Text fw={700} lineClamp={2}>
                        {track.name}
                      </Text>
                      {track.description && (
                        <Text size="xs" c="dimmed" lineClamp={2}>
                          {track.description}
                        </Text>
                      )}
                      <Group gap={4}>
                        {isUpcoming(track, today) && (
                          <Badge variant="light" color="blue" size="sm">
                            Unlocks{' '}
                            <time dateTime={track.release_date ?? undefined}>
                              {formatIsoDate(track.release_date ?? '')}
                            </time>
                          </Badge>
                        )}
                        {track.tw_release_date && (
                          <Badge variant="light" color="gray" size="sm">
                            TW release{' '}
                            <time dateTime={track.tw_release_date}>
                              {formatIsoDate(track.tw_release_date)}
                            </time>
                          </Badge>
                        )}
                        <RegionBadges
                          isGlobal={track.is_global}
                          machineTranslated={track.machine_translated}
                        />
                      </Group>
                      <audio
                        controls
                        loop
                        preload="none"
                        src={getMusicTrack(track.slug)}
                        aria-label={track.name}
                        onPlay={(event) => pauseOtherAudio(event.currentTarget)}
                        className="dt-audio-player"
                      />
                    </Stack>
                  </Group>
                </StaticSurface>
              ))}
            </SimpleGrid>
          </FilteredListShell>
        </ListPageShell>
      </Stack>
    </Container>
  );
}
