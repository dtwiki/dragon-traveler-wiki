import HeartTrialRewards from '@/features/wiki/affection/components/HeartTrialRewards';
import type { HeartTrialQuality } from '@/features/wiki/affection/types';
import { Table, Text } from '@mantine/core';
import type { ReactNode } from 'react';

/** Rewards table; `label` renders the first column of each row (a quality or a difficulty). */
export default function HeartTrialTable({
  rows,
  labelHeader,
}: {
  rows: { key: string; label: ReactNode; tier: HeartTrialQuality }[];
  labelHeader: string;
}) {
  return (
    <Table.ScrollContainer minWidth={560}>
      <Table striped verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{labelHeader}</Table.Th>
            <Table.Th>Rec. level</Table.Th>
            <Table.Th>First clear</Table.Th>
            <Table.Th>Repeat clears and sweeps</Table.Th>
            <Table.Th>Sweep</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map(({ key, label, tier }) => (
            <Table.Tr key={key}>
              <Table.Td>{label}</Table.Td>
              <Table.Td>{tier.recommended_level ?? '—'}</Table.Td>
              <Table.Td>
                <HeartTrialRewards
                  items={tier.first_clear_items}
                  shards={tier.first_clear_shards}
                />
              </Table.Td>
              <Table.Td>
                <HeartTrialRewards
                  items={tier.repeat_items}
                  shards={tier.repeat_shards}
                />
              </Table.Td>
              <Table.Td>
                <Text size="sm" c={tier.sweepable ? undefined : 'dimmed'}>
                  {tier.sweepable ? 'Yes' : 'No'}
                </Text>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
