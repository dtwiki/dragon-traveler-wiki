import { getTrialFateIcon, getTrialIcon } from '@/assets';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import {
  CardGridLoading,
  LoadingRegion,
} from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import DataFetchError from '@/components/ui/DataFetchError';
import FactionTag from '@/components/ui/FactionTag';
import RegionBadges from '@/components/ui/RegionBadges';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import { buildCharacterByIdentityMap } from '@/features/characters/utils/character-route';
import { WyrmCell } from '@/features/wiki/affection/components/HeartTrialBattleTable';
import {
  useTrialBattles,
  useTrials,
} from '@/features/wiki/hooks/use-wiki-data';
import StoryTeamLineup from '@/features/wiki/main-story/components/StoryTeamLineup';
import type {
  Trial,
  TrialBattleSet,
  TrialFate,
  TrialFloor,
} from '@/features/wiki/trials/types';
import {
  areaFloorRanges,
  describeBossFloors,
  formatOpenDays,
  formatTeamPowers,
  lineupFloor,
} from '@/features/wiki/trials/utils';
import type { DataFetchResult } from '@/hooks';
import { useTabParam } from '@/hooks/use-tab-param';
import { getLatestTimestamp } from '@/utils';
import {
  Badge,
  Container,
  Group,
  ScrollArea,
  SegmentedControl,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useMemo, useState } from 'react';

const FATE_ICON_SIZE = 28;

type CharacterByIdentity = ReturnType<typeof buildCharacterByIdentityMap>;

