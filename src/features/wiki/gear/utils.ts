import type { Gear, GearSet } from './types';

export type GearSetLookup = ReadonlyMap<string, Pick<GearSet, 'name'>>;

/** The piece's set name, or '' for plain gear, which belongs to no set. */
export function getGearSetName(
  item: Pick<Gear, 'set'>,
  gearSetBySlug: GearSetLookup,
): string {
  if (!item.set) return '';
  return gearSetBySlug.get(item.set)?.name ?? item.set;
}

/** The piece's gear set page, or null for plain gear. */
export function getGearSetPath(item: Pick<Gear, 'set'>): string | null {
  return item.set ? `/gear-sets/${item.set}` : null;
}
