import { getResourceIcon } from '@/assets';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import FactionTag from '@/components/ui/FactionTag';
import QualityIcon from '@/components/ui/QualityIcon';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { IMAGE_SIZE, PAGE_WIDTH } from '@/constants/ui';
import { ResourcesContext } from '@/contexts';
import type {
  AffectionBonus,
  AffectionGift,
  AffectionLevel,
  HeartTrial,
} from '@/features/wiki/affection/types';
import HeartTrialTable from '@/features/wiki/affection/components/HeartTrialTable';
import { formatBonusStat } from '@/features/wiki/affection/utils';
import {
  useAffectionBonuses,
  useAffectionGifts,
  useAffectionLevels,
  useHeartTrials,
} from '@/features/wiki/hooks/use-wiki-data';
import { useTabParam } from '@/hooks/use-tab-param';
import { getLatestTimestamp } from '@/utils';
import {
  Container,
  Group,
  Stack,
  Table,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import { useContext, useMemo } from 'react';

const TABS = ['gifts', 'levels', 'bonuses', 'heart-trial'];
const FILES: Record<string, string> = {
  gifts: 'affection-gifts.json',
  levels: 'affection-levels.json',
  bonuses: 'affection-bonuses.json',
  'heart-trial': 'heart-trials.json',
};

function GiftsTab({ gifts }: { gifts: AffectionGift[] }) {
  const { resources } = useContext(ResourcesContext);
  const resourceBySlug = useMemo(
    () => new Map(resources.map((resource) => [resource.slug, resource])),
    [resources],
  );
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
              {gifts.map((gift) => {
                const resource = resourceBySlug.get(gift.resource_slug);
                return (
                  <Table.Tr key={gift.slug}>
                    <Table.Td>
                      <Group gap="sm" wrap="nowrap">
                        <SafeImage
                          src={
                            resource
                              ? getResourceIcon(
                                  resource.slug,
                                  resource.category,
                                )
                              : undefined
                          }
                          alt=""
                          w={IMAGE_SIZE.PORTRAIT_SM}
                          h={IMAGE_SIZE.PORTRAIT_SM}
                          fit="contain"
                        />
                        <Text size="sm" fw={600}>
                          {gift.name}
                        </Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>{gift.points.toLocaleString()}</Table.Td>
                    <Table.Td>
                      {gift.faction_slug ? (
                        <FactionTag faction={gift.faction_slug} size="xs" />
                      ) : (
                        <Text size="sm" c="dimmed">
                          Every faction
                        </Text>
                      )}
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
                  <Table.Td>
                    {bonus.stats.map(formatBonusStat).join(', ') || '—'}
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
  const [tab, setTab] = useTabParam('tab', 'gifts', TABS);
  const sources = { gifts, levels, bonuses, 'heart-trial': heartTrials };
  const active = sources[tab as keyof typeof sources] ?? gifts;
  const mostRecentUpdate = useMemo(
    () =>
      getLatestTimestamp([
        ...gifts.data,
        ...levels.data,
        ...bonuses.data,
        ...heartTrials.data,
      ]),
    [gifts.data, levels.data, bonuses.data, heartTrials.data],
  );
  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Affection"
          timestamp={mostRecentUpdate}
          description="Affection gifts and the factions that favour them, the points each affection level needs, the stat bonuses from total affection, and Heart Trial rewards."
        >
          <Group gap="xs">
            <ExportButton data={active.data} filename={FILES[tab]} />
            <DataCorrectionButton entityType="affection" />
          </Group>
        </ListPageHeader>
        <Tabs value={tab} onChange={setTab} keepMounted={false}>
          <Tabs.List>
            <Tabs.Tab value="gifts">Gifts</Tabs.Tab>
            <Tabs.Tab value="levels">Levels</Tabs.Tab>
            <Tabs.Tab value="bonuses">Total Affection</Tabs.Tab>
            <Tabs.Tab value="heart-trial">Heart Trial</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="gifts" pt="md">
            <ListPageShell
              loading={gifts.loading}
              error={gifts.error}
              onRetry={gifts.retry}
              errorTitle="Could not load affection gifts"
              hasData={gifts.data.length > 0}
              emptyMessage="No affection gift data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <GiftsTab gifts={gifts.data} />
            </ListPageShell>
          </Tabs.Panel>
          <Tabs.Panel value="levels" pt="md">
            <ListPageShell
              loading={levels.loading}
              error={levels.error}
              onRetry={levels.retry}
              errorTitle="Could not load affection levels"
              hasData={levels.data.length > 0}
              emptyMessage="No affection level data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <LevelsTab levels={levels.data} />
            </ListPageShell>
          </Tabs.Panel>
          <Tabs.Panel value="bonuses" pt="md">
            <ListPageShell
              loading={bonuses.loading}
              error={bonuses.error}
              onRetry={bonuses.retry}
              errorTitle="Could not load total-affection bonuses"
              hasData={bonuses.data.length > 0}
              emptyMessage="No total-affection data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <BonusesTab bonuses={bonuses.data} />
            </ListPageShell>
          </Tabs.Panel>
          <Tabs.Panel value="heart-trial" pt="md">
            <ListPageShell
              loading={heartTrials.loading}
              error={heartTrials.error}
              onRetry={heartTrials.retry}
              errorTitle="Could not load Heart Trials"
              hasData={heartTrials.data.length > 0}
              emptyMessage="No Heart Trial data available yet."
              loadingFallback={<CardGridLoading cardHeight={110} />}
            >
              <HeartTrialTab trials={heartTrials.data} />
            </ListPageShell>
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Container>
  );
}
