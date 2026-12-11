import { getRunestoneIcon } from '@/assets';
import ItemSourceBadges from '@/features/wiki/item-sources/components/ItemSourceBadges';
import TabbedDataPage from '@/components/layout/TabbedDataPage';
import QualityIcon from '@/components/ui/QualityIcon';
import ResourceBadge from '@/components/ui/ResourceBadge';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { NO_WRAP } from '@/constants/styles';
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
import { affixRange, summonRewards } from '@/features/wiki/runestones/utils';
import { useTabParam } from '@/hooks/use-tab-param';
import { formatPercentBonus } from '@/utils/stats';
import {
  Badge,
  Group,
  NumberInput,
  Progress,
  ScrollArea,
  SegmentedControl,
  Slider,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useMemo, useState } from 'react';

const TIER_ICON_SIZE = 32;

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

/**
 * One forge or dismantle cost. Forge and dismantle share a column, with each
 * cost's resources stacked, so the table fits beside the sidebar without
 * scrolling: resource badges never wrap, so two badge columns side by side
 * set a wide minimum.
 */
function TierCost({
  label,
  detail,
  resources,
}: {
  label: string;
  detail?: string;
  resources?: RunestoneResource[];
}) {
  return (
    <Stack gap={4} align="flex-start">
      <Text size="xs">
        <Text span size="xs" fw={600} c="dimmed">
          {label}
        </Text>
        {detail ? ` ${detail}` : null}
      </Text>
      <Resources resources={resources} />
    </Stack>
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
          {bonus} {formatPercentBonus(tier.artifact_bonus)}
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
            {runestone.bonus} {formatPercentBonus(tier.mutation.artifact_bonus)}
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
        {tier.forge || tier.dismantle ? (
          <Stack gap="xs">
            {tier.forge && (
              <TierCost
                label="Forge"
                detail={`${tier.forge.consumes}× Tier ${tier.tier - 1}${
                  tier.forge.slots_required
                    ? ` · ${tier.forge.slots_required} slots`
                    : ''
                }`}
                resources={tier.forge.resources}
              />
            )}
            {tier.dismantle && (
              <TierCost
                label="Dismantle"
                detail={
                  tier.dismantle.runestones
                    ? `${tier.dismantle.runestones}× Tier ${tier.tier - 1}`
                    : undefined
                }
                resources={tier.dismantle.resources}
              />
            )}
          </Stack>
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
        <Table.ScrollContainer minWidth={580}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Tier</Table.Th>
                <Table.Th>Effect</Table.Th>
                <Table.Th>"+" mutation</Table.Th>
                <Table.Th>Affixes</Table.Th>
                <Table.Th>Forge and dismantle</Table.Th>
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
  return (
    <TabbedDataPage
      title="Runestones"
      description="Every runestone type and tier you can inlay into artifacts, with forging and dismantling, plus the Runestone Summon odds at each pool level."
      entityType="runestone"
      tabs={[
        {
          value: 'runestones',
          label: 'Runestones',
          file: 'runestones.json',
          source: runestones,
          errorTitle: 'Could not load the runestones',
          emptyMessage: 'No runestone data available yet.',
          content: <RunestonesTab runestones={runestones.data} />,
        },
        {
          value: 'summon',
          label: 'Summon odds',
          file: 'runestone-summons.json',
          source: summons,
          errorTitle: 'Could not load the Runestone Summon odds',
          emptyMessage: 'No Runestone Summon data available yet.',
          content: <SummonTab levels={summons.data} />,
        },
      ]}
    />
  );
}
