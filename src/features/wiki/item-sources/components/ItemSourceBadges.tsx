import { useMobileTooltip } from '@/hooks';
import { useItemSources } from '@/features/wiki/hooks/use-wiki-data';
import { resolveItemSources } from '@/features/wiki/item-sources/utils';
import { Badge, Group, Tooltip } from '@mantine/core';
import { useMemo } from 'react';

/** Badges naming where an item comes from, with each source's description on hover. */
export default function ItemSourceBadges({
  slugs,
}: {
  slugs: readonly string[] | undefined;
}) {
  const { data: catalog } = useItemSources();
  const tooltipProps = useMobileTooltip();
  const sources = useMemo(
    () =>
      resolveItemSources(
        slugs,
        new Map(catalog.map((source) => [source.slug, source])),
      ),
    [slugs, catalog],
  );

  if (sources.length === 0) return null;
  return (
    <Group gap={6}>
      {sources.map((source) => (
        <Tooltip
          key={source.slug}
          label={source.description}
          disabled={!source.description}
          multiline
          maw={260}
          {...tooltipProps}
        >
          <Badge variant="outline" color="gray" size="sm" tt="none">
            {source.name}
          </Badge>
        </Tooltip>
      ))}
    </Group>
  );
}
