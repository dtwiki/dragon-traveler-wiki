/**
 * Which server's content the wiki lists. `all` shows global and TW/CN-only
 * entries side by side; `global` hides entries that only exist on TW/CN.
 */
export type RegionMode = 'all' | 'global';

export const DEFAULT_REGION_MODE: RegionMode = 'all';

export const REGION_MODE_OPTIONS: { value: RegionMode; label: string }[] = [
  { value: 'all', label: 'Global + TW/CN' },
  { value: 'global', label: 'Global only' },
];

export const TW_ONLY_EXPLANATION = 'Only released on the TW/CN server so far.';

/** Data entries carry `is_global: false` when only the TW/CN client has them. */
export interface RegionScoped {
  is_global?: boolean | null;
}

export function parseRegionMode(value: string | null | undefined): RegionMode {
  return value === 'global' ? 'global' : DEFAULT_REGION_MODE;
}

export function isTwOnly(entry: RegionScoped | null | undefined): boolean {
  return entry?.is_global === false;
}

/**
 * Entries to list in `mode`. Returns the same array when nothing is hidden,
 * so memoized consumers keep their identity.
 */
export function filterByRegion<T extends RegionScoped>(
  items: T[],
  mode: RegionMode,
): T[] {
  if (mode !== 'global' || !items.some(isTwOnly)) return items;
  return items.filter((item) => !isTwOnly(item));
}

/**
 * Entries a detail page links to. A TW/CN-only page keeps all of its links,
 * since they belong to content the reader opened on purpose; other pages
 * follow `mode`.
 */
export function filterRelatedByRegion<T extends RegionScoped>(
  items: T[],
  mode: RegionMode,
  owner: RegionScoped | null | undefined,
): T[] {
  return isTwOnly(owner) ? items : filterByRegion(items, mode);
}

export function countTwOnly(items: readonly RegionScoped[]): number {
  return items.reduce((count, item) => count + (isTwOnly(item) ? 1 : 0), 0);
}
