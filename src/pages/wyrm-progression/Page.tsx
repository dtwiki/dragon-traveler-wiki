import RichText from '@/components/common/RichText';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import FactionTag from '@/components/ui/FactionTag';
import ResourceBadge from '@/components/ui/ResourceBadge';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import {
  useDragonCrown,
  useStatusEffects,
  useStellarPower,
  useWyrms,
} from '@/features/wiki/hooks/use-wiki-data';
import type {
  CrownTrack,
  ProgressionResource,
  StellarRank,
  StellarTier,
} from '@/features/wiki/wyrm-progression/types';
import {
  formatStats,
  skillStepsByLevel,
} from '@/features/wiki/wyrm-progression/utils';
import { useTabParam } from '@/hooks/use-tab-param';
import { getLatestTimestamp } from '@/utils';
import {
  Anchor,
  Container,
  Group,
  ScrollArea,
  SegmentedControl,
  Stack,
  Table,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import { useMemo } from 'react';
import { Link } from 'react-router';

const TABS = ['stellar-power', 'dragon-crown'];
const FILES: Record<string, string> = {
  'stellar-power': 'stellar-power.json',
  'dragon-crown': 'dragon-crown.json',
};

function Resources({ resources }: { resources?: ProgressionResource[] }) {
  if (!resources?.length) {
    return (
      <Text size="sm" c="dimmed">
        —
      </Text>
    );
  }
  return (
    <Group gap={4}>
      {resources.map((resource) => (
        <ResourceBadge
          key={resource.resource_slug}
          slug={resource.resource_slug}
          quantity={resource.quantity}
          size="xs"
        />
      ))}
    </Group>
  );
}

function RankRow({ rank, tracks }: { rank: StellarRank; tracks: string[] }) {
  return (
    <Table.Tr>
      <Table.Td>{rank.rank}</Table.Td>
      <Table.Td>{rank.required_stars}</Table.Td>
      <Table.Td>{formatStats(rank.stats)}</Table.Td>
      {tracks.map((track) => {
        const upgrade = rank.upgrades.find((entry) => entry.name === track);
        return (
          <Table.Td key={track}>
            {upgrade ? (
              <Stack gap={4}>
                <Text size="sm">
                  {formatStats(upgrade.stats)} × {upgrade.levels}
                </Text>
                <Resources resources={upgrade.cost} />
              </Stack>
            ) : (
              <Text size="sm" c="dimmed">
                —
              </Text>
            )}
          </Table.Td>
        );
      })}
      <Table.Td>
        {rank.rewards.length ? (
          <Stack gap={4}>
            {rank.rewards.map((reward) => (
              <Stack key={reward.exp} gap={2}>
                <Text size="xs" c="dimmed">
                  At {reward.exp}/{rank.exp} EXP
                </Text>
                <Resources resources={reward.resources} />
              </Stack>
            ))}
          </Stack>
        ) : (
          <Text size="sm" c="dimmed">
            —
          </Text>
        )}
      </Table.Td>
    </Table.Tr>
  );
}

function StellarPowerTab({ tiers }: { tiers: StellarTier[] }) {
  const tracks = useMemo(() => {
    const names = new Set<string>();
    for (const tier of tiers) {
      for (const rank of tier.ranks) {
        for (const upgrade of rank.upgrades) names.add(upgrade.name);
      }
    }
    return [...names];
  }, [tiers]);
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        Stellar Power raises every Luminary's stats. Each rank unlocks at a
        total Wyrm star count. Within a rank, each stat track has its levels,
        and every level adds the gain shown for the cost shown. Rewards come at
        the EXP marks, and once the rank's EXP is full it advances to the next
        rank, which grants that rank's running bonus.
      </Text>
      {tiers.map((tier) => (
        <StaticSurface key={tier.slug} p={{ base: 'md', sm: 'lg' }}>
          <Stack gap="sm">
            <Title order={2} size="h4">
              {tier.name}
            </Title>
            <Table.ScrollContainer minWidth={720}>
              <Table striped verticalSpacing="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Rank</Table.Th>
                    <Table.Th>Total stars</Table.Th>
                    <Table.Th>Rank bonus</Table.Th>
                    {tracks.map((track) => (
                      <Table.Th key={track}>{track} (per level)</Table.Th>
                    ))}
                    <Table.Th>Rewards</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {tier.ranks.map((rank) => (
                    <RankRow key={rank.rank} rank={rank} tracks={tracks} />
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Stack>
        </StaticSurface>
      ))}
    </Stack>
  );
}

function CoreTable({ track }: { track: CrownTrack }) {
  return (
    <Table.ScrollContainer minWidth={560}>
      <Table striped verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Level</Table.Th>
            <Table.Th>Bonus (all Luminaries)</Table.Th>
            <Table.Th>Cost</Table.Th>
            <Table.Th>Faction level cap</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {track.levels.map((level) => (
            <Table.Tr key={level.level}>
              <Table.Td>{level.level}</Table.Td>
              <Table.Td>{formatStats(level.stats)}</Table.Td>
              <Table.Td>
                <Resources resources={level.cost} />
              </Table.Td>
              <Table.Td>{level.faction_level_cap ?? '—'}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function FactionTrack({ track }: { track: CrownTrack }) {
  const { data: wyrms } = useWyrms();
  const { data: statusEffects } = useStatusEffects();
  const wyrm = wyrms.find((entry) => entry.slug === track.wyrm_slug);
  const wyrmName = wyrm?.name ?? track.wyrm_slug;
  const skills = track.skills ?? [];
  const steps = useMemo(
    () => skillStepsByLevel(track.skills ?? []),
    [track.skills],
  );
  return (
    <Stack gap="md">
      <Stack gap={4}>
        {track.wyrm_slug && (
          <Text size="sm">
            Wyrm star requirements are for{' '}
            <Anchor component={Link} to={`/wyrms/${track.wyrm_slug}`}>
              {wyrmName}
            </Anchor>
            , counted across all three phases like its star upgrades (★13 is the
            first Final Phase star).
          </Text>
        )}
        {track.substitutes?.length ? (
          <Group gap={4}>
            <Text size="sm" c="dimmed">
              Can stand in for missing Dragon Souls:
            </Text>
            {track.substitutes.map((slug) => (
              <ResourceBadge key={slug} slug={slug} size="xs" />
            ))}
          </Group>
        ) : null}
      </Stack>
      {skills.length > 0 && (
        <Stack gap="xs">
          <Title order={3} size="h5">
            Skills
          </Title>
          {skills.map((skill) => (
            <Stack key={skill.name} gap={2}>
              <Text size="sm" fw={600}>
                {skill.name}{' '}
                <Text span size="xs" c="dimmed">
                  Unlocks at Lv. {skill.levels[0]}
                  {skill.levels.length > 1 &&
                    `, levels up at ${skill.levels.slice(1).join(', ')}`}
                </Text>
              </Text>
              <RichText
                text={skill.description}
                statusEffects={statusEffects}
              />
            </Stack>
          ))}
        </Stack>
      )}
      <Table.ScrollContainer minWidth={720}>
        <Table striped verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Level</Table.Th>
              <Table.Th>Bonus</Table.Th>
              <Table.Th>Cost</Table.Th>
              <Table.Th>Requires</Table.Th>
              <Table.Th>Skill</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {track.levels.map((level) => (
              <Table.Tr key={level.level}>
                <Table.Td>{level.level}</Table.Td>
                <Table.Td>{formatStats(level.stats)}</Table.Td>
                <Table.Td>
                  <Resources resources={level.cost} />
                </Table.Td>
                <Table.Td>
                  <Text size="sm">
                    {[
                      level.core_level !== undefined &&
                        `Core Lv. ${level.core_level}`,
                      level.wyrm_star !== undefined &&
                        `${wyrmName} ★${level.wyrm_star}`,
                    ]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Text size="sm">
                    {steps
                      .get(level.level)
                      ?.map((step) => `${step.name} Lv. ${step.skillLevel}`)
                      .join(', ') ?? '—'}
                  </Text>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Stack>
  );
}

function DragonCrownTab({ tracks }: { tracks: CrownTrack[] }) {
  const slugs = useMemo(() => tracks.map((track) => track.slug), [tracks]);
  const [active, setActive] = useTabParam(
    'track',
    slugs[0] ?? 'dragon_crown',
    slugs,
  );
  const track = tracks.find((entry) => entry.slug === active) ?? tracks[0];
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        The Dragon Crown core raises every Luminary's ATK and HP, and its level
        caps every faction's level. Each faction level raises that faction's
        stats. A faction level needs the core level shown and, from some levels,
        a star of the faction's Final Phase Wyrm. Costs are what reaching each
        level takes.
      </Text>
      <ScrollArea type="auto" offsetScrollbars>
        <SegmentedControl
          value={track?.slug ?? ''}
          onChange={setActive}
          data={tracks.map((entry) => ({
            value: entry.slug,
            label: entry.faction_slug ? (
              <FactionTag faction={entry.faction_slug} size="sm" />
            ) : (
              entry.name
            ),
          }))}
        />
      </ScrollArea>
      {track && (
        <StaticSurface p={{ base: 'md', sm: 'lg' }}>
          <Stack gap="sm">
            <Title order={2} size="h4">
              {track.name}
            </Title>
            {track.faction_slug ? (
              <FactionTrack track={track} />
            ) : (
              <CoreTable track={track} />
            )}
          </Stack>
        </StaticSurface>
      )}
    </Stack>
  );
}

export default function WyrmProgressionPage() {
  const stellar = useStellarPower();
  const crown = useDragonCrown();
  const [tab, setTab] = useTabParam('tab', 'stellar-power', TABS);
  const active = tab === 'dragon-crown' ? crown : stellar;
  const mostRecentUpdate = useMemo(
    () => getLatestTimestamp([...stellar.data, ...crown.data]),
    [stellar.data, crown.data],
  );
  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Wyrm Progression"
          timestamp={mostRecentUpdate}
          description="Stellar Power ranks unlocked by total Wyrm stars, and the Dragon Crown core and faction levels."
        >
          <Group gap="xs">
            <ExportButton data={active.data} filename={FILES[tab]} />
            <DataCorrectionButton entityType="wyrm progression" />
          </Group>
        </ListPageHeader>
        <Tabs value={tab} onChange={setTab} keepMounted={false}>
          <Tabs.List>
            <Tabs.Tab value="stellar-power">Stellar Power</Tabs.Tab>
            <Tabs.Tab value="dragon-crown">Dragon Crown</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="stellar-power" pt="md">
            <ListPageShell
              loading={stellar.loading}
              error={stellar.error}
              onRetry={stellar.retry}
              errorTitle="Could not load Stellar Power"
              hasData={stellar.data.length > 0}
              emptyMessage="No Stellar Power data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <StellarPowerTab tiers={stellar.data} />
            </ListPageShell>
          </Tabs.Panel>
          <Tabs.Panel value="dragon-crown" pt="md">
            <ListPageShell
              loading={crown.loading}
              error={crown.error}
              onRetry={crown.retry}
              errorTitle="Could not load the Dragon Crown"
              hasData={crown.data.length > 0}
              emptyMessage="No Dragon Crown data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <DragonCrownTab tracks={crown.data} />
            </ListPageShell>
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Container>
  );
}
