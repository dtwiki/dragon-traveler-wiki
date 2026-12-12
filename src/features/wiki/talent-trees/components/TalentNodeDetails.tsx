import RichText from '@/components/common/RichText';
import SkillTagBadges from '@/components/common/SkillTagBadges';
import ResourceBadge from '@/components/ui/ResourceBadge';
import {
  useStatusEffects,
  useSubclasses,
} from '@/features/wiki/hooks/use-wiki-data';
import type {
  TalentNode,
  TalentTree,
} from '@/features/wiki/talent-trees/types';
import {
  dependentNodes,
  formatStatValue,
} from '@/features/wiki/talent-trees/utils';
import { Badge, Button, Group, Stack, Table, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import {
  NODE_KIND_STYLE,
  nodeIcon,
} from '@/features/wiki/talent-trees/node-style';
import NodeFrame from './NodeFrame';

function NodeLinks({
  label,
  links,
  current,
  onSelect,
}: {
  label: string;
  links: { node?: TalentNode; slug: string; level?: number }[];
  current: TalentNode;
  onSelect: (slug: string) => void;
}) {
  if (links.length === 0) return null;
  return (
    <Stack gap={2}>
      <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
        {label}
      </Text>
      <Group gap={4}>
        {links.map(({ node, slug, level }) => {
          const otherLayer = node && node.layer !== current.layer;
          const text = `${node?.name ?? slug}${level ? ` Lv ${level}` : ''}${otherLayer ? ` (Layer ${node.layer})` : ''}`;
          return node ? (
            <Button
              key={slug}
              variant="subtle"
              size="compact-sm"
              onClick={() => onSelect(slug)}
            >
              {text}
            </Button>
          ) : (
            <Text key={slug} size="sm">
              {text}
            </Text>
          );
        })}
      </Group>
    </Stack>
  );
}

/** Everything about one talent node: effect, links and per-level table. */
export default function TalentNodeDetails({
  node,
  tree,
  onSelect,
  withTitle = true,
  headerAction,
}: {
  node: TalentNode;
  tree: TalentTree;
  onSelect: (slug: string) => void;
  /** Off when a surrounding drawer already shows the node's name. */
  withTitle?: boolean;
  headerAction?: ReactNode;
}) {
  const { data: statusEffects } = useStatusEffects();
  const { data: subclasses } = useSubclasses();
  const subclass = subclasses.find(
    (entry) => entry.slug === node.subclass_slug,
  );
  const bySlug = new Map(tree.nodes.map((entry) => [entry.slug, entry]));
  const kind = NODE_KIND_STYLE[node.kind];
  const levels = Array.from(
    { length: node.max_level },
    (_, index) => index + 1,
  );

  return (
    <Stack gap="sm">
      <Group gap="sm" wrap="nowrap" align="flex-start">
        <NodeFrame kind={node.kind} src={nodeIcon(node, tree)} size={52} />
        <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
          {withTitle && (
            <Title order={2} size="h4" lh={1.2}>
              {node.name}
            </Title>
          )}
          <Group gap={6}>
            <Badge variant="light" color={kind.color} size="sm">
              {kind.label}
            </Badge>
            <Text size="sm" c="dimmed">
              Layer {node.layer} · max level {node.max_level}
            </Text>
          </Group>
        </Stack>
        {headerAction}
      </Group>
      <Stack gap="xs">
        <NodeLinks
          label="Requires"
          links={(node.requires ?? []).map((requirement) => ({
            node: bySlug.get(requirement.node),
            slug: requirement.node,
            level: requirement.level,
          }))}
          current={node}
          onSelect={onSelect}
        />
        <NodeLinks
          label="Unlocks"
          links={dependentNodes(tree.nodes, node.slug).map((entry) => ({
            node: entry,
            slug: entry.slug,
          }))}
          current={node}
          onSelect={onSelect}
        />
      </Stack>
      {node.skill && (
        <Stack gap={4}>
          {node.skill.name !== node.name && (
            <Text size="sm" fw={600}>
              {node.skill.name}
            </Text>
          )}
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
      <Table.ScrollContainer minWidth={280}>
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
                  <Table.Td key={stat.stat} style={{ whiteSpace: 'nowrap' }}>
                    {stat.values[level - 1] === undefined
                      ? '—'
                      : formatStatValue(stat, stat.values[level - 1])}
                  </Table.Td>
                ))}
                <Table.Td>
                  {/* At max-content a narrow table scrolls instead of cutting badges short. */}
                  <Stack gap={4} align="flex-start" w="max-content">
                    {node.costs
                      ?.find((cost) => cost.level === level)
                      ?.resources.map((resource) => (
                        <ResourceBadge
                          key={resource.resource_slug}
                          slug={resource.resource_slug}
                          quantity={resource.quantity}
                          size="xs"
                        />
                      )) ?? '—'}
                  </Stack>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Stack>
  );
}
