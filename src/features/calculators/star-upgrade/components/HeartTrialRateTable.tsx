import { Table } from '@mantine/core';
import { QUALITY_ICON_MAP } from '@/assets';
import DataTable from '@/components/ui/DataTable';
import SafeImage from '@/components/ui/SafeImage';
import type { HeartTrial } from '@/features/wiki/affection/types';
import {
  getHeartTrialShardsPerDay,
  getHeartTrialSweeps,
  hasShardChance,
  HEART_TRIAL_QUALITIES,
} from '@/features/calculators/star-upgrade/star-upgrade-model';

function formatShards(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export default function HeartTrialRateTable({
  trials,
}: {
  trials: HeartTrial[];
}) {
  return (
    <DataTable minWidth={460} withTableBorder pinFirstColumn>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Quality</Table.Th>
          <Table.Th ta="center">Sweeps/day</Table.Th>
          <Table.Th ta="center">Shards per sweep</Table.Th>
          <Table.Th ta="center">Shards/day</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {HEART_TRIAL_QUALITIES.map((quality) => {
          const sweeps = getHeartTrialSweeps(trials, quality);
          if (sweeps.length === 0) return null;
          const [first] = sweeps;
          const chance = hasShardChance(sweeps);
          return (
            <Table.Tr key={quality}>
              <Table.Td>
                <SafeImage
                  src={QUALITY_ICON_MAP[quality]}
                  alt={quality}
                  h={20}
                  fit="contain"
                />
              </Table.Td>
              <Table.Td ta="center">{sweeps.length}</Table.Td>
              <Table.Td ta="center">
                {chance
                  ? `${first.quantity} at ${first.chance}% (${first.boostedChance}% boosted, 100% at Affection 20)`
                  : first.quantity}
              </Table.Td>
              <Table.Td ta="center">
                {chance
                  ? `${formatShards(getHeartTrialShardsPerDay(sweeps, 'base'))} / ${formatShards(getHeartTrialShardsPerDay(sweeps, 'boosted'))} / ${formatShards(getHeartTrialShardsPerDay(sweeps, 'affection20'))}`
                  : formatShards(getHeartTrialShardsPerDay(sweeps, 'base'))}
              </Table.Td>
            </Table.Tr>
          );
        })}
      </Table.Tbody>
    </DataTable>
  );
}
