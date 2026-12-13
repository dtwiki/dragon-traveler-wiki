import { Group, Stack, Text } from '@mantine/core';
import ClassTag from '@/components/ui/ClassTag';
import { NO_WRAP } from '@/constants/styles';
import type { Relic, RelicStat } from '@/features/wiki/relics/types';
import { formatStatValue } from '@/features/wiki/relics/utils';

interface RelicStatListProps {
  relic: Relic;
  size?: 'xs' | 'sm';
}

function StatLine({ stat, size }: { stat: RelicStat; size: 'xs' | 'sm' }) {
  return (
    <Text size={size} style={NO_WRAP}>
      {stat.stat}{' '}
      <Text span fw={600} inherit>
        {formatStatValue(stat.base, stat.percent)}
      </Text>{' '}
      <Text span c="dimmed" inherit>
        ({formatStatValue(stat.per_level, stat.percent)} per level)
      </Text>
    </Text>
  );
}

/** A relic's stats and class bonus, or nothing when the data has none. */
export default function RelicStatList({
  relic,
  size = 'sm',
}: RelicStatListProps) {
  const stats = relic.stats ?? [];
  const classBonus = relic.class_bonus ?? [];
  if (stats.length === 0 && classBonus.length === 0) return null;
  return (
    <Stack gap={4}>
      {stats.map((stat) => (
        <StatLine key={stat.stat} stat={stat} size={size} />
      ))}
      {classBonus.map((bonus) => (
        <Group
          key={`${bonus.character_class}-${bonus.stat}`}
          gap={6}
          wrap="nowrap"
        >
          <ClassTag characterClass={bonus.character_class} size="xs" />
          <StatLine stat={bonus} size={size} />
        </Group>
      ))}
    </Stack>
  );
}
