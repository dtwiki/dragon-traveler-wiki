import { useCallback, useContext, useMemo } from 'react';
import { RegionContext } from '@/contexts/region';
import { filterByRegion, type RegionScoped } from '@/utils/region';

/**
 * The reader's region setting, with a filter that hides TW/CN-only entries
 * when they chose "Global only". Lists, search, counts and related links use
 * this; detail pages look entries up in the unfiltered data so direct links
 * keep working.
 */
export function useRegionFilter() {
  const { regionMode, setRegionMode } = useContext(RegionContext);
  const filterRegion = useCallback(
    <T extends RegionScoped>(items: T[]): T[] =>
      filterByRegion(items, regionMode),
    [regionMode],
  );
  return {
    regionMode,
    setRegionMode,
    globalOnly: regionMode === 'global',
    filterRegion,
  };
}

/** `items` without TW/CN-only entries when the reader chose "Global only". */
export function useRegionFiltered<T extends RegionScoped>(items: T[]): T[] {
  const { regionMode } = useContext(RegionContext);
  return useMemo(() => filterByRegion(items, regionMode), [items, regionMode]);
}
