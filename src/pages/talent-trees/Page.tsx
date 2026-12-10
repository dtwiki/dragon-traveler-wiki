import { getSubclassIcon, getTalentNodeIcon } from '@/assets';
import RichText from '@/components/common/RichText';
import SkillTagBadges from '@/components/common/SkillTagBadges';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import ClassTag from '@/components/ui/ClassTag';
import ResourceBadge from '@/components/ui/ResourceBadge';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import {
  useStatusEffects,
  useSubclasses,
  useTalentTrees,
} from '@/features/wiki/hooks/use-wiki-data';
import type {
  TalentNode,
  TalentTree,
} from '@/features/wiki/talent-trees/types';
import {
  formatStatValue,
  gridSize,
  groupNodesByLayer,
  totalCost,
} from '@/features/wiki/talent-trees/utils';
import { useGradientAccent } from '@/hooks';
import { useTabParam } from '@/hooks/use-tab-param';
import { getLatestTimestamp } from '@/utils';
import {
  Badge,
  Box,
  Container,
  Group,
  ScrollArea,
  SegmentedControl,
  Stack,
  Table,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core';
import { useMemo, useState } from 'react';

const TILE_WIDTH = 96;
const ICON_SIZE = 44;

function nodeIcon(node: TalentNode, tree: TalentTree): string | undefined {
  if (node.subclass_slug) return getSubclassIcon(node.subclass_slug, tree.slug);
  return node.icon ? getTalentNodeIcon(node.icon) : undefined;
}

function NodeTile({
  node,
  tree,
  selected,
  onSelect,
}: {
  node: TalentNode;
  tree: TalentTree;
  selected: boolean;
  onSelect: () => void;
}) {
  const { accent } = useGradientAccent();
  return (
    <UnstyledButton
      onClick={onSelect}
      aria-pressed={selected}
      style={{
        gridRow: node.row,
        gridColumn: node.column,
        width: TILE_WIDTH,
        padding: 6,
        borderRadius: 8,
        border: `2px solid ${
          selected
            ? `var(--mantine-color-${accent.primary}-5)`
            : 'var(--mantine-color-default-border)'
        }`,
        textAlign: 'center',
      }}
    >
      <Stack gap={2} align="center">
        <SafeImage
          src={nodeIcon(node, tree)}
          alt=""
          w={ICON_SIZE}
          h={ICON_SIZE}
          fit="contain"
          loading="lazy"
        />
        <Text size="xs" fw={600} lineClamp={2} lh={1.2}>
          {node.name}
        </Text>
        <Text size="xs" c="dimmed">
          Lv {node.max_level}
        </Text>
      </Stack>
    </UnstyledButton>
  );
}

function NodeDetails({ node, tree }: { node: TalentNode; tree: TalentTree }) {
  const { data: statusEffects } = useStatusEffects();
  const { data: subclasses } = useSubclasses();
  const subclass = subclasses.find(
    (entry) => entry.slug === node.subclass_slug,
  );
  const nodeNames = new Map(
    tree.nodes.map((entry) => [entry.slug, entry.name]),
  );
  const levels = Array.from(
    { length: node.max_level },
    (_, index) => index + 1,
  );

  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Group gap="sm" wrap="nowrap">
          <SafeImage
            src={nodeIcon(node, tree)}
            alt=""
            w={ICON_SIZE}
            h={ICON_SIZE}
            fit="contain"
          />
          <Stack gap={2}>
            <Title order={3} size="h4">
              {node.name}
            </Title>
            <Text size="sm" c="dimmed">
              Layer {node.layer} · max level {node.max_level}
            </Text>
          </Stack>
        </Group>
        {node.requires?.length ? (
          <Text size="sm">
            Requires{' '}
            {node.requires
              .map(
                (requirement) =>
                  `${nodeNames.get(requirement.node) ?? requirement.node} Lv ${requirement.level}`,
              )
              .join(', ')}
          </Text>
        ) : null}
        {node.skill && (
          <Stack gap={4}>
            <SkillTagBadges tags={node.skill.tags} />
            <RichText
              text={node.skill.description}
              statusEffects={statusEffects}
            />
          </Stack>
        )}
        {node.subclass_slug && (
          <Stack gap={4}>
            <Text size="sm">
              Unlocks the {subclass?.name ?? node.name} subclass.
            </Text>
            {subclass?.bonuses.length ? (
              <Group gap={4}>
                {subclass.bonuses.map((bonus) => (
                  <Badge key={bonus} variant="light" size="sm">
                    {bonus}
                  </Badge>
                ))}
              </Group>
            ) : null}
            {subclass?.effect && (
              <RichText text={subclass.effect} statusEffects={statusEffects} />
            )}
          </Stack>
        )}
        <Table.ScrollContainer minWidth={360}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Level</Table.Th>
                {node.stats?.map((stat) => (
                  <Table.Th key={stat.stat}>{stat.stat}</Table.Th>
                ))}
                <Table.Th>Cost</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {levels.map((level) => (
                <Table.Tr key={level}>
                  <Table.Td>{level}</Table.Td>
                  {node.stats?.map((stat) => (
                    <Table.Td key={stat.stat}>
                      {stat.values[level - 1] === undefined
                        ? '—'
                        : formatStatValue(stat, stat.values[level - 1])}
                    </Table.Td>
                  ))}
                  <Table.Td>
                    <Group gap={4}>
                      {node.costs
                        ?.find((cost) => cost.level === level)
                        ?.resources.map((resource) => (
                          <ResourceBadge
                            key={resource.resource_slug}
                            slug={resource.resource_slug}
                            quantity={resource.quantity}
                          />
                        )) ?? '—'}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
    </StaticSurface>
  );
}

function TreeView({ tree }: { tree: TalentTree }) {
  const [selectedSlug, setSelectedSlug] = useState(tree.nodes[0]?.slug);
  const selected =
    tree.nodes.find((node) => node.slug === selectedSlug) ?? tree.nodes[0];
  const layers = useMemo(() => groupNodesByLayer(tree), [tree]);

  return (
    <Stack gap="lg">
      {layers.map(({ layer, nodes }) => {
        const { rows, columns } = gridSize(nodes);
        return (
          <Stack key={layer} gap="xs">
            <Group gap="sm" justify="space-between">
              <Title order={2} size="h3">
                Layer {layer}
              </Title>
              <Group gap={4}>
                <Text size="xs" c="dimmed">
                  All levels:
                </Text>
                {totalCost(nodes).map((resource) => (
                  <ResourceBadge
                    key={resource.resource_slug}
                    slug={resource.resource_slug}
                    quantity={resource.quantity}
                    size="xs"
                  />
                ))}
              </Group>
            </Group>
            <ScrollArea type="auto" offsetScrollbars>
              <Box
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${columns}, ${TILE_WIDTH}px)`,
                  gridTemplateRows: `repeat(${rows}, auto)`,
                  gap: 8,
                }}
              >
                {nodes.map((node) => (
                  <NodeTile
                    key={node.slug}
                    node={node}
                    tree={tree}
                    selected={node.slug === selected?.slug}
                    onSelect={() => setSelectedSlug(node.slug)}
                  />
                ))}
              </Box>
            </ScrollArea>
            {selected?.layer === layer && (
              <NodeDetails node={selected} tree={tree} />
            )}
          </Stack>
        );
      })}
    </Stack>
  );
}

export default function TalentTreesPage() {
  const { data: trees, loading, error, retry } = useTalentTrees();
  const classSlugs = useMemo(() => trees.map((tree) => tree.slug), [trees]);
  const [activeClass, setActiveClass] = useTabParam(
    'class',
    classSlugs[0] ?? 'guardian',
    classSlugs,
  );
  const tree = trees.find((entry) => entry.slug === activeClass) ?? trees[0];
  const mostRecentUpdate = useMemo(() => getLatestTimestamp(trees), [trees]);

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Talent Trees"
          timestamp={mostRecentUpdate}
          description="Each class's talent tree: the stats, subclasses and passives of every node, what it needs first and what each level costs."
        >
          <Group gap="xs">
            <ExportButton data={trees} filename="talent-trees.json" />
            <DataCorrectionButton entityType="talent tree" />
          </Group>
        </ListPageHeader>

        <ListPageShell
          loading={loading}
          error={error}
          onRetry={retry}
          errorTitle="Could not load the talent trees"
          hasData={trees.length > 0}
          emptyMessage="No talent tree data available yet."
          loadingFallback={<CardGridLoading cardHeight={110} />}
        >
          <Stack gap="lg">
            <ScrollArea type="auto" offsetScrollbars>
              <SegmentedControl
                value={tree?.slug ?? ''}
                onChange={setActiveClass}
                data={trees.map((entry) => ({
                  value: entry.slug,
                  label: <ClassTag characterClass={entry.slug} size="sm" />,
                }))}
              />
            </ScrollArea>
            {tree && <TreeView key={tree.slug} tree={tree} />}
          </Stack>
        </ListPageShell>
      </Stack>
    </Container>
  );
}
