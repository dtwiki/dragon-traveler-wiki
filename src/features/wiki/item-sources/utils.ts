import type { ItemSource } from '@/features/wiki/item-sources/types';

/** The sources named by `slugs`, in order; slugs missing from the catalog are skipped. */
export function resolveItemSources(
  slugs: readonly string[] | undefined,
  sources: ReadonlyMap<string, ItemSource>,
): ItemSource[] {
  return (slugs ?? []).flatMap((slug) => {
    const source = sources.get(slug);
    return source ? [source] : [];
  });
}
