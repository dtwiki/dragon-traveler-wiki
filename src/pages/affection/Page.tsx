import TabbedDataPage from '@/components/layout/TabbedDataPage';
import FactionTag from '@/components/ui/FactionTag';
import QualityIcon from '@/components/ui/QualityIcon';
import ResourceBadge from '@/components/ui/ResourceBadge';
import { StaticSurface } from '@/components/ui/Surface';
import type {
  AffectionBonus,
  AffectionGift,
  AffectionLevel,
  HeartTrial,
} from '@/features/wiki/affection/types';
import HeartTrialTable from '@/features/wiki/affection/components/HeartTrialTable';
import {
  useAffectionBonuses,
  useAffectionGifts,
  useAffectionLevels,
  useHeartTrials,
} from '@/features/wiki/hooks/use-wiki-data';
import { formatStats } from '@/utils/stats';
import { Group, Stack, Table, Text, Title } from '@mantine/core';

function GiftsTab({ gifts }: { gifts: AffectionGift[] }) {
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          The affection points each gift gives. A faction tag marks that
          faction's favourite gifts.
        </Text>
        <Table.ScrollContainer minWidth={480}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Gift</Table.Th>
                <Table.Th>Points</Table.Th>
                <Table.Th>Favoured by</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {gifts.map((gift) => (
                <Table.Tr key={gift.slug}>
                  <Table.Td>
                    <ResourceBadge
                      slug={gift.resource_slug}
                      displayName={gift.name}
                    />
                  </Table.Td>
                  <Table.Td>{gift.points.toLocaleString()}</Table.Td>
                  <Table.Td>
                    {gift.faction_slug ? (
                      <FactionTag faction={gift.faction_slug} size="xs" />
                    ) : (
                      <Text size="sm" c="dimmed">
                        —
                      </Text>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
    </StaticSurface>
  );
}

function LevelsTab({ levels }: { levels: AffectionLevel[] }) {
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          The total affection points a character needs to reach each level.
        </Text>
        <Table.ScrollContainer minWidth={320}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Level</Table.Th>
                <Table.Th>Total points</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {levels.map((level) => (
                <Table.Tr key={level.slug}>
                  <Table.Td>{level.level}</Table.Td>
                  <Table.Td>{level.points.toLocaleString()}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
    </StaticSurface>
  );
}

function BonusesTab({ bonuses }: { bonuses: AffectionBonus[] }) {
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          Total affection levels, the total affection each needs, and the stats
          each level grants.
        </Text>
        <Table.ScrollContainer minWidth={420}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Level</Table.Th>
                <Table.Th>Total affection</Table.Th>
                <Table.Th>Bonus</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {bonuses.map((bonus) => (
                <Table.Tr key={bonus.slug}>
                  <Table.Td>{bonus.level}</Table.Td>
                  <Table.Td>{bonus.points.toLocaleString()}</Table.Td>
                  <Table.Td>{formatStats(bonus.stats)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
    </StaticSurface>
  );
}

function HeartTrialTab({ trials }: { trials: HeartTrial[] }) {
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        Each character with affection has its own Heart Trial, with rewards set
        by the character's quality. Shards are the character's own. Repeat shard
        chances rise at high affection.
      </Text>
      {trials.map((trial) => (
        <StaticSurface key={trial.slug} p={{ base: 'md', sm: 'lg' }}>
          <Stack gap="sm">
            <Group gap="sm" justify="space-between">
              <Title order={2} size="h4">
                {trial.name}
              </Title>
              <Text size="sm" c="dimmed">
                Unlocks at affection Lv. {trial.unlock_level}
                {trial.affection_points > 0 &&
                  ` · First clear +${trial.affection_points.toLocaleString()} affection`}
              </Text>
            </Group>
            <HeartTrialTable
              labelHeader="Quality"
              rows={trial.qualities.map((tier) => ({
                key: tier.quality,
                label: <QualityIcon quality={tier.quality} />,
                tier,
              }))}
            />
          </Stack>
        </StaticSurface>
      ))}
    </Stack>
  );
}

export default function AffectionPage() {
  const gifts = useAffectionGifts();
  const levels = useAffectionLevels();
  const bonuses = useAffectionBonuses();
  const heartTrials = useHeartTrials();
  return (
    <TabbedDataPage
      title="Affection"
      description="Affection gifts and the factions that favour them, the points each affection level needs, the stat bonuses from total affection, and Heart Trial rewards."
      entityType="affection"
      tabs={[
        {
          value: 'gifts',
          label: 'Gifts',
          file: 'affection-gifts.json',
          source: gifts,
          errorTitle: 'Could not load affection gifts',
          emptyMessage: 'No affection gift data available yet.',
          content: <GiftsTab gifts={gifts.data} />,
        },
        {
          value: 'levels',
          label: 'Levels',
          file: 'affection-levels.json',
          source: levels,
          errorTitle: 'Could not load affection levels',
          emptyMessage: 'No affection level data available yet.',
          content: <LevelsTab levels={levels.data} />,
        },
        {
          value: 'bonuses',
          label: 'Total Affection',
          file: 'affection-bonuses.json',
          source: bonuses,
          errorTitle: 'Could not load total-affection bonuses',
          emptyMessage: 'No total-affection data available yet.',
          content: <BonusesTab bonuses={bonuses.data} />,
        },
        {
          value: 'heart-trial',
          label: 'Heart Trial',
          file: 'heart-trials.json',
          source: heartTrials,
          errorTitle: 'Could not load Heart Trials',
          emptyMessage: 'No Heart Trial data available yet.',
          content: <HeartTrialTab trials={heartTrials.data} />,
        },
      ]}
    />
  );
}
