import { getOathIcon, getOathRatingIcon } from '@/assets';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import ClassTag from '@/components/ui/ClassTag';
import FactionTag from '@/components/ui/FactionTag';
import QualityIcon from '@/components/ui/QualityIcon';
import ResourceBadge from '@/components/ui/ResourceBadge';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { IMAGE_SIZE, PAGE_WIDTH } from '@/constants/ui';
import { QUALITY_ORDER } from '@/constants/quality';
import {
  useOathAdvancement,
  useOathLevels,
  useOathRatings,
  useOaths,
  useOathValues,
} from '@/features/wiki/hooks/use-wiki-data';
import type {
  Oath,
  OathAdvancement,
  OathAdvancementExp,
  OathLevel,
  OathRating,
  OathValue,
  OathValueTable,
} from '@/features/wiki/oaths/types';
import {
  formatOathStat,
  formatStarLevel,
  formatValueRange,
  starKey,
} from '@/features/wiki/oaths/utils';
import { useTabParam } from '@/hooks/use-tab-param';
import type { Quality } from '@/types/quality';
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
import { useMemo, type ReactNode } from 'react';

const TABS = ['oaths', 'ratings', 'values', 'levels', 'advanced'];
const FILES: Record<string, string> = {
  oaths: 'oaths.json',
  ratings: 'oath-ratings.json',
  values: 'oath-values.json',
  levels: 'oath-levels.json',
  advanced: 'oath-advancement.json',
};
/** Oath Value stats are tiny per point, so they read better per 1,000. */
const VALUE_SCALE = 1000;
const NO_WRAP = { whiteSpace: 'nowrap' } as const;

function Panel({ intro, children }: { intro: ReactNode; children: ReactNode }) {
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          {intro}
        </Text>
        {children}
      </Stack>
    </StaticSurface>
  );
}

