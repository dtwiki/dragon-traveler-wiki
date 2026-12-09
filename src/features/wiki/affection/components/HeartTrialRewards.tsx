import ResourceBadge from '@/components/ui/ResourceBadge';
import type {
  HeartTrialItem,
  HeartTrialShards,
} from '@/features/wiki/affection/types';
import { formatRepeatShards } from '@/features/wiki/affection/utils';
import { Group, Text } from '@mantine/core';

/** One reward cell: resource badges plus the character's own shards. */
export default function HeartTrialRewards({
  items,
  shards,
}: {
  items?: HeartTrialItem[];
  shards?: number | HeartTrialShards;
}) {
  const shardLabel =
    typeof shards === 'number'
      ? `${shards} shard${shards === 1 ? '' : 's'}`
      : shards
        ? formatRepeatShards(shards)
        : '';
  if (!items?.length && !shardLabel) {
    return (
      <Text size="sm" c="dimmed">
        —
      </Text>
    );
  }
  return (
    <Group gap="xs">
      {items?.map((item) => (
        <ResourceBadge
          key={item.resource_slug}
          slug={item.resource_slug}
          quantity={item.quantity}
        />
      ))}
      {shardLabel && <Text size="sm">{shardLabel}</Text>}
    </Group>
  );
}
