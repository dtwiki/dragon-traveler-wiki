import type { RelicType } from './types';

export function getRelicTypeOrder(
  type: RelicType,
  orderedTypes: readonly RelicType[],
): number {
  const index = orderedTypes.indexOf(type);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

/** A stat value with its sign and unit, e.g. 2.4 → "+2.4%" or 4870 → "+4,870". */
export function formatStatValue(value: number, percent: boolean): string {
  return percent ? `+${value}%` : `+${value.toLocaleString('en-US')}`;
}

/** Star label, e.g. "3★", or "6★ (red)" for red stars, or "—" before any star. */
export function formatStars(stars: number, red: boolean): string {
  if (stars === 0) return '—';
  return red ? `${stars}★ (red)` : `${stars}★`;
}
