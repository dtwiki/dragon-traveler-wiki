import { getRunestoneIcon } from '@/assets';
import ItemSourceBadges from '@/features/wiki/item-sources/components/ItemSourceBadges';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import QualityIcon from '@/components/ui/QualityIcon';
import ResourceBadge from '@/components/ui/ResourceBadge';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import {
  useRunestoneSummons,
  useRunestones,
} from '@/features/wiki/hooks/use-wiki-data';
import type {
  Runestone,
  RunestoneResource,
  RunestoneSummonLevel,
  RunestoneTier,
} from '@/features/wiki/runestones/types';
import {
  affixRange,
  formatBonus,
  summonRewards,
} from '@/features/wiki/runestones/utils';
import { useTabParam } from '@/hooks/use-tab-param';
import { getLatestTimestamp } from '@/utils';
import {
  Badge,
  Group,
  Container,
  NumberInput,
  Progress,
  ScrollArea,
  SegmentedControl,
  Slider,
  Stack,
  Table,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import { useMemo, useState } from 'react';

const TIER_ICON_SIZE = 32;
const TABS = ['runestones', 'summon'];
const NO_WRAP = { whiteSpace: 'nowrap' } as const;

function Resources({ resources }: { resources?: RunestoneResource[] }) {
  if (!resources?.length) return null;
  return (
    <>
      {resources.map((resource) => (
        <ResourceBadge
          key={resource.resource_slug}
          slug={resource.resource_slug}
          quantity={resource.quantity}
          size="xs"
        />
      ))}
    </>
  );
}

function TierEffect({ tier, bonus }: { tier: RunestoneTier; bonus: string }) {
  return (
    <Stack gap={2}>
      {tier.stats?.map((stat) => (
        <Text key={stat.stat} size="sm" style={NO_WRAP}>
          {stat.stat} +{stat.value}
        </Text>
      ))}
      {tier.artifact_bonus != null && (
        <Text size="sm">
          {bonus} {formatBonus(tier.artifact_bonus)}
        </Text>
      )}
    </Stack>
  );
}

function TierRow({
  tier,
  runestone,
}: {
  tier: RunestoneTier;
  runestone: Runestone;
}) {
  return (
    <Table.Tr>
      <Table.Td>
        <Group gap="xs" wrap="nowrap">
          <SafeImage
            src={tier.icon ? getRunestoneIcon(tier.icon) : undefined}
            alt=""
            w={TIER_ICON_SIZE}
            h={TIER_ICON_SIZE}
            fit="contain"
            loading="lazy"
          />
          <Stack gap={0}>
            <Group gap={4} wrap="nowrap">
              <Text size="sm" fw={600} style={NO_WRAP}>
                Tier {tier.tier}
              </Text>
              <QualityIcon quality={tier.quality} size={16} />
            </Group>
            {tier.stars ? (
              <Text size="xs" c="dimmed">
                {'★'.repeat(tier.stars)}
              </Text>
            ) : null}
          </Stack>
        </Group>
      </Table.Td>
      <Table.Td>
        <TierEffect tier={tier} bonus={runestone.bonus} />
      </Table.Td>
      <Table.Td>
        {tier.mutation ? (
          <Text size="sm">
            {runestone.bonus} {formatBonus(tier.mutation.artifact_bonus)}
          </Text>
        ) : (
          '—'
        )}
      </Table.Td>
      <Table.Td>
        {tier.affixes?.length ? (
          <Stack gap={2}>
            {tier.affixes.map((affix) => (
              <Text key={affix.stat} size="sm" style={NO_WRAP}>
                {affix.stat} +{affixRange(affix)}
              </Text>
            ))}
          </Stack>
        ) : (
          '—'
        )}
      </Table.Td>
      <Table.Td>
        {tier.forge ? (
          <Stack gap={4}>
            <Text size="xs">
              {tier.forge.consumes}× Tier {tier.tier - 1}
              {tier.forge.slots_required
                ? ` · ${tier.forge.slots_required} slots`
                : ''}
            </Text>
            <Group gap={4}>
              <Resources resources={tier.forge.resources} />
            </Group>
          </Stack>
        ) : (
          '—'
        )}
      </Table.Td>
      <Table.Td>
        {tier.dismantle ? (
          <Group gap={4}>
            {tier.dismantle.runestones ? (
              <Text size="xs">
                {tier.dismantle.runestones}× Tier {tier.tier - 1}
              </Text>
            ) : null}
            <Resources resources={tier.dismantle.resources} />
          </Group>
        ) : (
          '—'
        )}
      </Table.Td>
    </Table.Tr>
  );
}

function RunestoneTable({ runestone }: { runestone: Runestone }) {
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Group gap="sm" wrap="nowrap">
          <SafeImage
            src={runestone.icon ? getRunestoneIcon(runestone.icon) : undefined}
            alt=""
            w={28}
            h={28}
            fit="contain"
          />
          <Title order={2} size="h3">
            {runestone.name}
          </Title>
        </Group>
        <Text size="sm" c="dimmed">
          {runestone.tiers.some((tier) => tier.mutation)
            ? `Adds flat ${runestone.name}. A forge can mutate it into a "+" runestone that gives ${runestone.bonus} instead.`
            : `Gives ${runestone.bonus}.`}{' '}
          Affixes roll randomly; the range runs from the lowest to the highest
          grade.
        </Text>
        <ItemSourceBadges slugs={runestone.sources} />
        <Table.ScrollContainer minWidth={900}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Tier</Table.Th>
                <Table.Th>Effect</Table.Th>
                <Table.Th>"+" mutation</Table.Th>
                <Table.Th>Affixes</Table.Th>
                <Table.Th>Forge from the tier below</Table.Th>
                <Table.Th>Dismantle</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {runestone.tiers.map((tier) => (
                <TierRow key={tier.tier} tier={tier} runestone={runestone} />
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
    </StaticSurface>
  );
}

function RunestonesTab({ runestones }: { runestones: Runestone[] }) {
  const slugs = useMemo(
    () => runestones.map((entry) => entry.slug),
    [runestones],
  );
  const [activeType, setActiveType] = useTabParam(
    'type',
    slugs[0] ?? '',
    slugs,
  );
  const runestone =
    runestones.find((entry) => entry.slug === activeType) ?? runestones[0];
  return (
    <Stack gap="md">
      <ScrollArea type="auto" offsetScrollbars>
        <SegmentedControl
          value={runestone?.slug ?? ''}
          onChange={setActiveType}
          data={runestones.map((entry) => ({
            value: entry.slug,
            label: entry.name,
          }))}
        />
      </ScrollArea>
      {runestone && <RunestoneTable runestone={runestone} />}
    </Stack>
  );
}

function SummonLevelCard({ level }: { level: RunestoneSummonLevel }) {
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Group gap="xs">
          <Title order={2} size="h3">
            {level.name}
          </Title>
          <Badge variant="light" color="gray">
            Level up: {level.draws_required} draws, {level.slots_required} slots
          </Badge>
        </Group>
        {level.odds.map((odds) => (
          <Stack key={odds.reward} gap={2}>
            <Group justify="space-between" gap="xs">
              {odds.resource_slug ? (
                <ResourceBadge slug={odds.resource_slug} size="sm" />
              ) : (
                <Text size="sm">{odds.reward}</Text>
              )}
              <Text size="sm" fw={600}>
                {odds.chance}%
              </Text>
            </Group>
            <Progress value={odds.chance} size="sm" />
          </Stack>
        ))}
      </Stack>
    </StaticSurface>
  );
}

function SummonTab({ levels }: { levels: RunestoneSummonLevel[] }) {
  const maxLevel = levels.at(-1)?.level ?? 1;
  const [levelNumber, setLevelNumber] = useState(1);
  const level =
    levels.find((entry) => entry.level === levelNumber) ?? levels[0];
  const rewards = useMemo(() => summonRewards(levels), [levels]);

  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        Runestone Summon spends Ring of Inspiration. The pool levels up once you
        have made enough draws at the current level and unlocked enough
        Runestone slots, and higher levels favour higher tiers.
      </Text>
      <Group gap="md" align="flex-end">
        <NumberInput
          label="Pool level"
          min={1}
          max={maxLevel}
          value={levelNumber}
          onChange={(value) => setLevelNumber(Number(value) || 1)}
          w={120}
        />
        <Slider
          min={1}
          max={maxLevel}
          value={levelNumber}
          onChange={setLevelNumber}
          style={{ flex: 1, minWidth: 200 }}
          mb={8}
        />
      </Group>
      {level && <SummonLevelCard level={level} />}
      <StaticSurface p={{ base: 'md', sm: 'lg' }}>
        <Stack gap="sm">
          <Title order={2} size="h3">
            Every level
          </Title>
          <Table.ScrollContainer minWidth={900} maxHeight={600}>
            <Table striped stickyHeader verticalSpacing={4}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Level</Table.Th>
                  <Table.Th>Draws</Table.Th>
                  <Table.Th>Slots</Table.Th>
                  {rewards.map((reward) => (
                    <Table.Th key={reward}>{reward}</Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {levels.map((entry) => (
                  <Table.Tr key={entry.slug}>
                    <Table.Td>{entry.level}</Table.Td>
                    <Table.Td>{entry.draws_required}</Table.Td>
                    <Table.Td>{entry.slots_required}</Table.Td>
                    {rewards.map((reward) => {
                      const odds = entry.odds.find(
                        (item) => item.reward === reward,
                      );
                      return (
                        <Table.Td key={reward}>
                          {odds ? `${odds.chance}%` : '—'}
                        </Table.Td>
                      );
                    })}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Stack>
      </StaticSurface>
    </Stack>
  );
}

export default function RunestonesPage() {
  const runestones = useRunestones();
  const summons = useRunestoneSummons();
  const [tab, setTab] = useTabParam('tab', 'runestones', TABS);
  const mostRecentUpdate = useMemo(
    () => getLatestTimestamp([...runestones.data, ...summons.data]),
    [runestones.data, summons.data],
  );

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Runestones"
          timestamp={mostRecentUpdate}
          description="Every runestone type and tier you can inlay into artifacts, with forging and dismantling, plus the Runestone Summon odds at each pool level."
        >
          <Group gap="xs">
            <ExportButton
              data={tab === 'summon' ? summons.data : runestones.data}
              filename={
                tab === 'summon' ? 'runestone-summons.json' : 'runestones.json'
              }
            />
            <DataCorrectionButton entityType="runestone" />
          </Group>
        </ListPageHeader>

        <Tabs value={tab} onChange={setTab} keepMounted={false}>
          <Tabs.List>
            <Tabs.Tab value="runestones">Runestones</Tabs.Tab>
            <Tabs.Tab value="summon">Summon odds</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="runestones" pt="md">
            <ListPageShell
              loading={runestones.loading}
              error={runestones.error}
              onRetry={runestones.retry}
              errorTitle="Could not load the runestones"
              hasData={runestones.data.length > 0}
              emptyMessage="No runestone data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <RunestonesTab runestones={runestones.data} />
            </ListPageShell>
          </Tabs.Panel>
          <Tabs.Panel value="summon" pt="md">
            <ListPageShell
              loading={summons.loading}
              error={summons.error}
              onRetry={summons.retry}
              errorTitle="Could not load the Runestone Summon odds"
              hasData={summons.data.length > 0}
              emptyMessage="No Runestone Summon data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <SummonTab levels={summons.data} />
            </ListPageShell>
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Container>
  );
}
