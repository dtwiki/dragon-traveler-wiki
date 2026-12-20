import type {
  BattleOutcome,
  SimulationResult,
} from '@/features/simulator/engine';
import {
  relativeChange,
  type CharacterRow,
} from '@/features/simulator/simulator-model';
import { Button, Group, Progress, Stack, Text } from '@mantine/core';
import { IoPin, IoPinOutline } from 'react-icons/io5';

/** A run to compare with: its DPS and each unit's. */
export interface Baseline {
  dps: number;
  unitDps: ReadonlyMap<string, number>;
}

interface SimulatorSummaryProps {
  result: SimulationResult;
  rows: CharacterRow[];
  accent: string;
  /** The pinned run, unless it is this one. */
  baseline: Baseline | null;
  pinned: boolean;
  onPinChange: (pinned: boolean) => void;
}

/** A change as text with its sign and an arrow, so it never rests on colour. */
function Change({ value, label }: { value: number | null; label?: string }) {
  if (value == null) return null;
  const rounded = Math.round(value * 1000) / 10;
  const arrow = rounded > 0 ? '▲' : rounded < 0 ? '▼' : '';
  return (
    <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
      {label ? `${label} ` : ''}
      {arrow} {rounded > 0 ? '+' : ''}
      {rounded.toFixed(1)}% vs pinned
    </Text>
  );
}

const formatNumber = (value: number) => Math.round(value).toLocaleString();

const OUTCOME_LABELS: Record<BattleOutcome, string> = {
  win: 'Victory',
  loss: 'Defeat',
  timeout: 'Time up',
};
const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap={0}>
      <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
        {label}
      </Text>
      <Text fw={700} size="lg">
        {value}
      </Text>
    </Stack>
  );
}

/** The run at a glance: totals, then each unit's share of the damage. */
export default function SimulatorSummary({
  result,
  rows,
  accent,
  baseline,
  pinned,
  onPinChange,
}: SimulatorSummaryProps) {
  const seconds = result.endedAtMs / 1000;
  const dps = seconds > 0 ? result.totalDamage / seconds : 0;
  return (
    <Stack gap="md">
      <Group justify="space-between" align="center">
        <Change label="DPS" value={relativeChange(dps, baseline?.dps)} />
        <Button
          size="xs"
          variant={pinned ? 'filled' : 'light'}
          color={accent}
          leftSection={pinned ? <IoPin /> : <IoPinOutline />}
          onClick={() => onPinChange(!pinned)}
          ml="auto"
        >
          {pinned ? 'Pinned' : 'Pin to compare'}
        </Button>
      </Group>
      <Group gap="lg" align="flex-start">
        {result.battle && (
          <Figure
            label="Result"
            value={OUTCOME_LABELS[result.battle.outcome]}
          />
        )}
        <Figure label="Total damage" value={formatNumber(result.totalDamage)} />
        <Figure label="DPS" value={formatNumber(dps)} />
        <Figure label="Length" value={`${seconds.toLocaleString()} s`} />
      </Group>
      <Stack gap="xs">
        {rows.map((row) => (
          <Stack key={row.slug} gap={2}>
            <Group justify="space-between" wrap="nowrap" gap="xs">
              <Text size="sm" fw={600} lineClamp={1}>
                {row.name}
              </Text>
              <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                {formatNumber(row.damage)} · {formatPercent(row.share)}
              </Text>
            </Group>
            {baseline && (
              <Change
                value={relativeChange(row.dps, baseline.unitDps.get(row.slug))}
              />
            )}
            <Progress
              value={row.share * 100}
              color={accent}
              size="sm"
              aria-label={`${row.name}: ${formatPercent(row.share)} of the damage`}
            />
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}
