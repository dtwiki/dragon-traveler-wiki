import { useItemSources } from '@/features/wiki/hooks/use-wiki-data';
import type { ItemSource } from '@/features/wiki/item-sources/types';
import { resolveItemSources } from '@/features/wiki/item-sources/utils';
import { Badge, Group, Popover, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useMemo } from 'react';

const BADGE_PROPS = {
  variant: 'outline',
  color: 'gray',
  size: 'sm',
  tt: 'none',
} as const;

/** Opens on click, tap or keyboard so the description isn't hover-only. */
function DescribedSourceBadge({
  name,
  description,
}: {
  name: string;
  description: string;
}) {
  const [opened, { toggle, close }] = useDisclosure(false);
  return (
    <Popover
      opened={opened}
      onDismiss={close}
      width={260}
      withArrow
      shadow="md"
      position="top"
    >
      <Popover.Target>
        <Badge
          {...BADGE_PROPS}
          component="button"
          type="button"
          style={{ cursor: 'pointer' }}
          aria-expanded={opened}
          onClick={toggle}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close();
          }}
        >
          {name}
        </Badge>
      </Popover.Target>
      <Popover.Dropdown>
        <Text size="sm">{description}</Text>
      </Popover.Dropdown>
    </Popover>
  );
}

/** Badges for already resolved sources; a source's description opens on click. */
export function ItemSourceBadgeList({
  sources,
}: {
  sources: readonly ItemSource[];
}) {
  return (
    <Group gap={6}>
      {sources.map((source) =>
        source.description ? (
          <DescribedSourceBadge
            key={source.slug}
            name={source.name}
            description={source.description}
          />
        ) : (
          <Badge key={source.slug} {...BADGE_PROPS}>
            {source.name}
          </Badge>
        ),
      )}
    </Group>
  );
}

/** Badges naming where an item comes from, with each source's description on click. */
export default function ItemSourceBadges({
  slugs,
}: {
  slugs: readonly string[] | undefined;
}) {
  const { data: catalog } = useItemSources();
  const sources = useMemo(
    () =>
      resolveItemSources(
        slugs,
        new Map(catalog.map((source) => [source.slug, source])),
      ),
    [slugs, catalog],
  );

  if (sources.length === 0) return null;
  return <ItemSourceBadgeList sources={sources} />;
}
