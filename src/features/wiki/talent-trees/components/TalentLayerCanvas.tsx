import type {
  TalentNode,
  TalentTree,
} from '@/features/wiki/talent-trees/types';
import {
  TALENT_NODE_SIZE,
  isPathEdge,
  layerEdges,
  keepShortLastWord,
  layoutLayer,
} from '@/features/wiki/talent-trees/utils';
import { useGradientAccent } from '@/hooks';
import { Box, ScrollArea, Text, UnstyledButton } from '@mantine/core';
import { useMemo } from 'react';
import {
  NODE_KIND_STYLE,
  nodeIcon,
} from '@/features/wiki/talent-trees/node-style';
import NodeFrame from './NodeFrame';

const CANVAS_PADDING = 8;

/** One layer's nodes at their grid positions, with prerequisite connectors. */
export default function TalentLayerCanvas({
  layer,
  nodes,
  tree,
  selected,
  prerequisites,
  onSelect,
}: {
  layer: number;
  nodes: TalentNode[];
  tree: TalentTree;
  selected?: string;
  /** The selected node's prerequisites, highlighted as its path. */
  prerequisites: Set<string>;
  onSelect: (slug: string) => void;
}) {
  const { accent } = useGradientAccent();
  const layout = useMemo(() => layoutLayer(nodes), [nodes]);
  const edges = useMemo(() => layerEdges(nodes, layout), [nodes, layout]);
  const pathEdges = selected
    ? edges.filter((edge) => isPathEdge(edge, selected, prerequisites))
    : [];
  const otherEdges = edges.filter((edge) => !pathEdges.includes(edge));

  return (
    <ScrollArea type="auto" offsetScrollbars scrollbars="x">
      <Box
        role="group"
        aria-label={`Layer ${layer} nodes`}
        pos="relative"
        w={layout.width + CANVAS_PADDING * 2}
        h={layout.height + CANVAS_PADDING * 2}
        mx="auto"
      >
        <svg
          aria-hidden="true"
          width={layout.width + CANVAS_PADDING * 2}
          height={layout.height + CANVAS_PADDING * 2}
          style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
        >
          <g
            transform={`translate(${CANVAS_PADDING} ${CANVAS_PADDING})`}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {otherEdges.map((edge) => (
              <path
                key={`${edge.from}>${edge.to}`}
                d={edge.path}
                stroke="var(--mantine-color-default-border)"
                strokeWidth={2.5}
                opacity={selected ? 0.6 : 1}
              />
            ))}
            {pathEdges.map((edge) => (
              <path
                key={`${edge.from}>${edge.to}`}
                d={edge.path}
                stroke={`var(--mantine-color-${accent.primary}-5)`}
                strokeWidth={3.5}
              />
            ))}
          </g>
        </svg>
        {nodes.map((node) => {
          const box = layout.boxes.get(node.slug);
          if (!box) return null;
          const isSelected = node.slug === selected;
          return (
            <UnstyledButton
              key={node.slug}
              data-node={node.slug}
              onClick={() => onSelect(node.slug)}
              aria-pressed={isSelected}
              aria-label={`${node.name}, ${NODE_KIND_STYLE[node.kind].label.toLowerCase()}, max level ${node.max_level}`}
              title={node.name}
              pos="absolute"
              left={box.x + CANVAS_PADDING}
              top={box.y + CANVAS_PADDING}
              w={TALENT_NODE_SIZE.WIDTH}
              h={TALENT_NODE_SIZE.HEIGHT}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                borderRadius: 'var(--mantine-radius-md)',
                textAlign: 'center',
              }}
            >
              <NodeFrame
                kind={node.kind}
                src={nodeIcon(node, tree)}
                size={TALENT_NODE_SIZE.ICON}
                state={
                  isSelected
                    ? 'selected'
                    : prerequisites.has(node.slug)
                      ? 'path'
                      : 'idle'
                }
              />
              <Text
                size="xs"
                fw={isSelected ? 700 : 600}
                lineClamp={2}
                lh={1.15}
                c={
                  isSelected
                    ? `var(--mantine-color-${accent.primary}-text)`
                    : undefined
                }
              >
                {keepShortLastWord(node.name)}
              </Text>
              <Text size="10px" c="dimmed" lh={1}>
                Lv {node.max_level}
              </Text>
            </UnstyledButton>
          );
        })}
      </Box>
    </ScrollArea>
  );
}
