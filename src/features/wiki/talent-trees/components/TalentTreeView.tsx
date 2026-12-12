import MobileBottomDrawer from '@/components/ui/MobileBottomDrawer';
import { StaticSurface } from '@/components/ui/Surface';
import type { TalentTree } from '@/features/wiki/talent-trees/types';
import {
  groupNodesByLayer,
  prerequisiteSlugs,
} from '@/features/wiki/talent-trees/utils';
import { useIsMobile } from '@/hooks';
import { ActionIcon, Box, Group, Stack, Text, Title } from '@mantine/core';
import { useMemo, useRef, type KeyboardEvent } from 'react';
import { IoClose } from 'react-icons/io5';
import TalentCostSummary from './TalentCostSummary';
import TalentLayerCanvas from './TalentLayerCanvas';
import TalentNodeDetails from './TalentNodeDetails';
import TalentTreeLegend from './TalentTreeLegend';

const PANEL_WIDTH = 360;

/**
 * A class's talent tree, layer by layer, with the selected node's details in
 * a sticky side panel (a bottom drawer on phones).
 */
export default function TalentTreeView({
  tree,
  selectedSlug,
  onSelect,
}: {
  tree: TalentTree;
  selectedSlug?: string;
  onSelect: (slug: string | null) => void;
}) {
  const isMobile = useIsMobile();
  const rootRef = useRef<HTMLDivElement>(null);
  const layers = useMemo(() => groupNodesByLayer(tree), [tree]);
  const selected = tree.nodes.find((node) => node.slug === selectedSlug);
  const prerequisites = useMemo(
    () =>
      selected
        ? prerequisiteSlugs(tree.nodes, selected.slug)
        : new Set<string>(),
    [tree, selected],
  );

  function close() {
    const slug = selected?.slug;
    onSelect(null);
    if (slug) {
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-node="${CSS.escape(slug)}"]`)
        ?.focus();
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && selected && !isMobile) {
      event.preventDefault();
      close();
    }
  }

  const details = selected && (
    <TalentNodeDetails
      key={selected.slug}
      node={selected}
      tree={tree}
      onSelect={onSelect}
      withTitle={!isMobile}
      headerAction={
        !isMobile && (
          <ActionIcon
            variant="subtle"
            color="gray"
            onClick={close}
            aria-label="Close node details"
          >
            <IoClose />
          </ActionIcon>
        )
      }
    />
  );

  return (
    <Group
      ref={rootRef}
      align="flex-start"
      gap="lg"
      wrap="nowrap"
      onKeyDown={handleKeyDown}
    >
      <Stack gap="md" style={{ flex: 1, minWidth: 0 }}>
        <Group justify="space-between" gap="sm">
          <TalentTreeLegend />
          <TalentCostSummary
            label="Total cost for the whole tree"
            nodes={tree.nodes}
          />
        </Group>
        {layers.map(({ layer, nodes }) => (
          <StaticSurface key={layer} p={{ base: 'sm', sm: 'md' }}>
            <Stack gap="sm">
              <Group justify="space-between" gap="xs" align="baseline">
                <Title order={2} size="h3">
                  Layer {layer}
                </Title>
                <Text size="xs" c="dimmed">
                  {nodes.length} nodes
                </Text>
              </Group>
              <TalentLayerCanvas
                layer={layer}
                nodes={nodes}
                tree={tree}
                selected={selected?.slug}
                prerequisites={prerequisites}
                onSelect={onSelect}
              />
              <TalentCostSummary
                label="Total cost for this layer"
                nodes={nodes}
              />
            </Stack>
          </StaticSurface>
        ))}
      </Stack>
      {isMobile ? (
        <MobileBottomDrawer
          opened={Boolean(selected)}
          onClose={close}
          title={selected?.name}
          size="auto"
        >
          {details}
        </MobileBottomDrawer>
      ) : (
        <Box
          w={PANEL_WIDTH}
          style={{
            flexShrink: 0,
            position: 'sticky',
            top: 'calc(var(--app-shell-header-offset, 0px) + var(--mantine-spacing-md))',
          }}
        >
          <StaticSurface
            component="aside"
            aria-label="Node details"
            p="md"
            style={{
              maxHeight:
                'calc(100dvh - var(--app-shell-header-offset, 0px) - 2 * var(--mantine-spacing-md))',
              overflowY: 'auto',
            }}
          >
            {details || (
              <Text size="sm" c="dimmed">
                Select a node to see what it does, what it needs first and what
                each level costs.
              </Text>
            )}
          </StaticSurface>
        </Box>
      )}
    </Group>
  );
}
