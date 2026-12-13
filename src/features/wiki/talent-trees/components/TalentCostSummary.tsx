import ResourceBadge from '@/components/ui/ResourceBadge';
import type { TalentNode } from '@/features/wiki/talent-trees/types';
import { totalCost } from '@/features/wiki/talent-trees/utils';
import { TRANSITION } from '@/constants/ui';
import {
  Box,
  Collapse,
  Group,
  SimpleGrid,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { useId, useMemo, useState } from 'react';
import { IoChevronDown } from 'react-icons/io5';

/** A collapsible total of what every level of the given nodes costs. */
export default function TalentCostSummary({
  label,
  nodes,
}: {
  label: string;
  nodes: TalentNode[];
}) {
  const [opened, setOpened] = useState(false);
  const panelId = useId();
  const resources = useMemo(() => totalCost(nodes), [nodes]);
  if (resources.length === 0) return null;

  return (
    <Box>
      <UnstyledButton
        onClick={() => setOpened((value) => !value)}
        aria-expanded={opened}
        aria-controls={panelId}
        py={4}
        style={{ borderRadius: 'var(--mantine-radius-sm)' }}
      >
        <Group gap={6} wrap="nowrap">
          <IoChevronDown
            aria-hidden="true"
            style={{
              transform: opened ? 'rotate(180deg)' : undefined,
              transition: `transform ${TRANSITION.FAST} ${TRANSITION.EASE}`,
              color: 'var(--mantine-color-dimmed)',
            }}
          />
          <Text size="sm" fw={600}>
            {label}
          </Text>
          <Text size="xs" c="dimmed">
            {resources.length} {resources.length === 1 ? 'item' : 'items'}
          </Text>
        </Group>
      </UnstyledButton>
      <Collapse expanded={opened}>
        <SimpleGrid
          id={panelId}
          cols={{ base: 1, sm: 2 }}
          spacing="xs"
          verticalSpacing={6}
          pt="xs"
        >
          {resources.map((resource) => (
            <Box key={resource.resource_slug}>
              <ResourceBadge
                slug={resource.resource_slug}
                quantity={resource.quantity}
              />
            </Box>
          ))}
        </SimpleGrid>
      </Collapse>
    </Box>
  );
}
