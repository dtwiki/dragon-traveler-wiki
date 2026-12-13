import { useContext, useMemo } from 'react';
import { RegionContext } from '@/contexts/region';
import { isTwOnly, type RegionScoped } from '@/utils/region';

/**
 * Resolves the previous/next entries around `currentItem` (matched by slug)
 * in an ordered list and maps them to detail page navigation items. With the
 * "Global only" setting, TW/CN-only neighbours are skipped; a TW/CN-only
 * current entry still gets its neighbours.
 */
export function useAdjacentItems<T extends { slug: string } & RegionScoped, N>(
  orderedItems: readonly T[],
  currentItem: T | null | undefined,
  toNavItem: (item: T) => N,
): { previousItem: N | null; nextItem: N | null } {
  const { regionMode } = useContext(RegionContext);
  const currentSlug = currentItem?.slug;
  const listedItems = useMemo(
    () =>
      regionMode === 'global'
        ? orderedItems.filter(
            (item) => !isTwOnly(item) || item.slug === currentSlug,
          )
        : orderedItems,
    [orderedItems, currentSlug, regionMode],
  );
  const index = useMemo(
    () =>
      currentSlug === undefined
        ? -1
        : listedItems.findIndex((item) => item.slug === currentSlug),
    [listedItems, currentSlug],
  );

  const previous = index > 0 ? listedItems[index - 1] : null;
  const next =
    index >= 0 && index < listedItems.length - 1
      ? listedItems[index + 1]
      : null;

  return {
    previousItem: previous ? toNavItem(previous) : null,
    nextItem: next ? toNavItem(next) : null,
  };
}
