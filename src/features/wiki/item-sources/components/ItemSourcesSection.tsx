import ItemSourceBadges from '@/features/wiki/item-sources/components/ItemSourceBadges';
import { Stack, Title } from '@mantine/core';

/** A "How to Obtain" section for detail pages; renders nothing without sources. */
export default function ItemSourcesSection({
  slugs,
}: {
  slugs: readonly string[] | undefined;
}) {
  if (!slugs?.length) return null;
  return (
    <Stack gap="md">
      <Title order={2} size="h3">
        How to Obtain
      </Title>
      <ItemSourceBadges slugs={slugs} />
    </Stack>
  );
}
