import { formatIsoDate } from './timestamps.ts';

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

/**
 * `global` entries are on the global server; `coming-to-global` entries are
 * TW/CN-only today but have an announced global release date; `tw-only`
 * entries have no announced date.
 */
export type RegionStatus = 'global' | 'coming-to-global' | 'tw-only';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Classifies an entry from its `is_global` flag and its announced global
 * release date (characters' `release_date`). The data repo flips `is_global`
 * to true once that date arrives, so a scheduled date only matters while the
 * entry is still flagged TW/CN-only.
 */
export function getRegionStatus(
  isGlobal: boolean | null | undefined,
  globalReleaseDate?: string | null,
): RegionStatus {
  if (isGlobal !== false) return 'global';
  return globalReleaseDate && ISO_DATE.test(globalReleaseDate)
    ? 'coming-to-global'
    : 'tw-only';
}

export function comingToGlobalExplanation(globalReleaseDate: string): string {
  return `Coming to the global server on ${formatIsoDate(globalReleaseDate)}.`;
}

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

export function countComingToGlobal<T extends RegionScoped>(
  items: readonly T[],
  getGlobalReleaseDate: (item: T) => string | null | undefined,
): number {
  return items.reduce(
    (count, item) =>
      count +
      (getRegionStatus(item.is_global, getGlobalReleaseDate(item)) ===
      'coming-to-global'
        ? 1
        : 0),
    0,
  );
}
