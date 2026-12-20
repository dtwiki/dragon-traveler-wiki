import type { SimulationResult } from '@/features/simulator/engine';
import type { CharacterRow } from '@/features/simulator/simulator-model';
import { Group, Progress, Stack, Text } from '@mantine/core';

interface SimulatorSummaryProps {
  result: SimulationResult;
  rows: CharacterRow[];
  accent: string;
}

const formatNumber = (value: number) => Math.round(value).toLocaleString();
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
}: SimulatorSummaryProps) {
  const seconds = result.durationMs / 1000;
  return (
    <Stack gap="md">
      <Group gap="lg" align="flex-start">
        <Figure label="Total damage" value={formatNumber(result.totalDamage)} />
        <Figure
          label="DPS"
          value={formatNumber(seconds > 0 ? result.totalDamage / seconds : 0)}
        />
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