function FloorLineups({
  floor,
  characterByIdentity,
}: {
  floor: TrialFloor;
  characterByIdentity: CharacterByIdentity;
}) {
  return (
    <Table.ScrollContainer minWidth={560}>
      <Table striped verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Team</Table.Th>
            <Table.Th>Enemies</Table.Th>
            <Table.Th>Wyrm</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {floor.teams.map((team, index) => (
            <Table.Tr key={index}>
              <Table.Td w={120}>
                <Stack gap={0} style={{ whiteSpace: 'nowrap' }}>
                  <Text size="sm" fw={600}>
                    Team {index + 1}
                  </Text>
                  <Text size="xs" c="dimmed">
                    Power {team.power.toLocaleString()}
                  </Text>
                </Stack>
              </Table.Td>
              <Table.Td>
                <StoryTeamLineup
                  enemies={team.enemies ?? []}
                  characterByIdentity={characterByIdentity}
                  monsterIconFolder="trial"
                />
              </Table.Td>
              <Table.Td>
                <WyrmCell wyrm={team.wyrm} />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function BossFloors({
  trial,
  battles,
  characterByIdentity,
}: {
  trial: Trial;
  battles: TrialBattleSet;
  characterByIdentity: CharacterByIdentity;
}) {
  const [areaIndex, setAreaIndex] = useState(0);
  const ranges = useMemo(() => areaFloorRanges(battles.areas), [battles]);
  const area = battles.areas[areaIndex];
  if (!area) return null;
  const final = lineupFloor(area);
  const teamCount = Math.max(1, ...area.floors.map((f) => f.teams.length));

  return (
    <Stack gap="sm">
      <Group justify="space-between" align="flex-end" wrap="wrap">
        <Stack gap={2}>
          <Title order={3} size="h4">
            Boss floors
          </Title>
          <Text size="sm" c="dimmed">
            {trial.name} has {battles.floor_count.toLocaleString()} floors.{' '}
            {describeBossFloors(battles)}; the table lists each one's battle
            effect. Enemy power is the total of each team's enemies, without the
            enemy wyrm.
          </Text>
        </Stack>
        <Select
          label="Area"
          value={String(areaIndex)}
          onChange={(value) => setAreaIndex(Number(value ?? 0))}
          allowDeselect={false}
          w={300}
          data={battles.areas.map((entry, index) => ({
            value: String(index),
            label: `${index + 1}. ${entry.name} (floors ${ranges[index].first}–${ranges[index].last})`,
          }))}
        />
      </Group>
      {final && (
        <Stack gap="xs">
          <Text size="sm" fw={600}>
            Floor {final.floor} enemy lineup
            {final.teams.length > 1 ? 's' : ''}
          </Text>
          {final.effect && (
            <Text size="sm" c="dimmed">
              {final.effect}
            </Text>
          )}
          <FloorLineups
            floor={final}
            characterByIdentity={characterByIdentity}
          />
        </Stack>
      )}
      <Table.ScrollContainer minWidth={560}>
        <Table striped verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th w={72}>Floor</Table.Th>
              <Table.Th w={teamCount > 1 ? 260 : 140}>
                {teamCount > 1 ? 'Enemy power per team' : 'Enemy power'}
              </Table.Th>
              <Table.Th>Boss effect</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {area.floors.map((floor) => (
              <Table.Tr key={floor.floor}>
                <Table.Td>{floor.floor}</Table.Td>
                <Table.Td style={{ whiteSpace: 'nowrap' }}>
                  {formatTeamPowers(floor)}
                </Table.Td>
                <Table.Td>
                  <Text size="sm">{floor.effect ?? '—'}</Text>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Stack>
  );
}

function FateLine({ fate }: { fate: TrialFate }) {
  return (
    <Group gap="xs" wrap="nowrap" align="flex-start">
      <SafeImage
        src={fate.icon ? getTrialFateIcon(fate.icon) : undefined}
        alt=""
        w={FATE_ICON_SIZE}
        h={FATE_ICON_SIZE}
        fit="contain"
      />
      <Stack gap={2} style={{ minWidth: 0 }}>
        {fate.kind === 'faction_lock' ? (
          <Group gap={6} wrap="wrap">
            <Text size="sm" fw={600}>
              {fate.name}
            </Text>
            {fate.faction_slug && (
              <FactionTag faction={fate.faction_slug} size="xs" />
            )}
          </Group>
        ) : null}
        <Text size="sm" c={fate.kind === 'faction_lock' ? 'dimmed' : undefined}>
          {fate.effect}
        </Text>
      </Stack>
    </Group>
  );
}

function TrialPanel({
  trial,
  battles,
  battlesState,
  characterByIdentity,
}: {
  trial: Trial;
  battles?: TrialBattleSet;
  battlesState: Omit<DataFetchResult<TrialBattleSet[]>, 'data'>;
  characterByIdentity: CharacterByIdentity;
}) {
  const hasFates = trial.areas.some((area) => area.fates?.length);
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="md">
        <Group gap="md" wrap="nowrap" align="flex-start">
          {trial.icon && (
            <SafeImage
              src={getTrialIcon(trial.icon)}
              alt=""
              h={120}
              w={48}
              fit="contain"
            />
          )}
          <Stack gap={6}>
            <Group gap="sm" wrap="wrap">
              <Title order={2} size="h3">
                {trial.name}
              </Title>
              <RegionBadges
                isGlobal={trial.is_global}
                machineTranslated={trial.machine_translated}
              />
            </Group>
            <Group gap="xs" wrap="wrap">
              {trial.faction_slug && (
                <FactionTag faction={trial.faction_slug} />
              )}
              <Badge variant="default">
                Open: {formatOpenDays(trial.open_days)}
              </Badge>
              <Badge variant="default">{trial.areas.length} areas</Badge>
            </Group>
            {hasFates && (
              <Text size="sm" c="dimmed">
                Each area locks the team to the trial's faction and adds two
                Fate modifiers that change the battle.
              </Text>
            )}
          </Stack>
        </Group>
        <Table.ScrollContainer minWidth={hasFates ? 760 : 0}>
          <Table striped verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th w={48}>#</Table.Th>
                <Table.Th>Area</Table.Th>
                {hasFates && <Table.Th>Fates</Table.Th>}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {trial.areas.map((area, index) => (
                <Table.Tr key={`${area.name}-${index}`}>
                  <Table.Td style={{ verticalAlign: 'top' }}>
                    {index + 1}
                  </Table.Td>
                  <Table.Td style={{ verticalAlign: 'top', maxWidth: 360 }}>
                    <Text size="sm" fw={600}>
                      {area.name}
                    </Text>
                    {area.description && (
                      <Text size="xs" c="dimmed">
                        {area.description}
                      </Text>
                    )}
                  </Table.Td>
                  {hasFates && (
                    <Table.Td>
                      <Stack gap="xs">
                        {area.fates?.map((fate, fateIndex) => (
                          <FateLine key={fateIndex} fate={fate} />
                        ))}
                      </Stack>
                    </Table.Td>
                  )}
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        {battlesState.loading ? (
          <LoadingRegion label="Loading boss floors">
            <Stack gap="sm">
              <Skeleton height={20} width={160} radius="sm" />
              <Skeleton height={240} radius="md" />
            </Stack>
          </LoadingRegion>
        ) : battlesState.error ? (
          <DataFetchError
            title="Could not load the boss floors"
            message={battlesState.error.message}
            onRetry={battlesState.retry}
          />
        ) : (
          battles && (
            <BossFloors
              key={trial.slug}
              trial={trial}
              battles={battles}
              characterByIdentity={characterByIdentity}
            />
          )
        )}
      </Stack>
    </StaticSurface>
  );
}

function TrialsContent({ trials }: { trials: Trial[] }) {
  const slugs = useMemo(() => trials.map((trial) => trial.slug), [trials]);
  const [active, setActive] = useTabParam('trial', slugs[0] ?? '', slugs);
  const trial = trials.find((entry) => entry.slug === active) ?? trials[0];
  const battles = useTrialBattles();
  const { data: characters } = useCharacters();
  const characterByIdentity = useMemo(
    () => buildCharacterByIdentityMap(characters),
    [characters],
  );
  const trialBattles = battles.data.find((entry) => entry.slug === trial?.slug);
  return (
    <Stack gap="md">
      <ScrollArea type="auto" offsetScrollbars>
        <SegmentedControl
          value={trial?.slug ?? ''}
          onChange={setActive}
          data={trials.map((entry) => ({
            value: entry.slug,
            label: entry.name,
          }))}
        />
      </ScrollArea>
      {trial && (
        <TrialPanel
          trial={trial}
          battles={trialBattles}
          battlesState={battles}
          characterByIdentity={characterByIdentity}
        />
      )}
    </Stack>
  );
}

export default function TrialsPage() {
  const trials = useTrials();
  const mostRecentUpdate = useMemo(
    () => getLatestTimestamp(trials.data),
    [trials.data],
  );
  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Trials"
          timestamp={mostRecentUpdate}
          description="Wyrmbone Ruins and the six faction Trials: when each opens, its areas, the Fate modifiers of every area, and the boss floors with their enemy lineups."
        >
          <Group gap="xs">
            <ExportButton data={trials.data} filename="trials.json" />
            <DataCorrectionButton entityType="trial" />
          </Group>
        </ListPageHeader>
        <ListPageShell
          loading={trials.loading}
          error={trials.error}
          onRetry={trials.retry}
          errorTitle="Could not load the trials"
          hasData={trials.data.length > 0}
          emptyMessage="No trial data available yet."
          loadingFallback={<CardGridLoading cardHeight={110} />}
        >
          <TrialsContent trials={trials.data} />
        </ListPageShell>
      </Stack>
    </Container>
  );
}
