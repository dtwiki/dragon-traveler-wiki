import { getRiftWeatherIcon } from '@/assets';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import FactionTag from '@/components/ui/FactionTag';
import RegionBadges from '@/components/ui/RegionBadges';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { CARD_GRID_COLS, PAGE_WIDTH } from '@/constants/ui';
import {
  useOracleScrolls,
  useRiftSeasons,
  useRiftWeather,
} from '@/features/wiki/hooks/use-wiki-data';
import type { OracleScroll } from '@/features/wiki/relics/types';
import type { RiftSeason, RiftWeather } from '@/features/wiki/trials/types';
import { seasonStatus } from '@/features/wiki/trials/utils';
import type { SeasonStatus } from '@/features/wiki/trials/utils';
import { useTabParam } from '@/hooks/use-tab-param';
import { getLatestTimestamp } from '@/utils';
import {
  Anchor,
  Badge,
  Container,
  Group,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import { useMemo } from 'react';
import { Link } from 'react-router';

const TABS = ['weather', 'seasons'];
const WEATHER_ICON_SIZE = 48;
const STATUS_COLOR: Record<SeasonStatus, string> = {
  past: 'gray',
  current: 'green',
  upcoming: 'blue',
};
const STATUS_LABEL: Record<SeasonStatus, string> = {
  past: 'Ended',
  current: 'Current',
  upcoming: 'Upcoming',
};

function WeatherTab({ weather }: { weather: RiftWeather[] }) {
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        The weather in the Temporal Rift boosts one faction's Luminaries in
        battle.
      </Text>
      <SimpleGrid cols={CARD_GRID_COLS} spacing="md">
        {weather.map((entry) => (
          <StaticSurface key={entry.slug} p="md">
            <Group gap="md" wrap="nowrap" align="flex-start">
              <SafeImage
                src={entry.icon ? getRiftWeatherIcon(entry.icon) : undefined}
                alt=""
                w={WEATHER_ICON_SIZE}
                h={WEATHER_ICON_SIZE}
                fit="contain"
              />
              <Stack gap={6} style={{ minWidth: 0 }}>
                <Group gap="xs" wrap="wrap">
                  <Title order={3} size="h4">
                    {entry.name}
                  </Title>
                  {entry.faction_slug && (
                    <FactionTag faction={entry.faction_slug} size="xs" />
                  )}
                  <RegionBadges
                    isGlobal={entry.is_global}
                    machineTranslated={entry.machine_translated}
                  />
                </Group>
                <Text size="sm">{entry.effect}</Text>
              </Stack>
            </Group>
          </StaticSurface>
        ))}
      </SimpleGrid>
    </Stack>
  );
}

function SeasonsTab({
  seasons,
  scrolls,
}: {
  seasons: RiftSeason[];
  scrolls: OracleScroll[];
}) {
  const today = new Date().toISOString().slice(0, 10);
  const scrollBySeason = useMemo(
    () =>
      new Map(
        scrolls
          .filter((scroll) => scroll.rift_season !== undefined)
          .map((scroll) => [scroll.rift_season, scroll]),
      ),
    [scrolls],
  );
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          Each season lasts about two months. Its oracle scroll is the one whose
          relics score Time Rift points that season.
        </Text>
        <Table.ScrollContainer minWidth={640}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Season</Table.Th>
                <Table.Th>Dates</Table.Th>
                <Table.Th>Oracle scroll</Table.Th>
                <Table.Th>Status</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {seasons.map((season) => {
                const status = seasonStatus(season, today);
                const scroll = scrollBySeason.get(season.season);
                return (
                  <Table.Tr key={season.slug}>
                    <Table.Td>
                      <Text size="sm" fw={600}>
                        Season {season.season}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {season.name}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: 'nowrap' }}>
                      {season.start_date} – {season.end_date}
                    </Table.Td>
                    <Table.Td>
                      {scroll ? (
                        <Anchor
                          component={Link}
                          to={`/oracle-scrolls/${scroll.slug}`}
                          size="sm"
                        >
                          {scroll.name}
                        </Anchor>
                      ) : (
                        <Text size="sm" c="dimmed">
                          —
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Badge variant="light" color={STATUS_COLOR[status]}>
                        {STATUS_LABEL[status]}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
    </StaticSurface>
  );
}

export default function TemporalRiftPage() {
  const weather = useRiftWeather();
  const seasons = useRiftSeasons();
  const scrolls = useOracleScrolls();
  const [tab, setTab] = useTabParam('tab', 'weather', TABS);
  const mostRecentUpdate = useMemo(
    () => getLatestTimestamp([...weather.data, ...seasons.data]),
    [weather.data, seasons.data],
  );
  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Temporal Rift"
          timestamp={mostRecentUpdate}
          description="The Temporal Rift's weather and the faction each one boosts, plus every season with its dates and oracle scroll."
        >
          <Group gap="xs">
            <ExportButton
              data={tab === 'seasons' ? seasons.data : weather.data}
              filename={
                tab === 'seasons' ? 'rift-seasons.json' : 'rift-weather.json'
              }
            />
            <DataCorrectionButton entityType="temporal rift" />
          </Group>
        </ListPageHeader>
        <Tabs value={tab} onChange={setTab} keepMounted={false}>
          <Tabs.List>
            <Tabs.Tab value="weather">Weather</Tabs.Tab>
            <Tabs.Tab value="seasons">Seasons</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="weather" pt="md">
            <ListPageShell
              loading={weather.loading}
              error={weather.error}
              onRetry={weather.retry}
              errorTitle="Could not load the Temporal Rift weather"
              hasData={weather.data.length > 0}
              emptyMessage="No Temporal Rift weather data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <WeatherTab weather={weather.data} />
            </ListPageShell>
          </Tabs.Panel>
          <Tabs.Panel value="seasons" pt="md">
            <ListPageShell
              loading={seasons.loading}
              error={seasons.error}
              onRetry={seasons.retry}
              errorTitle="Could not load the Temporal Rift seasons"
              hasData={seasons.data.length > 0}
              emptyMessage="No Temporal Rift season data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <SeasonsTab seasons={seasons.data} scrolls={scrolls.data} />
            </ListPageShell>
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Container>
  );
}
