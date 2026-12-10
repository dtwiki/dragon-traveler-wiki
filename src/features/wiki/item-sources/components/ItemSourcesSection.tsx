import DataFetchError from '@/components/ui/DataFetchError';
import { useItemSources } from '@/features/wiki/hooks/use-wiki-data';
import { ItemSourceBadgeList } from '@/features/wiki/item-sources/components/ItemSourceBadges';
import { resolveItemSources } from '@/features/wiki/item-sources/utils';
import { Stack, Title } from '@mantine/core';
import { useMemo } from 'react';

/**
 * A "How to Obtain" section for detail pages. It renders nothing while the
 * source catalog loads or when none of the slugs resolve, so the heading never
 * stands alone; a failed load shows an error with retry instead.
 */
export default function ItemSourcesSection({
  slugs,
}: {
  slugs: readonly string[] | undefined;
}) {
  const { data: catalog, loading, error, retry } = useItemSources();
  const sources = useMemo(
    () =>
      resolveItemSources(
        slugs,
        new Map(catalog.map((source) => [source.slug, source])),
      ),
    [slugs, catalog],
  );

  if (!slugs?.length || (!error && (loading || sources.length === 0)))
    return null;
  return (
    <Stack gap="md" id="obtain-section">
      <Title order={2} size="h3">
        How to Obtain
      </Title>
      {error ? (
        <DataFetchError
          title="Could not load how to obtain this"
          message={error.message}
          onRetry={retry}
        />
      ) : (
        <ItemSourceBadgeList sources={sources} />
      )}
    </Stack>
  );
}
