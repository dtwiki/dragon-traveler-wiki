import DataFetchError from '@/components/ui/DataFetchError';
import { useItemSources } from '@/features/wiki/hooks/use-wiki-data';
import ItemSourceBadges from '@/features/wiki/item-sources/components/ItemSourceBadges';
import { resolveItemSources } from '@/features/wiki/item-sources/utils';
import { Stack, Title } from '@mantine/core';
import { useMemo } from 'react';

/** A "How to Obtain" section for detail pages; renders nothing without sources. */
export default function ItemSourcesSection({
  slugs,
}: {
  slugs: readonly string[] | undefined;
}) {
  const { data: catalog, loading, error, retry } = useItemSources();
  const hasSources = useMemo(
    () =>
      resolveItemSources(
        slugs,
        new Map(catalog.map((source) => [source.slug, source])),
      ).length > 0,
    [slugs, catalog],
  );

  if (!slugs?.length || (!error && (loading || !hasSources))) return null;
  return (
    <Stack gap="md" id="obtain-section">
      <Title order={2} size="h3">
        How to Obtain
      </Title>
      {error ? (
        <DataFetchError
          title="Could not load item sources"
          message={error.message}
          onRetry={retry}
        />
      ) : (
        <ItemSourceBadges slugs={slugs} />
      )}
    </Stack>
  );
}
