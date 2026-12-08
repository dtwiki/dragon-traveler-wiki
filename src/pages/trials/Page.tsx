import { getTrialFateIcon, getTrialIcon } from '@/assets';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import FactionTag from '@/components/ui/FactionTag';
import RegionBadges from '@/components/ui/RegionBadges';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import { useTrials } from '@/features/wiki/hooks/use-wiki-data';
import type { Trial, TrialFate } from '@/features/wiki/trials/types';
import { formatOpenDays } from '@/features/wiki/trials/utils';
import { useTabParam } from '@/hooks/use-tab-param';
import { getLatestTimestamp } from '@/utils';
import {
  Badge,
  Container,
  Group,
  ScrollArea,
  SegmentedControl,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useMemo } from 'react';

const FATE_ICON_SIZE = 28;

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

function TrialPanel({ trial }: { trial: Trial }) {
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
      </Stack>
    </StaticSurface>
  );
}

function TrialsContent({ trials }: { trials: Trial[] }) {
  const slugs = useMemo(() => trials.map((trial) => trial.slug), [trials]);
  const [active, setActive] = useTabParam('trial', slugs[0] ?? '', slugs);
  const trial = trials.find((entry) => entry.slug === active) ?? trials[0];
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
      {trial && <TrialPanel trial={trial} />}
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
          description="Wyrmbone Ruins and the six faction Trials: when each opens, its areas, and the Fate modifiers of every area."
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
