import type { TalentNodeKind } from '@/features/wiki/talent-trees/types';
import { useGradientAccent } from '@/hooks';
import { Group, Text } from '@mantine/core';
import { NODE_KIND_STYLE } from '@/features/wiki/talent-trees/node-style';
import NodeFrame from './NodeFrame';

function LineSample({ color, width }: { color: string; width: number }) {
  return (
    <svg width={24} height={10} aria-hidden="true">
      <line
        x1={2}
        y1={5}
        x2={22}
        y2={5}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Key to the node shapes and connector colours of the tree. */
export default function TalentTreeLegend() {
  const { accent } = useGradientAccent();
  return (
    <Group
      gap="md"
      component="ul"
      aria-label="Legend"
      style={{ listStyle: 'none', padding: 0, margin: 0 }}
    >
      {(Object.keys(NODE_KIND_STYLE) as TalentNodeKind[]).map((kind) => (
        <Group key={kind} gap={6} component="li" wrap="nowrap">
          <NodeFrame kind={kind} size={20} />
          <Text size="xs">{NODE_KIND_STYLE[kind].label}</Text>
        </Group>
      ))}
      <Group gap={6} component="li" wrap="nowrap">
        <LineSample color="var(--mantine-color-default-border)" width={2.5} />
        <Text size="xs">Prerequisite</Text>
      </Group>
      <Group gap={6} component="li" wrap="nowrap">
        <LineSample
          color={`var(--mantine-color-${accent.primary}-5)`}
          width={3.5}
        />
        <Text size="xs">Path to the selected node</Text>
      </Group>
    </Group>
  );
}