function OathGroup({ title, oaths }: { title: string; oaths: Oath[] }) {
  if (!oaths.length) return null;
  const unlock = oaths[0].unlock;
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Group gap="sm" justify="space-between">
          <Title order={2} size="h4">
            {title}
          </Title>
          {unlock && (
            <Text size="sm" c="dimmed">
              {unlock}
            </Text>
          )}
        </Group>
        <Table.ScrollContainer minWidth={560}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Oath</Table.Th>
                <Table.Th>Boosts</Table.Th>
                <Table.Th>
                  Per {VALUE_SCALE.toLocaleString()} Oath Value
                </Table.Th>
                <Table.Th>Level-up rune</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {oaths.map((oath) => (
                <Table.Tr key={oath.slug}>
                  <Table.Td>
                    <Group gap="sm" wrap="nowrap">
                      <SafeImage
                        src={oath.icon ? getOathIcon(oath.icon) : undefined}
                        alt=""
                        w={IMAGE_SIZE.PORTRAIT_SM}
                        h={IMAGE_SIZE.PORTRAIT_SM}
                        fit="contain"
                      />
                      <Text size="sm" fw={600}>
                        {oath.name}
                      </Text>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    {oath.class_slug && (
                      <ClassTag characterClass={oath.class_slug} size="xs" />
                    )}
                    {oath.faction_slug && (
                      <FactionTag faction={oath.faction_slug} size="xs" />
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Stack gap={2}>
                      {oath.value_stats.map((stat) => (
                        <Text key={stat.stat} size="sm" style={NO_WRAP}>
                          {formatOathStat(stat, VALUE_SCALE)}
                        </Text>
                      ))}
                    </Stack>
                  </Table.Td>
                  <Table.Td>
                    {oath.rune_slug && (
                      <ResourceBadge slug={oath.rune_slug} size="xs" />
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

function OathsTab({ oaths }: { oaths: Oath[] }) {
  const share = oaths[0]?.others_share ?? 0;
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        Deploy Luminaries in an Oath to raise its Oath Value. Oath Value grants
        flat stats to Luminaries of the Oath's class or faction, and{' '}
        {Math.round(share * 100)}% of them to every other Luminary, in Main
        Story, Phantasia Adventure, Amazing Escapades and Wyrmbone Ruins. Its
        rating's percentage bonus applies everywhere. A Luminary can join one
        Oath at a time.
      </Text>
      <OathGroup
        title="Class Oaths"
        oaths={oaths.filter((oath) => oath.kind === 'class')}
      />
      <OathGroup
        title="Faction Oaths"
        oaths={oaths.filter((oath) => oath.kind === 'faction')}
      />
    </Stack>
  );
}

function RatingsTab({ ratings }: { ratings: OathRating[] }) {
  return (
    <Panel intro="The Oath Value each rating needs and the bonus it grants Luminaries of the Oath's class or faction.">
      <Table.ScrollContainer minWidth={420}>
        <Table striped verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Rating</Table.Th>
              <Table.Th>Oath Value</Table.Th>
              <Table.Th>Bonus</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {ratings.map((rating) => (
              <Table.Tr key={rating.slug}>
                <Table.Td>
                  <Group gap="sm" wrap="nowrap">
                    <SafeImage
                      src={
                        rating.icon ? getOathRatingIcon(rating.icon) : undefined
                      }
                      alt=""
                      w={IMAGE_SIZE.PORTRAIT_SM}
                      h={IMAGE_SIZE.PORTRAIT_SM}
                      fit="contain"
                    />
                    <Text size="sm" fw={600}>
                      {rating.name}
                    </Text>
                  </Group>
                </Table.Td>
                <Table.Td style={NO_WRAP}>
                  {formatValueRange(rating.min_value, rating.max_value)}
                </Table.Td>
                <Table.Td>{rating.description}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Panel>
  );
}

function ValuesTab({ tables }: { tables: OathValueTable[] }) {
  const { rows, columns } = useMemo(() => {
    const ordered = [...tables].sort(
      (a, b) =>
        QUALITY_ORDER.indexOf(b.name as Quality) -
        QUALITY_ORDER.indexOf(a.name as Quality),
    );
    const byKey = new Map<string, OathValue>();
    for (const table of ordered) {
      for (const value of table.values) byKey.set(starKey(value), value);
    }
    const starRows = [...byKey.values()].sort(
      (a, b) => a.stars - b.stars || (a.awakening ?? 0) - (b.awakening ?? 0),
    );
    return {
      rows: starRows,
      columns: ordered.map((table) => ({
        table,
        values: new Map(table.values.map((v) => [starKey(v), v.value])),
      })),
    };
  }, [tables]);
  return (
    <Panel intro="The Oath Value a deployed Luminary adds, by its quality and star level.">
      <Table.ScrollContainer minWidth={480}>
        <Table striped verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Star level</Table.Th>
              {columns.map(({ table }) => (
                <Table.Th key={table.slug}>
                  <QualityIcon quality={table.name as Quality} />
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => (
              <Table.Tr key={starKey(row)}>
                <Table.Td style={NO_WRAP}>{formatStarLevel(row)}</Table.Td>
                {columns.map(({ table, values }) => (
                  <Table.Td key={table.slug}>
                    {values.get(starKey(row))?.toLocaleString() ?? '—'}
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Panel>
  );
}

function LevelsTab({ levels }: { levels: OathLevel[] }) {
  return (
    <Panel intro="Every Oath shares these levels. Leveling up costs the Oath's own rune (see the Oaths tab) and gold; Rune Shards trade for any Oath Rune at 5 to 1.">
      <Table.ScrollContainer minWidth={480}>
        <Table striped verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Level</Table.Th>
              <Table.Th>Slots</Table.Th>
              <Table.Th>Level bonus</Table.Th>
              <Table.Th>Level-up cost</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {levels.map((level) => (
              <Table.Tr key={level.slug}>
                <Table.Td>{level.level}</Table.Td>
                <Table.Td>{level.slots}</Table.Td>
                <Table.Td>
                  +{Math.round(level.value_bonus * 100).toLocaleString()}%
                </Table.Td>
                <Table.Td>
                  <Group gap={6} wrap="nowrap">
                    <Text size="sm" style={NO_WRAP}>
                      {level.runes.toLocaleString()}{' '}
                      {level.runes === 1 ? 'rune' : 'runes'}
                    </Text>
                    <ResourceBadge
                      slug="gold"
                      quantity={level.gold}
                      size="xs"
                    />
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Panel>
  );
}

function formatExp(exp: OathAdvancementExp): string {
  return [exp.flat, exp.percent]
    .map((value) => value?.toLocaleString() ?? '—')
    .join(' / ');
}

function AdvancedTab({ levels }: { levels: OathAdvancement[] }) {
  return (
    <Panel intro="Oath Advanced raises each stat of an Oath on its own level by consuming 5-star and 6-star Luminaries of its class or faction. Stats are totals at each level; EXP is what a flat stat / a percentage bonus needs to advance past it. A stat can only advance once the Oath's other stats reach the listed level.">
      <Table.ScrollContainer minWidth={720}>
        <Table striped verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Level</Table.Th>
              <Table.Th>Stats</Table.Th>
              <Table.Th>Class EXP</Table.Th>
              <Table.Th>Faction EXP</Table.Th>
              <Table.Th>Other stats at</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {levels.map((level) => (
              <Table.Tr key={level.slug}>
                <Table.Td>{level.level}</Table.Td>
                <Table.Td>
                  {level.stats
                    .filter((stat) => stat.value)
                    .map((stat) => formatOathStat(stat))
                    .join(', ') || '—'}
                </Table.Td>
                <Table.Td style={NO_WRAP}>
                  {formatExp(level.class_exp)}
                </Table.Td>
                <Table.Td style={NO_WRAP}>
                  {formatExp(level.faction_exp)}
                </Table.Td>
                <Table.Td>Lv. {level.min_other_stat_level}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Panel>
  );
}

export default function OathsPage() {
  const oaths = useOaths();
  const ratings = useOathRatings();
  const values = useOathValues();
  const levels = useOathLevels();
  const advancement = useOathAdvancement();
  const [tab, setTab] = useTabParam('tab', 'oaths', TABS);
  const sources = { oaths, ratings, values, levels, advanced: advancement };
  const active = sources[tab as keyof typeof sources] ?? oaths;
  const mostRecentUpdate = useMemo(
    () =>
      getLatestTimestamp([
        ...oaths.data,
        ...ratings.data,
        ...values.data,
        ...levels.data,
        ...advancement.data,
      ]),
    [oaths.data, ratings.data, values.data, levels.data, advancement.data],
  );
  const panels: {
    value: string;
    label: string;
    noun: string;
    source: typeof active;
    content: ReactNode;
  }[] = [
    {
      value: 'oaths',
      label: 'Oaths',
      noun: 'Oaths',
      source: oaths,
      content: <OathsTab oaths={oaths.data} />,
    },
    {
      value: 'ratings',
      label: 'Ratings',
      noun: 'Oath ratings',
      source: ratings,
      content: <RatingsTab ratings={ratings.data} />,
    },
    {
      value: 'values',
      label: 'Oath Value',
      noun: 'Oath Values',
      source: values,
      content: <ValuesTab tables={values.data} />,
    },
    {
      value: 'levels',
      label: 'Levels',
      noun: 'Oath levels',
      source: levels,
      content: <LevelsTab levels={levels.data} />,
    },
    {
      value: 'advanced',
      label: 'Oath Advanced',
      noun: 'Oath Advanced levels',
      source: advancement,
      content: <AdvancedTab levels={advancement.data} />,
    },
  ];
  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Oaths"
          timestamp={mostRecentUpdate}
          description="The class and faction Oaths and the stats they grant, Oath ratings, the Oath Value of deployed Luminaries, Oath levels and Oath Advanced stat levels."
        >
          <Group gap="xs">
            <ExportButton data={active.data} filename={FILES[tab]} />
            <DataCorrectionButton entityType="oath" />
          </Group>
        </ListPageHeader>
        <Tabs value={tab} onChange={setTab} keepMounted={false}>
          <Tabs.List>
            {panels.map((panel) => (
              <Tabs.Tab key={panel.value} value={panel.value}>
                {panel.label}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {panels.map(({ value, noun, source, content }) => (
            <Tabs.Panel key={value} value={value} pt="md">
              <ListPageShell
                loading={source.loading}
                error={source.error}
                onRetry={source.retry}
                errorTitle={`Could not load ${noun}`}
                hasData={source.data.length > 0}
                emptyMessage={`No ${noun} data available yet.`}
                loadingFallback={<CardGridLoading cardHeight={110} />}
              >
                {content}
              </ListPageShell>
            </Tabs.Panel>
          ))}
        </Tabs>
      </Stack>
    </Container>
  );
}
