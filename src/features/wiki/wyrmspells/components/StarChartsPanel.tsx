import { getWyrmspellIcon } from '@/assets';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { IMAGE_SIZE } from '@/constants/ui';
import { formatBonus } from '@/features/wiki/runestones/utils';
import type { StarChart, Wyrmspell } from '@/features/wiki/wyrmspells/types';
import {
  countLockedSlots,
  formatStarChartStat,
  resolveStarChartSlot,
  ringSlotPosition,
} from '@/features/wiki/wyrmspells/utils';
import {
  Badge,
  Box,
  Group,
  ScrollArea,
  SimpleGrid,
  Stack,
  Table,
  Text,
  ThemeIcon,
  Title,
  Tooltip,
} from '@mantine/core';
import { useMemo } from 'react';
import { IoHelp, IoLockClosed, IoStar } from 'react-icons/io5';
import { Link } from 'react-router';

const RING_SIZE = 280;
const TABLE_HEIGHT = 360;
const NO_WRAP = { whiteSpace: 'nowrap' } as const;

function SpellIcon({
  slug,
  spells,
  size,
}: {
  slug?: string | null;
  spells: Map<string, Wyrmspell>;
  size: number;
}) {
  const slot = resolveStarChartSlot(slug, spells);
  if (slot.kind !== 'spell') {
    const label =
      slot.kind === 'locked'
        ? 'Locked slot: not released yet'
        : `Unknown wyrmspell: ${slot.slug}`;
    return (
      <Tooltip label={label}>
        <ThemeIcon
          variant="light"
          color="gray"
          size={size}
          radius="xl"
          role="img"
          aria-label={label}
        >
          {slot.kind === 'locked' ? (
            <IoLockClosed aria-hidden />
          ) : (
            <IoHelp aria-hidden />
          )}
        </ThemeIcon>
      </Tooltip>
    );
  }
  const { spell } = slot;
  return (
    <Tooltip label={spell.name}>
      <Link to={`/wyrmspells/${spell.slug}`} aria-label={spell.name}>
        <SafeImage
          src={getWyrmspellIcon(spell.slug, spell.type)}
          alt={spell.name}
          w={size}
          h={size}
          fit="contain"
          loading="lazy"
        />
      </Link>
    </Tooltip>
  );
}

function ChartRing({
  chart,
  spells,
}: {
  chart: StarChart;
  spells: Map<string, Wyrmspell>;
}) {
  const slots = chart.fringe_wyrmspells;
  return (
    <Box
      pos="relative"
      w={RING_SIZE}
      h={RING_SIZE}
      mx="auto"
      style={{
        flexShrink: 0,
        borderRadius: '50%',
        border: `2px dashed ${chart.color ?? 'var(--mantine-color-default-border)'}`,
      }}
    >
      {slots.map((slot) => {
        const { left, top } = ringSlotPosition(slot.position, slots.length);
        return (
          <Box
            key={slot.position}
            pos="absolute"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <SpellIcon
              slug={slot.wyrmspell_slug}
              spells={spells}
              size={IMAGE_SIZE.CARD_ICON_SM}
            />
          </Box>
        );
      })}
      <Box
        pos="absolute"
        style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}
      >
        {chart.master_wyrmspell ? (
          <SpellIcon
            slug={chart.master_wyrmspell}
            spells={spells}
            size={IMAGE_SIZE.DETAIL_ICON}
          />
        ) : (
          <ThemeIcon variant="transparent" color="gray" size="xl">
            <IoStar aria-hidden />
          </ThemeIcon>
        )}
      </Box>
    </Box>
  );
}

