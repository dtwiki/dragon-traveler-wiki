import CollapsibleSectionCard from '@/components/ui/CollapsibleSectionCard';
import DataFetchError from '@/components/ui/DataFetchError';
import { useItemSources } from '@/features/wiki/hooks/use-wiki-data';
import { ItemSourceBadgeList } from '@/features/wiki/item-sources/components/ItemSourceBadges';
import { resolveItemSources } from '@/features/wiki/item-sources/utils';
import { useGradientAccent } from '@/hooks';
import { Stack, Text, Title } from '@mantine/core';
import { useMemo } from 'react';

const SECTION_ID = 'obtain-section';
const HEADING = 'How to Obtain';

/**
 * A "How to Obtain" section for detail pages. It renders nothing while the
 * source catalog loads or when none of the slugs resolve, so the heading never
 * stands alone; a failed load shows an error with retry instead.
 *
 * `collapsible` renders it as a section card, for pages whose other sections
 * are cards (the character page); the default is a plain heading.
 */
export default function ItemSourcesSection({
  slugs,
  collapsible = false,
}: {
  slugs: readonly string[] | undefined;
  collapsible?: boolean;
}) {
  const { data: catalog, loading, error, retry } = useItemSources();
  const { accent } = useGradientAccent();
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

  const body = error ? (
    <DataFetchError
      title="Could not load how to obtain this"
      message={error.message}
      onRetry={retry}
    />
  ) : (
    <ItemSourceBadgeList sources={sources} />
  );

  if (collapsible) {
    return (
      <CollapsibleSectionCard
        id={SECTION_ID}
        color={accent.primary}
        header={
          <Stack gap={2}>
            <Title order={2} size="h3">
              {HEADING}
            </Title>
            <Text size="sm" c="dimmed">
              Where this can be found or earned.
            </Text>
          </Stack>
        }
      >
        {body}
      </CollapsibleSectionCard>
    );
  }

  return (
    <Stack gap="md" id={SECTION_ID}>
      <Title order={2} size="h3">
        {HEADING}
      </Title>
      {body}
    </Stack>
  );
}