function FringeTable({ chart }: { chart: StarChart }) {
  const withMaster = Boolean(chart.master_wyrmspell);
  return (
    <ScrollArea.Autosize mah={TABLE_HEIGHT} type="auto" offsetScrollbars>
      <Table striped stickyHeader>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Quest</Table.Th>
            <Table.Th>Stats</Table.Th>
            {withMaster && <Table.Th>Master Magic inlay effect</Table.Th>}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {chart.fringe_resonance.map((tier) => (
            <Table.Tr key={tier.stars}>
              <Table.Td>
                <Text size="sm">{tier.requirement}</Text>
              </Table.Td>
              <Table.Td>
                <Text size="sm" style={NO_WRAP}>
                  {tier.stats.map(formatStarChartStat).join(', ')}
                </Text>
              </Table.Td>
              {withMaster && (
                <Table.Td>
                  <Text size="sm" style={NO_WRAP}>
                    {tier.master_inlay_bonus != null
                      ? formatBonus(tier.master_inlay_bonus)
                      : '—'}
                  </Text>
                </Table.Td>
              )}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </ScrollArea.Autosize>
  );
}

function MasterTable({ chart }: { chart: StarChart }) {
  return (
    <ScrollArea.Autosize mah={TABLE_HEIGHT} type="auto" offsetScrollbars>
      <Table striped stickyHeader>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Quest</Table.Th>
            <Table.Th>Fringe Magic resonance effects</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {chart.master_resonance?.map((tier) => (
            <Table.Tr key={tier.stars}>
              <Table.Td>
                <Text size="sm">{tier.requirement}</Text>
              </Table.Td>
              <Table.Td>
                <Text size="sm">
                  {formatBonus(tier.fringe_resonance_bonus)}
                </Text>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </ScrollArea.Autosize>
  );
}

function ChartCard({
  chart,
  index,
  spells,
}: {
  chart: StarChart;
  index: number;
  spells: Map<string, Wyrmspell>;
}) {
  const master = chart.master_wyrmspell
    ? spells.get(chart.master_wyrmspell)
    : undefined;
  const locked = countLockedSlots(chart);
  return (
    <StaticSurface p={{ base: 'sm', sm: 'md' }} id={chart.slug}>
      <Stack gap="md">
        <Group gap="sm" wrap="wrap">
          <Title order={3} size="h4">
            {chart.name} {index + 1}
          </Title>
          {master ? (
            <Badge variant="light" color="pink">
              Master Magic: {master.name}
            </Badge>
          ) : chart.master_wyrmspell ? (
            <Badge variant="light" color="gray" tt="none">
              Master Magic: {chart.master_wyrmspell}
            </Badge>
          ) : (
            <Badge variant="light" color="gray">
              No Master Magic
            </Badge>
          )}
          {locked > 0 && (
            <Badge variant="outline" color="gray">
              {locked} locked {locked === 1 ? 'slot' : 'slots'}
            </Badge>
          )}
        </Group>
        <Group align="flex-start" gap="lg" wrap="wrap">
          <ChartRing chart={chart} spells={spells} />
          <Stack gap="xs" style={{ flex: 1, minWidth: 300 }}>
            <Text fw={600}>Fringe Magic resonance</Text>
            <FringeTable chart={chart} />
          </Stack>
        </Group>
        {chart.master_resonance && chart.master_resonance.length > 0 && (
          <Stack gap="xs">
            <Text fw={600}>Master Magic resonance</Text>
            <MasterTable chart={chart} />
          </Stack>
        )}
      </Stack>
    </StaticSurface>
  );
}

export default function StarChartsPanel({
  charts,
  wyrmspells,
}: {
  charts: StarChart[];
  wyrmspells: Wyrmspell[];
}) {
  const spells = useMemo(
    () => new Map(wyrmspells.map((spell) => [spell.slug, spell])),
    [wyrmspells],
  );
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        Each Magical Star Chart rings twelve Fringe Magic wyrmspells, some
        around a Master Magic at its centre. Raising the Fringe Magic&apos;s
        total stars unlocks resonance tiers that raise every Luminary&apos;s
        stats (the totals at each tier are shown) and the Master Magic&apos;s
        base 25% inlay effect; raising the Master Magic&apos;s stars further
        increases the chart&apos;s Fringe Magic resonance effects. Locked slots
        open as their wyrmspells are released.
      </Text>
      <SimpleGrid cols={1} spacing="md">
        {charts.map((chart, index) => (
          <ChartCard
            key={chart.slug}
            chart={chart}
            index={index}
            spells={spells}
          />
        ))}
      </SimpleGrid>
    </Stack>
  );
}
